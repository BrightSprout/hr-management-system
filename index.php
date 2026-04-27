<?php
require_once __DIR__ . "/vendor/autoload.php";

use App\Model\UserModel;
use App\Controller\AuthController;
use App\Controller\EmployeeController;
use App\Controller\DepartmentController;
use App\Controller\NotificationController;
use App\Controller\UserController;
use App\Controller\DraftController;
use App\Controller\RequestController;
use App\Middleware\AuthMiddleware;
use App\Middleware\ProtectedPageMiddleware;
use App\Helper\RedirectDef;
use App\Constant\RoleConstant;
use App\Constant\PermissionConstant;

date_default_timezone_set("UTC");

$dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

$basePath = dirname($_SERVER["SCRIPT_NAME"]);

$parsed_url = parse_url($_SERVER["REQUEST_URI"]);
$path = rtrim(str_replace($basePath, "", $parsed_url["path"]), "/");
if ($path === "")
  $path = "/";

$method = $_SERVER["REQUEST_METHOD"];

function getAllUserPermissions(UserModel $user) {
  return array_reduce($user->roles, function($acc, $curr) {
    return array_merge($acc,$curr);
  },[]); 
}

$PAGE_PERMISSIONS = [
  "dashboard" => [[PermissionConstant::COUNT_REQUESTS,PermissionConstant::VIEW_REQUESTS],PermissionConstant::VIEW_EMPLOYEES, PermissionConstant::VIEW_LEAVES, PermissionConstant::VIEW_ATTENDANCES, PermissionConstant::VIEW_DOCUMENTS],
  "employee-docs" => [PermissionConstant::VIEW_EMPLOYEES, PermissionConstant::VIEW_DOCUMENTS],
  "register-approval" => [PermissionConstant::VIEW_REQUESTS],
  "staff-management" => [PermissionConstant::VIEW_EMPLOYEES],
  "reports" => [PermissionConstant::VIEW_EMPLOYEES, PermissionConstant::VIEW_LEAVES, PermissionConstant::VIEW_ATTENDANCES, PermissionConstant::VIEW_DOCUMENTS],
  "add-staff" => [[PermissionConstant::REQUEST_REGISTER_EMPLOYEE, PermissionConstant::MANAGE_EMPLOYEES]],
  "upload-data" => [PermissionConstant::MANAGE_ATTENDANCES],
  "roles-and-permissions" => [PermissionConstant::VIEW_USERS],
  "department" => [PermissionConstant::MANAGE_DEPARTMENTS],
  "view-staff" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/personal" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/attendance" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/documents" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/reset-password" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/performance" => [PermissionConstant::VIEW_EMPLOYEES],
  "view-staff/leave" => [PermissionConstant::CREATE_LEAVE],
  "verification" => [PermissionConstant::VIEW_ATTENDANCES],
];

