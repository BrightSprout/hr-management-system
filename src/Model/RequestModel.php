<?php
  namespace App\Model;

  class RequestModel {
    public string $id;
    public string $type;
    public string $status;
    public array $data;
    public string $requested_by;
    public string $requested_by_name;
    public ?int $requested_at;
    public ?string $decided_by;
    public ?int $decided_at;
    
    const TYPE = [
      "EMPLOYEE_REGISTRATION" => "employee_registration",
      "LEAVE" => "leave",
    ];

    public function __construct(array $data) {
      $this->id = $data["id"];
      $this->type = $data["type"];
      $this->status = $data["status"] ?? "PENDING";
      $this->data = $data["data"];
      $this->requested_by = $data["requested_by"];
      $this->requested_by_name = $data["requested_by_name"];
      $this->requested_at = $data["requested_at"] ?? NULL;
      $this->decided_by = $data["decided_by"] ?? NULL;
      $this->decided_at = $data["decided_at"] ?? NULL;
    }

    public static function countPendingRequests($db): int {
      $sql = "SELECT COUNT(*) FROM requests WHERE status = 'PENDING'";
      $result = $db->query($sql);  

      return $result->fetch_row()[0];
    }

    public static function getSimilarRequest($db,array $data): ?RequestModel {
      $sql = "SELECT * FROM requests WHERE type = ? AND status = 'PENDING' AND data = ? AND requested_by = ? AND requested_by_name = ? LIMIT 1";
      $stmt = $db->prepare($sql);
      $dataStr = json_encode($data["data"]);
      $stmt->bind_param("ssss",
        $data["type"],
        $dataStr,
        $data["requested_by"],
        $data["requested_by_name"],
      );
      $stmt->execute();
      $result = $stmt->get_result();
      
      if (!($request = $result->fetch_assoc())) {
        return NULL;
      } 

      return new RequestModel([
        "id" => $request["id"], 
        "type" => $request["type"], 
        "status" => $request["status"], 
        "data" => json_decode($request["data"],true),
        "requested_by" => $request["requested_by"], 
        "requested_by_name" => $request["requested_by_name"], 
        "requested_at" => strtotime($request["requested_at"]), 
        "decided_by" => $request["decided_by"], 
        "decided_at" => strtotime($request["decided_at"]),
      ]);
    } 

    public static function getRequestById($db,array $data): RequestModel {
      $sql = "SELECT * FROM requests WHERE id = ?";
      $stmt = $db->prepare($sql);
      $stmt->bind_param("s",$data["id"],);
      $stmt->execute();
      $result = $stmt->get_result();
      
      if (!($request = $result->fetch_assoc())) {
        throw new \Exception("Request with given id is not found!");
      } 

      return new RequestModel([
        "id" => $request["id"], 
        "type" => $request["type"], 
        "status" => $request["status"], 
        "data" => json_decode($request["data"],true),
        "requested_by" => $request["requested_by"], 
        "requested_by_name" => $request["requested_by_name"], 
        "requested_at" => strtotime($request["requested_at"]), 
        "decided_by" => $request["decided_by"], 
        "decided_at" => strtotime($request["decided_at"]),
      ]);
    }

    public static function listPendingRequests($db): array {
      $sql = "SELECT * FROM requests WHERE status = 'PENDING'";
      $result = $db->query($sql);
      $requests = [];
      while($row = $result->fetch_assoc()) {
        $requests[$row["id"]] = new RequestModel([
          "id" => $row["id"],
          "type" => $row["type"],
          "data" => json_decode($row["data"],true),
          "requested_by" => $row["requested_by"],
          "requested_by_name" => $row["requested_by_name"],
          "requested_at" => strtotime($row["requested_at"]),
        ]);
      };
      return $requests;
    }
    
    public static function create($db,array $data): RequestModel {
      $sql = "INSERT INTO requests (id, type, data, requested_by, requested_by_name) VALUES (?,?,?,?,?)";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $jsonStr = json_encode($data["data"]);
      $stmt->bind_param("sssss",
        $data["id"],
        $data["type"],
        $jsonStr,
        $data["requested_by"],
        $data["requested_by_name"],
      );
      
      if (!$stmt->execute()) {
        throw new \Exception("Insertion Failed!");
      }

      return new RequestModel([
        "id" => $data["id"],
        "type" => $data["type"],
        "data" => $data["data"],
        "requested_by" => $data["requested_by"],
        "requested_by_name" => $data["requested_by_name"],
      ]);
    }  

    public static function updateStatus($db,array $data): bool {
      $sql = "UPDATE requests SET status = ?, decided_by = ?, decided_at = NOW() WHERE id = ?";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $stmt->bind_param("sss",
        $data["status"],
        $data["decider_id"],
        $data["id"],
      );
      return $stmt->execute();
    }

    public static function refreshRequest($db,array $data) {
      $sql = "UPDATE requests SET requested_at = NOW() WHERE id = ?";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $stmt->bind_param("s",
        $data["id"],
      );
      return $stmt->execute();
    }
  }
?>

