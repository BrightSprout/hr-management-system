<?php
  namespace App\Constant;
  
  class RolesConstant { 
    const JOIN = [
      RoleConstant::GMAC => [
        PermissionConstant::MANAGE_EMPLOYEES,PermissionConstant::VIEW_EMPLOYEES,PermissionConstant::VIEW_REQUESTS,
        PermissionConstant::MANAGE_REQUESTS,PermissionConstant::VIEW_LOGS,PermissionConstant::MANAGE_DEPARTMENTS,
        PermissionConstant::MANAGE_USERS,PermissionConstant::VIEW_USERS,PermissionConstant::UPDATE_LEAVE,
        PermissionConstant::VIEW_DOCUMENTS,PermissionConstant::MANAGE_ACCESS,PermissionConstant::VIEW_ACCESS,
        PermissionConstant::MANAGE_DOCUMENTS,PermissionConstant::VIEW_LEAVES,PermissionConstant::VIEW_ATTENDANCES,
        PermissionConstant::COUNT_REQUESTS,
      ],
      RoleConstant::HR => [
        PermissionConstant::VIEW_EMPLOYEES,PermissionConstant::VIEW_LOGS,PermissionConstant::MANAGE_USERS, 
        PermissionConstant::VIEW_DOCUMENTS,PermissionConstant::REQUEST_REGISTER_EMPLOYEE,PermissionConstant::VIEW_LEAVES,
        PermissionConstant::VIEW_ATTENDANCES,PermissionConstant::MANAGE_ATTENDANCES, PermissionConstant::MANAGE_DOCUMENTS,
        PermissionConstant::COUNT_REQUESTS,
      ],
      RoleConstant::STAFF => [
        PermissionConstant::CREATE_LEAVE,
      ],
    ];
  }
?>
