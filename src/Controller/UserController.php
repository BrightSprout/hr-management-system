<?php
  namespace App\Controller;
 
  use App\Database\DB;
  use App\Model\UserModel;
  use App\Model\EmployeeAddressModel;
  use App\Model\EmployeeJobModel;
  use App\Model\EmployeeEmergencyContactModel;
  use App\Model\EmployeeDocumentModel;
  use App\Model\EmployeeAttendanceModel;
  use App\Model\EmployeeLeaveModel;
  use App\Helper\UUIDGenerator;
  use App\Model\RequestModel;

  class UserController {
    public function listUsers() {
      $db = DB::connect();

      return UserModel::listUsers($db);
    }

    public function getEmployeeInfo(UserModel $user) {
      $db = DB::connect();

      return UserModel::getEmployeeInfo($db, [
        "id" => $user->id,
      ]);
    }

    public function listMyAddresses(UserModel $user): array {
      $db = DB::connect();

      return EmployeeAddressModel::listByUserId($db, [
        "user_id" => $user->id,
      ]); 
    }

    public function listMyJobs(UserModel $user): array {
      $db = DB::connect();

      return EmployeeJobModel::listByUserId($db, [
        "user_id" => $user->id,
      ]); 
    }

    public function listMyEmergencyContacts(UserModel $user): array {
      $db = DB::connect();

      return EmployeeEmergencyContactModel::listByUserId($db, [
        "user_id" => $user->id,
      ]); 
    }

    public function listMyDocuments(UserModel $user): array {
      $db = DB::connect();

      return EmployeeDocumentModel::listByUserId($db, [
        "user_id" => $user->id,
      ]); 
    }

    public function listMyAttendances(UserModel $user): array {
      $db = DB::connect();

      return EmployeeAttendanceModel::listByUserId($db, [
        "user_id" => $user->id,
      ]);
    }

    public function listMyLeaves(UserModel $user): array {
      $db = DB::connect();

      return EmployeeLeaveModel::listByUserId($db, [
        "user_id" => $user->id,
      ]);
    }

    public function createMyLeave(UserModel $user) {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);
      $MAX_DAYS = 10;

      $totalDays = 0;
      $leaves = EmployeeLeaveModel::myLeavesOfCurrentYear($db, [
        "user_id" => $user->id,
      ]); 
      foreach ($leaves as $leave) {
        $leave = (array) $leave;
        if ($leave["status"] == "APPROVED") {
          $totalDays += ceil(($leave["end_date"] - $leave["start_date"]) / 86400) + 1;
        }
        if ($leave["status"] != "REJECTED" && max($json["start_date"],$leave["start_date"]) <= min($json["end_date"],$leave["end_date"])) {
          throw new \Exception("Already filed a leave on a given date.");
        }
      }
      $requestedDays = ceil(($json["end_date"] - $json["start_date"]) / 86400) + 1;
      if ($totalDays + $requestedDays > $MAX_DAYS) {
        throw new \Exception("You cannot file more than 10 leave days this year.");
      }

      $db->begin_transaction();
      try {
        $employee = UserModel::getEmployeeInfo($db, [
          "id" => $user->id,
        ]);
        $leave = EmployeeLeaveModel::create($db,[
          "id" => UUIDGenerator::v4(),
          "employee_id" => $employee->id,
          "type" =>  $json["type"],
          "reason" => $json["reason"],
          "start_date" => $json["start_date"],
          "end_date" => $json["end_date"], 
        ]);
        RequestController::createUniqueRequest($db,[
          "type" => RequestModel::TYPE["LEAVE"],
          "data" => ["id" => $leave->id],
          "requested_by" => $user->id,
          "requested_by_name" => sprintf(RequestController::$requestedByNameFormat, 
            $user->username,
            $user->employee["last_name"],
            $user->employee["first_name"],
            mb_substr($user->employee["middle_name"], 0, 1),
          ),
        ]);
        $db->commit();
      } catch (\Exception $e) {
        $db->rollback();
        throw $e;
      }

      return $leave;
    } 

    public function updatePassword() {
      $db = DB::connect(); 
      $json = json_decode(file_get_contents('php://input'),true);

      $newPassword = hash_hmac("sha256", $json["new_password"], $_ENV["PEPPER_KEY"]);
      
      return [
        "success" => UserModel::updatePassword($db, [
          "password" => password_hash($newPassword, PASSWORD_DEFAULT),
          "id" => $json["user_id"],
        ])
      ];
    }
  }
?>
