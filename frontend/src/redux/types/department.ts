export interface Department {
  department_id: string;
  structure_id: string;
  parent_id?: string | null;
  name: string;
  level: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  parent?: Department;
  children?: Department[];
  users?: {
    user_id: string;
    full_name: string;
    email: string;
    is_active: boolean;
  }[];
  structure?: {
    structure_id: string;
    name: string;
  };
}

export interface CreateDepartmentPayload {
  structure_id: string;
  name: string;
  parent_id?: string | null;
  level?: number;
  is_active?: boolean;
}

export interface UpdateDepartmentPayload {
  name?: string;
  parent_id?: string | null;
  level?: number;
  is_active?: boolean;
}

export interface AssignUsersToDepartmentPayload {
  department_id: string;
  user_ids: string[];
}

export interface RemoveUserFromDepartmentPayload {
  user_id: string;
}
