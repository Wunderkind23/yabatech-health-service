export interface UserAttributeI {
  id: number;
  fullName: string;
  email: string;
  isSocial: boolean;
  isVerified: boolean;
  password?: string;
  lastLogin?: Date;
}

export interface AdminUserAttributeI {
  id: number;
  userId: number;
  roleId: number;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

export interface AdminUserInviteAttributeI {
  id: number;
  email: string;
  lastSent: Date;
}

export interface DefaultAdminUserData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
}

export interface InviteData {
  emails: string[];
}

export interface AdminUserFromInviteData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  password: string;
}

export interface AdminUserData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  roleId: number;
}

export interface AdminUserBulkData {
  firstName: string;
  lastName: string;
  email: string;
}

export interface AdminUserBulkUploadData {
  Email: string;
  'First Name': string;
  'Last Name': string;
}

export interface VerifyUserPassword {
  password: string;
  confirmPassword: string;
}