$VIEW_PATH = [
  "GET /login" => function () {
    try {
      $isStaff = false;
      (new AuthMiddleware())->handle(function(UserModel $user) use (&$isStaff) {
        $totalRoles = sizeof(array_keys($user->roles));
        $isStaff = $totalRoles == 0 || ($totalRoles == 1 && array_key_exists(RoleConstant::STAFF,$user->roles));
      });
      return new RedirectDef("dashboard" . ($isStaff ? "?page=view-staff/personal" : ""));
    } catch (\Throwable $error) {
      require_once __DIR__ . "/src/view/login.php";
    }
  },
  "GET /register" => function () {
    require_once __DIR__ . "/src/view/register.php";
  },
  "GET /dashboard" => withMiddleware(
    [ProtectedPageMiddleware::class], 
    function (UserModel $userData) use ($PAGE_PERMISSIONS) {
      $userPermissions = getAllUserPermissions($userData);
      $totalRoles = sizeof(array_keys($userData->roles));
      $isStaff = $totalRoles == 0 || ($totalRoles == 1 && array_key_exists(RoleConstant::STAFF,$userData->roles));
      $attendanceGracePeriod = 15 * 60; // 15 minutes
      require_once __DIR__ . "/src/view/dashboard.php";
  }),
  "GET /dashboard_content" => withMiddleware(
    [AuthMiddleware::class], 
    function (UserModel $userData) use ($PAGE_PERMISSIONS) {
      $page = $_GET["page"];
      
      $PAGE_MAP = [
        "dashboard" => "contents/main-dash.php",
        "employee-docs" => "contents/staff-documents.php",
        "register-approval" => "contents/approval-staff.php",
        "staff-management" => "contents/staff-management.php",
        "reports" => "contents/report-logs.php",
        "add-staff" => "contents/add-staff.php",
        "upload-data" => "contents/upload-data.php",
        "roles-and-permissions" => "contents/access-management.php",
        "department" => "contents/department-management.php",
        "view-staff" => "contents/view-staff.php",
        "view-staff/personal" => "view-staff_contents/staff-info.php",
        "view-staff/attendance" => "view-staff_contents/staff-attendance-record.php",
        "view-staff/documents" => "view-staff_contents/staff-documents.php",
        "view-staff/reset-password" => "view-staff_contents/staff-set-new-password.php",
        "view-staff/performance" => "view-staff_contents/staff-performance.php",
        "view-staff/leave" => "view-staff_contents/staff-leave-request.php",
        "verification" => "contents/attendance-sheet.php",
      ];
      $userRoles = $userData->roles;
      $userPermissions = getAllUserPermissions($userData);
      $totalRoles = sizeof(array_keys($userRoles));
      if ($totalRoles == 0 || ($totalRoles == 1 && array_key_exists(RoleConstant::STAFF,$userRoles))) {
        $PAGE_PERMISSIONS["dashboard"] = [];
        $PAGE_PERMISSIONS["view-staff"] = [];
        $PAGE_PERMISSIONS["view-staff/personal"] = [];
        $PAGE_PERMISSIONS["view-staff/attendance"] = [];
        $PAGE_PERMISSIONS["view-staff/documents"] = [];
        $PAGE_PERMISSIONS["view-staff/leave"] = [];
        $PAGE_MAP["dashboard"] = "contents/view-staff.php";
      }
      $pagePermissions = $PAGE_PERMISSIONS[$page];
      foreach ($pagePermissions as $perm) {
        if (is_array($perm)) {
          if (empty(array_intersect($userPermissions,$perm))) {
            throw new \Exception("You are not allowed to access this page!");   
          }
        } else {
          if (!in_array($perm, $userPermissions)) {
            throw new \Exception("You are not allowed to access this page!");   
          }
        }
      } 
      $mapped = $PAGE_MAP[$page];
      require_once __DIR__ . "/src/view/$mapped";
  }),
];

