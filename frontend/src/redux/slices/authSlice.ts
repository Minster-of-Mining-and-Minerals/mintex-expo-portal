import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UserProfile {
  user_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  profile_image: string | null;
  is_first_logged_in: boolean;
  /** Null when the user is a global (no-structure) administrator */
  structure_id?: string | null;
  department_id?: string | null;
  department?: { department_id: string; name: string } | null;
  structure?: { structure_id: string; name: string } | null;
}

interface PermissionsPayload {
  permissions: string[];
  roles: string[];
}

interface AuthState {
  user: UserProfile | null;
  roles: string[];
  /** Flat permission keys as "RESOURCE:ACTION" e.g. "USERS:READ" */
  permissions: string[];
  isLoaded: boolean;
}

const initialState: AuthState = {
  user: null,
  roles: [],
  permissions: [],
  isLoaded: false,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
    },
    setPermissions: (state, action: PayloadAction<PermissionsPayload>) => {
      state.roles = action.payload.roles;
      state.permissions = action.payload.permissions;
      state.isLoaded = true;
    },
    clearUserProfile: (state) => {
      state.user = null;
      state.roles = [];
      state.permissions = [];
      state.isLoaded = false;
    },
  },
});

export const { setUser, setPermissions, clearUserProfile } = authSlice.actions;
export default authSlice.reducer;
