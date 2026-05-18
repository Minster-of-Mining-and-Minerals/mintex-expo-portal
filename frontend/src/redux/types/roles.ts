export interface RolePermission {
  role_permission_id: string;
  permission: {
    permission_id: string;
    resource: string;
    action: string;
  };
}

export interface Role {
  role_id: string;
  name: string;
  description?: string;
  is_active: boolean;
  structure_id?: string | null;
  access_scope?: "private" | "public" | "structure";
  rolePermissions: RolePermission[];
  permission_percentage?: number;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
  permission_ids?: string[];
  /** Required when creating a role as a global admin (no structure on the account). */
  structure_id?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  permission_ids?: string[];
}
