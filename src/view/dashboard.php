<?php
session_start();

use App\Constant\RoleConstant;
use App\Constant\PermissionConstant;
use App\Model\DraftModel;
use App\Model\RequestModel;

$NAVIGATIONS = [
  ['id' => 'dashboard', 'label' => 'Dashboard', 'icon' => 'home', 'color' => 'from-blue-500 to-cyan-500'],
  ['id' => 'employee-docs', 'label' => 'Staffs Documents', 'icon' => 'file-text', 'color' => 'from-purple-500 to-violet-500'],
  ['id' => 'register-approval', 'label' => 'Approval Staffs', 'icon' => 'check-circle', 'color' => 'from-orange-500 to-red-500', 'badge' => '8'],
  ['id' => 'staff-management', 'label' => 'Staffs Management', 'icon' => 'users', 'color' => 'from-pink-500 to-rose-500'],
  ['id' => 'roles-and-permissions', 'label' => 'Access Management', 'icon' => 'badge', 'color' => 'from-sky-500 to-indigo-500'],
  ['id' => 'verification', 'label' => 'Attendance Sheet', 'icon' => 'user-check', 'color' => 'from-indigo-500 to-blue-500'],
  ['id' => 'reports', 'label' => 'Reports and Logs', 'icon' => 'file-bar-chart', 'color' => 'from-teal-500 to-cyan-500'],
  ['id' => 'upload-data', 'label' => 'Upload Data', 'icon' => 'upload', 'color' => 'from-sky-500 to-indigo-500'],
  ['id' => 'department', 'label' => 'Department', 'icon' => 'badge', 'color' => 'from-sky-500 to-indigo-500'],
];

if (!$isStaff) {
  $navigationItems = array_filter($NAVIGATIONS, function($item) use ($PAGE_PERMISSIONS,$userPermissions) {
    $pagePermissions = $PAGE_PERMISSIONS[$item["id"]];
    foreach ($pagePermissions as $perm) {
      if (is_array($perm)) {
        if (empty(array_intersect($userPermissions,$perm))) {
          return false;
        }
      } else {
        if (!in_array($perm, $userPermissions)) {
          return false;
        }
      }
    }
    return true;
  });
  $navFirst = array_values($navigationItems)[0]["id"];
  $activeItem = $_GET['page'] ?? $navFirst;
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GMAC NEXUS - Dashboard</title>

    <?php
      $constRoles = (new \ReflectionClass(RoleConstant::class))->getConstants();
      $constPermissions = (new \ReflectionClass(PermissionConstant::class))->getConstants();
      $permissionsStr = implode(",",array_map(function($key,$value) {
        return "'$key':'$value'"; 
      }, array_keys($constPermissions), array_values($constPermissions)));
      $rolesStr = implode(",",array_map(function($key,$value) {
        return "'$key':'$value'"; 
      }, array_keys($constRoles), array_values($constRoles)));
      $draftsStr = implode(",", array_map(function($key,$value) {
        return "'$key':'$value'";
      }, array_keys(DraftModel::TYPE), array_values(DraftModel::TYPE)));
      $requestStr = implode(",", array_map(function($key,$value) {
        return "'$key':'$value'";
      }, array_keys(RequestModel::TYPE), array_values(RequestModel::TYPE)));
      echo "
        <script type='text/javascript'>
          const CONSTANTS = {
            PERMISSION: {
              $permissionsStr
            }, 
            ROLE: {
              $rolesStr
            },
            DRAFT: {
              $draftsStr
            },
            REQUEST: {
              $requestStr
            },
            ATTENDANCE_GRACE_PERIOD: $attendanceGracePeriod,
          };
        </script>
      ";
    ?>

    <!-- Lucide Icons CDN -->
    <script src="public/assets/js/lucide.min.js"></script>

    <!-- Custom CSS -->
    <link rel="stylesheet" href="public/dashboard.css">
    <link href="public/assets/css/sweetalert2.min.css" rel="stylesheet">
    <link href="public/output.css" rel="stylesheet">
</head>

<body class="bg-232" 
  data-user-permissions="<?php echo implode(",",array_map(function($item) {return "$item";},$userPermissions)) ?>"
  data-navigate_first="<?php echo $navFirst;?>" 
  data-user-role="<?php echo $userData->role ?>"
  data-user-roles="<?php echo implode(",",array_keys($userData->roles)); ?>"
  <?php echo $isStaff ? "data-is-staff" : "" ?>
>

    <?php include __DIR__ . '/components/header.php'; ?>



    <div class="flex">
        <?php !$isStaff && include __DIR__ . '/components/sidebar.php'; ?>
        <!-- Main Content Area -->
        <main class="flex-1 p-8">
            <div class="max-w-7xl mx-auto" id="main-content-area">
                <?php
                include __DIR__ . '/load-content.php';
                ?>
            </div>
        </main>
    </div>

    <!-- Mobile Overlay -->
    <div id="mobile-overlay" class="mobile-overlay"></div>




    <script src="public/assets/js/sweetalert2.all.min.js"></script>

    <!-- PATHING FOR THE MEANTIM -->
    <script src="public/assets/js/dashboard.js"></script>
</body>

</html>
