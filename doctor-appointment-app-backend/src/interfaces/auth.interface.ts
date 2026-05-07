import {
  GenderEnum,
  PayoutStatusEnum,
  TransactionTypeEnum,
  UserRoleEnum,
  VerificationStatusEnum,
} from '../enums';

// Interfaces
export interface UserAttributeI {
  id: number;
  firstName: string;
  lastName: string;
  password: string;
  phoneNumber: string;
  email: string;
  imageUrl?: string;
  gender: GenderEnum;
  role: UserRoleEnum;
  credits: number;
  verificationStatus: VerificationStatusEnum;
  isActive: boolean;
  dob: Date;
}

export interface OtpAttributeI {
  otp: string;
  isUsed: boolean;
  email: string;
}
