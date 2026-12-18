export type Role = 'ADMIN' | 'INSTRUCTOR' | 'USER';
export type AccessStatus = 'PENDING' | 'ACTIVE' | 'BLOCKED';

export type AuthUser = {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  accessStatus: AccessStatus;
  accessSource: string | null;
};