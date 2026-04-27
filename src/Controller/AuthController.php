<?php
  namespace App\Controller;

  use App\Helper\UUIDGenerator;
  use App\Model\UserModel;
  use App\Model\ProfileModel;
  use App\Database\DB;
  use Firebase\JWT\JWT;
  use App\Constant\RoleConstant;
  use App\Constant\PermissionConstant;
  use App\Constant\RolesConstant;

  class AuthController {
    public function listRoles(): array {
      $db = DB::connect();

      return RolesConstant::JOIN;
    }

    public function login() {
      $db = DB::connect();
      $json = json_decode(file_get_contents('php://input'),true);
      $username = $json["username"];
      $user = UserModel::findByUsername($db,
        [
          "username" => $username
        ]
      );

      $pwdPeppered = hash_hmac("sha256", $json["password"], $_ENV["PEPPER_KEY"]);
      if (!password_verify($pwdPeppered, $user->password)) {
        throw new \Exception("Password does not match!");
      }
      
      $employee = NULL;
      try {
        $employee = UserModel::getEmployeeInfo($db, ["id" => $user->id]);
      } catch (\Exception $e) {}

      $payload = [
        "sub" => [
          "id" => $user->id,
          "username" => $username,
          "role" => $user->role,
          "roles" => $user->roles ?? [],
          "employee" => $employee,
        ],
        "exp" => time() + 900 // 15 mins
      ];

      $refreshPayload = [
        "sub" => [
          "id" => $user->id,
          "username" => $username,
          "role" => $user->role,
          "roles" => $user->roles ?? [],
          "employee" => $employee,
        ],
        "exp" => time() + 604800 // 7 days
      ];
      
      $accessToken = JWT::encode($payload, $_ENV["JWT_ACCESS_KEY"], "HS256");
      $refreshToken = JWT::encode($refreshPayload, $_ENV["JWT_REFRESH_KEY"], "HS256");

      setcookie("access_token", $refreshToken, time() + 900, "/", "", true, true);
      setcookie("refresh_token", $refreshToken, time() + 604800, "/", "", true, true);

      return "Successful Login!";     
    }

    public function updateAccess() {
      $db = DB::connect(); 
      $json = json_decode(file_get_contents('php://input'),true);
      
      $roles = [];
      $constRoles = (new \ReflectionClass(RoleConstant::class))->getConstants();
      $constPermissions = (new \ReflectionClass(PermissionConstant::class))->getConstants();

      foreach ($json["roles"] as $reqRole => $reqPermissions) {
        if (!in_array($reqRole,$constRoles)) {
          continue; 
        }
        $permissions = array_filter($reqPermissions, function($permission) use ($constPermissions) {
          return in_array($permission,$constPermissions);
        });  
        $roles[$reqRole] = $permissions;
      }

      return [
        "success" => UserModel::updateAccess($db, [
          "roles" => $roles,
          "id" => $json["user_id"],
        ])
      ];
    }
  }
?>