$API_PATH = [
  "GET /api/image_upload_url" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_DOCUMENTS,PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      $publicId = $_GET["public_id"];
      $secret = $_ENV["CLOUDINARY_API_SECRET"];
      $timestamp = time();
      $folder = "documents";
      $signature = sha1("folder=$folder&overwrite=false&public_id=$publicId&timestamp=$timestamp&unique_filename=false" . $secret);
      return [
        "timestamp" => $timestamp,
        "signature" => $signature,
        "api_key" => $_ENV["CLOUDINARY_API_KEY"], 
        "cloud_name" => $_ENV["CLOUDINARY_CLOUDNAME"],
        "folder" => $folder
      ]; 
  }),
  "GET /api/auth_check" => withMiddleware(
    [AuthMiddleware::class],
    function() {
      return "authed";
  }),
  "GET /api/list-users" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_USERS])],
    function() {
      return (new UserController())->listUsers();
  }), 
  "GET /api/list-roles" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_ACCESS])],
    function() {
      return (new AuthController())->listRoles();
  }), 
  "GET /api/employee_draft" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function(UserModel $user) {
    return (new EmployeeController())->getMyDraft($user);
  }),
  "GET /api/employee_addresses" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->getEmployeeAddresses();
  }),
  "GET /api/employee_emergency_contacts" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->getEmployeeEmergencyContacts();
  }),
  "GET /api/employee_documents" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::VIEW_DOCUMENTS,PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
    return (new EmployeeController())->getEmployeeDocuments();
  }),
  "GET /api/employee_jobs" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->getEmployeeJobs();
  }),
  "GET /api/list-employees" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->listEmployees(); 
  }),
  "GET /api/employee" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->getEmployeeById(); 
  }),
  "GET /api/list-departments" => withMiddleware(
    [AuthMiddleware::class],
    function() {
    return (new DepartmentController())->listDepartments(); 
  }),
  "GET /api/list-employee_attendance" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_ATTENDANCES])],
    function() {
    return (new EmployeeController())->listEmployeeAttendance(); 
  }),
  "GET /api/list-employee_leaves" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_LEAVES])],
    function() {
    return (new EmployeeController())->listEmployeeLeaves(); 
  }),
  "GET /api/list-pending-leaves" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_LEAVES])],
    function() {
    return (new EmployeeController())->listPendingLeaves(); 
  }),
  "GET /api/list-attendances" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_ATTENDANCES])],
    function() {
    return (new EmployeeController())->listAttendances(); 
  }),
  "GET /api/list-leaves" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_LEAVES])],
    function() {
    return (new EmployeeController())->listLeaves(); 
  }),
  "GET /api/list-today-attendances" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_ATTENDANCES])],
    function() {
    return (new EmployeeController())->listTodayAttendances(); 
  }),
  "GET /api/list-documents" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_DOCUMENTS])],
    function() {
    return (new EmployeeController())->listDocuments(); 
  }),
  "GET /api/list-notifications" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_LOGS])],
    function() {
    return (new NotificationController())->listNotifications(); 
  }),
  "GET /api/list-pending-employees" => withMiddleware(
    [AuthMiddleware::class, allowedRoles([RoleConstant::GMAC]), requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->listPendingEmployees();
  }),
  "GET /api/count-pending-employees" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_EMPLOYEES])],
    function() {
    return (new EmployeeController())->countPendingEmployees();
  }),
  "GET /api/my-employee-info" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->getEmployeeInfo($user);
  }),
  "GET /api/my-addresses" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyAddresses($user);
  }),
  "GET /api/my-jobs" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyJobs($user);
  }),
  "GET /api/my-emergency-contacts" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyEmergencyContacts($user);
  }),
  "GET /api/my-documents" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyDocuments($user);
  }),
  "GET /api/my-attendances" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyAttendances($user);
  }),
  "GET /api/my-leaves" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new UserController())->listMyLeaves($user);
  }),
  "GET /api/my-draft" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new DraftController())->getMyDraftById($user);
  }),
  "GET /api/list-my-drafts" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new DraftController())->listAllMyActiveDrafts($user);
  }),
  "GET /api/list-pending-requests" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::VIEW_REQUESTS])],
    function() {
    return (new RequestController())->listPendingRequests();
  }), 
  "GET /api/count-pending-requests" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::VIEW_REQUESTS,PermissionConstant::COUNT_REQUESTS]])],
    function() {
    return (new RequestController())->countPendingRequests();
  }), 
  "POST /api/login" => function () {
    return (new AuthController())->login();
  },
  "POST /api/register" => function () {
    return (new AuthController())->register();
  },
  "GET /api/logout" => function() {
    setcookie("access_token","",time() - 3600,"/");
    setcookie("refresh_token","",time() - 3600,"/");
    return new RedirectDef("../login");
  },
  "POST /api/employee" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function(UserModel $user) {
      return (new EmployeeController())->createEmployee($user);
  }),
  "POST /api/employee_jobs" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->createEmployeeJobs();
  }),
  "POST /api/employee_addresses" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->createEmployeeAddresses();
  }),
  "POST /api/employee_emergency_contacts" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->createEmployeeEmergencyContacts();
  }),
  "POST /api/employee_documents" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->createEmployeeDocuments();
  }),
  "POST /api/department" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_DEPARTMENTS])],
    function() {
      return (New DepartmentController())->createDepartment();
  }),
  "POST /api/employee_attendances/csv_insert" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_ATTENDANCES])],
    function() {
      return (New EmployeeController())->insertEmployeeAttendancesCSV();
  }),
  "POST /api/my_leave" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::CREATE_LEAVE])],
    function(UserModel $user) {
      return (New UserController())->createMyLeave($user);
  }),
  "POST /api/notification" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
      return (New NotificationController())->createNotification($user);
  }),
  "POST /api/employee-clock_in" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_ATTENDANCES])],
    function() {
      return (New EmployeeController())->employeeClockIn();
  }),
  "POST /api/employee-clock_out" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_ATTENDANCES])],
    function() {
      return (New EmployeeController())->employeeClockOut();
  }),
  "POST /api/draft" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new DraftController())->createDraft($user);
  }),
  "POST /api/realize-draft" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_EMPLOYEES])],
    function() {
    return (new DraftController())->convertDraftToRealData();
  }),
  "POST /api/request-employee_registration" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::REQUEST_REGISTER_EMPLOYEE])],
    function(UserModel $user) {
    return (new RequestController())->requestRegisterEmployee($user);
  }),
  "PATCH /api/employee" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->updateEmployee();
  }),
  "PATCH /api/employee_addresses" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->updateEmployeeAddresses();
  }),
  "PATCH /api/employee_emergency_contacts" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->updateEmployeeEmergenctContacts();
  }),
  "PATCH /api/employee_documents" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->updateEmployeeDocuments();
  }),
  "PATCH /api/employee_jobs" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([[PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::REQUEST_REGISTER_EMPLOYEE]])],
    function() {
      return (new EmployeeController())->updateEmployeeJobs();
  }),
  "PATCH /api/employee_leave_approval" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_REQUESTS])],
    function() {
      return (new EmployeeController())->updateEmployeeLeaveStatus();
    }),
  "PATCH /api/department" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_DEPARTMENTS])],
    function() {
      return (new DepartmentController())->updateDepartment();
    }),
  "PATCH /api/employee_registered" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_REQUESTS, PermissionConstant::MANAGE_EMPLOYEES])],
    function() {
      return (new EmployeeController())->completeEmployeeRegistration();
    }),
  "PATCH /api/reset-password" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_EMPLOYEES])],
    function() {
      return (new UserController())->updatePassword();
    }),
  "PATCH /api/update-access" => withMiddleware(
    [AuthMiddleware::class, requiredPermissions([PermissionConstant::MANAGE_ACCESS])],
    function() {
      return (new AuthController())->updateAccess();
   }),
  "PATCH /api/draft" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new DraftController())->updateDraft($user);
  }),
  "PATCH /api/update-request-status" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new RequestController())->updateRequestStatus($user);
  }),
  "DELETE /api/my-draft" => withMiddleware(
    [AuthMiddleware::class],
    function(UserModel $user) {
    return (new DraftController())->deleteMyDraft($user);
  }),
];

