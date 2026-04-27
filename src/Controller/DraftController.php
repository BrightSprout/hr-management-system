<?php
  namespace App\Controller;

  use App\Database\DB;
  use App\Helper\UUIDGenerator;
  use App\Model\UserModel;
  use App\Model\DraftModel;
  use App\Model\EmployeeModel;
  use App\Model\EmployeeAddressModel;
  use App\Model\EmployeeJobModel;
  use App\Model\EmployeeEmergencyContactModel;
  use App\Model\EmployeeDocumentModel;
  use App\Constant\RoleConstant;
  use App\Constant\RolesConstant;
  use App\Helper\PasswordGenerator;
 
  class DraftController {
    public function getMyDraftById(UserModel $user) {
      $db = DB::connect();

      return DraftModel::getMyDraftById($db, [
        "id" => $_GET["id"],
        "type" => $_GET["type"],
        "created_by" => $user->id,
      ]);
    }

    public function listAllMyActiveDrafts(UserModel $user) {
      $db = DB::connect();

      return DraftModel::listAllMyActiveDrafts($db, [
        "type" => $_GET["type"],
        "created_by" => $user->id,
      ]);
    }

    public function createDraft(UserModel $user) {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);

      return DraftModel::create($db, [
        "id" => UUIDGenerator::v4(),
        "type" => $json["type"],
        "data" => $json["data"],
        "created_by" => $user->id,
      ]);
    }

    public function updateDraft(UserModel $user) {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);

      return ["success" => DraftModel::updateDraft($db, [
        "id" => $json["id"],
        "type" => $json["type"],
        "data" => $json["data"],
        "created_by" => $user->id,
      ])];
    }

    public function convertDraftToRealData() {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);
      return DraftController::toRealData($db, $json);
    }

    public static function toRealData($db,array $data) {
      $draft = DraftModel::getDraftById($db, ["id" => $data["id"]]);
      $db->begin_transaction();
      try {
        $password = PasswordGenerator::generate(10);
        $pwdPeppered = hash_hmac("sha256", $password, $_ENV["PEPPER_KEY"]);  
        $user = UserModel::create($db,
          [
            "id" => UUIDGenerator::v4(),
            "username" => "wowuser" . UserModel::countAllStaff($db),
            "password" => password_hash($pwdPeppered, PASSWORD_DEFAULT),
            "role" => "STAFF",
            "roles" => [
              RoleConstant::STAFF => RolesConstant::JOIN[RoleConstant::STAFF],
            ],
          ]
        );
        $employee = EmployeeModel::create($db, [
          "id" => UUIDGenerator::v4(),
          "user_id" => $user->id,
          "biometric_id" => $draft->data["employee"]["biometric_id"],
          "first_name" => $draft->data["employee"]["first_name"],
          "middle_name" => $draft->data["employee"]["middle_name"] ?? NULL,
          "last_name" => $draft->data["employee"]["last_name"],
          "suffix" => $draft->data["employee"]["suffix"] ?? NULL,
          "email" => $draft->data["employee"]["email"] ?? NULL,
          "phone_no" => $draft->data["employee"]["phone_no"],
          "dob" => $draft->data["employee"]["dob"],
          "gender" => $draft->data["employee"]["gender"],
          "created_by" => $draft->created_by,
        ]);
        foreach ($draft->data["addresses"] as $address) {
          EmployeeAddressModel::create($db, [
            "id" => UUIDGenerator::v4(),
            "employee_id" => $employee->id,
            "type" => $address["type"] ?? "CURRENT",
            "street_name" => $address["street_name"],
            "barangay" => $address["barangay"],
            "city" => $address["city"],
            "zipcode" => $address["zipcode"],
          ]);
        }
        foreach ($draft->data["emergency_contacts"] as $employeeContact) {
          EmployeeEmergencyContactModel::create($db, [
            "id" => UUIDGenerator::v4(),
            "employee_id" => $employee->id,
            "fullname" => $employeeContact["fullname"],
            "relationship" => $employeeContact["relationship"],
            "phone_no" => $employeeContact["phone_no"],
            "email" => $employeeContact["email"] ?? "",
            "address" => $employeeContact["address"],
            "is_primary" => $employeeContact["is_primary"] ?? 0,
          ]);
        }
        foreach ($draft->data["documents"] as $document) {
          EmployeeDocumentModel::create($db, [
            "id" => UUIDGenerator::v4(),
            "employee_id" => $employee->id,
            "type" => $document["type"] ?? NULL,
            "url" => $document["url"],
            "file_type" => $document["file_type"] ?? NULL,
            "name" => $document["name"],
          ]);
        }
        foreach ($draft->data["jobs"] as $job) {
          EmployeeJobModel::create($db, [
            "id" => UUIDGenerator::v4(),
            "employee_id" => $employee->id,
            "position" => $job["position"],
            "department" => $job["department"],
            "department_id" => $job["department_id"],
            "appointment_type" => $job["appointment_type"],
            "civil_service_eligibility" => $job["civil_service_eligibility"],
            "immediate_supervisor" => $job["immediate_supervisor"],
          ]);
        }
        if (!DraftModel::updateMyDraftStatus($db,[
          "status" => "COMPLETED",
          "created_by" => $draft->created_by,
          "type" => $draft->type,
          "id" => $draft->id,
        ])) {
          throw new \Exception("Draft Status Update Failed!");
        }
        $db->commit();
      } catch (\Exception $e) {
        $db->rollback();
        throw $e;
      } 
      $user->password = $password;
      return $user;
    }

    public function deleteMyDraft(UserModel $user) {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);
      
      return DraftController::abandonMyDraft($db, [
        "created_by" => $user->id,
        "type" => $_GET["type"],
        "id" => $_GET["id"],
      ]);
    }

    public static function abandonMyDraft($db,array $data) {
      return [
        "success" => DraftModel::updateMyDraftStatus($db,[
          "status" => "ABANDONED",
          "created_by" => $data["created_by"],
          "type" => $data["type"],
          "id" => $data["id"],
        ]),
      ];
    }
  }
?>
