<?php
  namespace App\Controller;

  use App\Database\DB;
  use App\Helper\UUIDGenerator;
  use App\Model\UserModel;
  use App\Model\RequestModel;
  use App\Controller\DraftController;
  use App\Controller\EmployeeController;
 
  class RequestController {
    public static string $requestedByNameFormat = "%s(%s, %s %s.)";

    public function listPendingRequests() {
      $db = DB::connect();

      return RequestModel::listPendingRequests($db);
    }

    public function countPendingRequests() {
      $db = DB::connect();

      return [
        "total" => RequestModel::countPendingRequests($db)
      ];
    }

    public function createRequest(UserModel $user) {
      $db = db::connect();
      $json = json_decode(file_get_contents('php://input'),true);

      return RequestController::createUniqueRequest($db, [
        "type" => $json["type"],
        "data" => $json["data"],
        "requested_by" => $user->id,
        "requested_by_name" => sprintf(RequestController::$requestedByNameFormat, 
          $user->username,
          $user->employee["last_name"],
          $user->employee["first_name"],
          mb_substr($user->employee["middle_name"], 0, 1),
        ),
      ]);
    }

    public static function createUniqueRequest($db,array $data) {
      $similarRequest = RequestModel::getSimilarRequest($db, [
        "type" => $data["type"],
        "data" => $data["data"],
        "requested_by" => $data["requested_by"], 
      ]);
      if ($similarRequest) {
        if (!RequestModel::refreshRequest($db, ["id" => $similarRequest->id])) {
          throw new \Exception("Refreshing request failed");
        }
        return $similarRequest;
      }

      return RequestModel::create($db, [
        "id" => UUIDGenerator::v4(),
        "type" => $data["type"],
        "data" => $data["data"],
        "requested_by" => $data["requested_by"],
        "requested_by_name" => $data["requested_by_name"],
      ]);
    }

    public function requestRegisterEmployee(UserModel $user) {
      $db = db::connect();
      $json = json_decode(file_get_contents('php://input'),true);

      $employee = $user->employee;

      return RequestController::createUniqueRequest($db, [
        "type" => RequestModel::TYPE["EMPLOYEE_REGISTRATION"],
        "data" => [
          "id" => $json["draft_id"], 
          "draft" => $json["draft"],
        ],
        "requested_by" => $user->id,
        "requested_by_name" => sprintf(RequestController::$requestedByNameFormat, 
          $user->username,
          $employee ? $employee["last_name"] : NULL,
          $employee ? $employee["first_name"] : NULL,
          $employee ? mb_substr($employee["middle_name"], 0, 1) : NULL,
        ),
      ]);
    }

    public function updateRequestStatus(UserModel $user) {
      $db = db::connect();
      $json = json_decode(file_get_contents('php://input'),true);

      $request = RequestModel::getRequestById($db, ["id" => $json["id"]]);
      $data = $request->data;

      $decisions = [
        RequestModel::TYPE["EMPLOYEE_REGISTRATION"] => [
           "APPROVED" => function(array $data) use ($db) {
             return DraftController::toRealData($db, $data);
           },
           "REJECTED" => function(array $data) use ($db, $user) {
             return DraftController::abandonMyDraft($db, [
               "created_by" => $user->id,
               "type" => $data["type"],
               "id" => $data["id"],
             ]);
           },
         ],
        RequestModel::TYPE["LEAVE"] => [
           "APPROVED" => function(array $data) use ($db) {
             return EmployeeController::updateEmployeeLeaveStat($db,[
               "status" => "APPROVED",
               "id" => $data["id"],  
             ]);
           },
           "REJECTED" => function(array $data) use ($db) {
             return EmployeeController::updateEmployeeLeaveStat($db,[
               "status" => "REJECTED",
               "id" => $data["id"],  
             ]);
           },
         ],
      ];
      
      if (!array_key_exists($request->type,$decisions)) {
        throw new \Exception("Invalid request type");
      }
      $action = $decisions[$request->type];
      if (!array_key_exists($json["decision"],$action)) {
        throw new \Exception("Invalid request decision");
      }

      $db->begin_transaction();
      try {
        $result = $action[$json["decision"]](array_merge($request->data, ["type" => $request->type]));
        RequestModel::updateStatus($db, [
          "decider_id" => $user->id,
          "status" => $json["decision"],
          "id" => $json["id"],
        ]);
        $db->commit();
      } catch (\Exception $e) {
        $db->rollback();
        throw $e;
      }
      
      return ["data" => $result]; 
    }
  }
?>