function allowedRoles(array $roles) {
  return function (callable $handler) use ($roles) {
    return function(UserModel $user) use ($handler,$roles) {
      if (empty(array_intersect(array_keys($user->roles),$roles))) {
        throw new \Exception("You do not have permission to access this path");
      }
      return $handler($user);
    };
  };
}

function requiredPermissions(array $permissions) {
  return function (callable $handler) use ($permissions) {
    return function(UserModel $user) use ($handler,$permissions) {
      $userPermissions = getAllUserPermissions($user);
      foreach ($permissions as $perm) {
        if (!is_array($perm)) {
          if (!in_array($perm, $userPermissions)) {
            throw new \Exception("You do not have permission to access this path");
          }
        } else {
          if (empty(array_intersect($perm,$userPermissions))) {
            throw new \Exception("You do not have permission to access this path");
          }
        }
      }
      return $handler($user);
    };
  };
}

function withMiddleware(array $middlewares, callable $handler): callable
{
  return array_reduce(
    array_reverse($middlewares),
    function ($next, $middleware) {
      if (is_callable($middleware)) {
        return $middleware($next);
      }
      return function () use ($middleware, $next) {
        return (new $middleware())->handle($next);
      };
    },
    $handler
  );
}

function findPath($path)
{
  global $VIEW_PATH, $API_PATH;

  if (substr($path, 0, 5) === "/api/") {
    return $API_PATH;
  }

  return $VIEW_PATH;
}

function runRoute($method, $path)
{
  $routes = findPath($path);
  $requestString = "$method $path";

  if (!isset($routes[$requestString])) {
    echo "Page not found.";
    http_response_code(404);
    return;
  }

  try {
    $output = $routes[$requestString]();
    if ($output instanceof RedirectDef) {
      $output->redirect();
    } else if (is_object($output) or is_array($output)) {
      header("Content-Type: application/json");
      echo json_encode($output);
    } else if (is_string($output)) {
      echo $output;
    } 
  } catch (\Throwable $error) {
    if ($_ENV["PHP_ENV"] == "dev") {
      echo $error;
    }
    http_response_code(500);
  }
}
runRoute($method, $path);
?>
