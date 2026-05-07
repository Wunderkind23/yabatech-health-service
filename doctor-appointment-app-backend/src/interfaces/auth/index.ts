import User from '../../db/models/auth/user.model';

export interface DecodedToken {
  payload: User | null;
  expired: boolean | string | Error;
}

export interface Passwords {
  password?: string;
  currentPassword?: string;
  confirmPassword?: string;
}
export interface LoginAuditTrailAttributeI {
  id: number;
  userId: number;
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  region?: string;
  platform: Platform;
}

export enum Platform {
  WEB = 'Web',
  MOBILE = 'Mobile',
  UNKNOWN = 'Unknown',
}
