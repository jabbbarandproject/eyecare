export type Role = "ADMIN" | "STAFF" | "CUSTOMER";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  role: Role;
  isActive: boolean;
}
