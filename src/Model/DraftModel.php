<?php
  namespace App\Model;

  class DraftModel {
    public string $id;
    public string $type;
    public ?array $data;
    public string $status;
    public ?string $created_by;
    public ?int $created_at;
    public ?int $updated_at;

    const TYPE = [
      "EMPLOYEE_REGISTRATION" => "employee_registration",
    ];

    public function __construct(array $data) {
      $this->id = $data["id"];
      $this->type = $data["type"];
      $this->data = $data["data"] ?? NULL;
      $this->status = $data["status"] ?? "ONDRAFT";
      $this->created_by = $data["created_by"] ?? NULL;
      $this->created_at = $data["created_at"] ?? NULL;
      $this->updated_at = $data["updated_at"] ?? NULL;
    }

    public static function getDraftById($db,array $data): DraftModel {
      $sql = "SELECT * FROM drafts WHERE status = 'ONDRAFT' AND id = ?";
      $stmt = $db->prepare($sql);
      $stmt->bind_param("s",$data["id"],);
      $stmt->execute();
      $result = $stmt->get_result();
      
      if (!($draft = $result->fetch_assoc())) {
        throw new \Exception("Draft with given id is not found!");
      } 

      return new DraftModel([
        "id" => $draft["id"], 
        "type" => $draft["type"], 
        "data" => json_decode($draft["data"],true),
        "created_by" => $draft["created_by"], 
        "created_at" => strtotime($draft["created_at"]), 
        "updated_at" => strtotime($draft["updated_at"]), 
      ]);
    } 

    public static function getMyDraftById($db,array $data): DraftModel {
      $sql = "SELECT * FROM drafts WHERE created_by = ? AND status = 'ONDRAFT' AND type = ? AND id = ?";
      $stmt = $db->prepare($sql);
      $stmt->bind_param("sss",
        $data["created_by"],
        $data["type"],
        $data["id"],
      );
      $stmt->execute();
      $result = $stmt->get_result();
      
      if (!($draft = $result->fetch_assoc())) {
        throw new \Exception("Draft with given id is not found!");
      } 

      return new DraftModel([
        "id" => $draft["id"], 
        "type" => $draft["type"], 
        "data" => json_decode($draft["data"],true),
        "created_by" => $draft["created_by"], 
        "created_at" => strtotime($draft["created_at"]), 
        "updated_at" => strtotime($draft["updated_at"]), 
      ]);
    }

    public static function listAllMyActiveDrafts($db,array $data): array {
      $sql = "SELECT * FROM drafts WHERE created_by = ? AND status = 'ONDRAFT' AND type = ?";
      $stmt = $db->prepare($sql);
      $stmt->bind_param("ss",
        $data["created_by"],
        $data["type"],
      );
      $stmt->execute();
      $result = $stmt->get_result();
      $drafts = [];
      while($row = $result->fetch_assoc()) {
        $drafts[$row["id"]] = new DraftModel([
          "id" => $row["id"],
          "type" => $row["type"],
          "data" => json_decode($row["data"],true),
          "created_at" => strtotime($row["created_at"]),
          "updated_at" => strtotime($row["updated_at"]),
        ]);
      };
      return $drafts;
    }

    public static function create($db,array $data): DraftModel {
      $sql = "INSERT INTO drafts (id, type, data, created_by) VALUES (?,?,?,?)";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $jsonStr = json_encode($data["data"]);
      $stmt->bind_param("ssss",
        $data["id"],
        $data["type"],
        $jsonStr,
        $data["created_by"],
      );
      
      if (!$stmt->execute()) {
        throw new \Exception("Insertion Failed!");
      }

      return new DraftModel([
        "id" => $data["id"],
        "type" => $data["type"],
        "data" => $data["data"],
        "created_by" => $data["created_by"],
      ]);
    }

    public static function updateDraft($db,array $data): bool {
      $sql = "UPDATE drafts SET data = ?, updated_at = NOW() WHERE created_by = ? AND type = ? AND id = ?";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $jsonStr = json_encode($data["data"]);
      $stmt->bind_param("ssss",
        $jsonStr,
        $data["created_by"],
        $data["type"],
        $data["id"],
      );
      return $stmt->execute();
    } 

    public static function updateMyDraftStatus($db,array $data): bool {
      $sql = "UPDATE drafts SET status = ?, updated_at = NOW() WHERE created_by = ? AND type = ? AND id = ?";
      $db->query("SET time_zone = '+00:00';");
      $stmt = $db->prepare($sql);
      $stmt->bind_param("ssss",
        $data["status"],
        $data["created_by"],
        $data["type"],
        $data["id"],
      );
      return $stmt->execute();
    }
  }
?>

