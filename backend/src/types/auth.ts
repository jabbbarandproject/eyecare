/** The admin panel is owner-only, so ADMIN is the only role. */
export type Role = "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  role: Role;
  isActive: boolean;
}
