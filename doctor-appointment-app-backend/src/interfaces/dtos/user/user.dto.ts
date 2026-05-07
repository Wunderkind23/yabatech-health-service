import User from '../../../db/models/auth/user.model';
import { GenderEnum, SpecialtyEnum, UserRoleEnum } from '../../../enums';

export interface ChangeUserPasswordDto {
  currentPassword: string;
  confirmPassword: string;
}

export interface ResetUserPasswordDto {
  confirmPassword: string;
}

export interface LoginUserDto extends Pick<User, 'email' | 'password'> {}

export interface CreateUserDto
  extends Pick<
    User,
    | 'firstName'
    | 'email'
    | 'password'
    | 'lastName'
    | 'role'
    | 'phoneNumber'
    | 'gender'
  > {
  role: UserRoleEnum;
  dob?: Date;
  medicalLicense?: string;
  specialization?: SpecialtyEnum;
  yearsOfExperience?: number;
  hospitalAffiliation?: string;
  professionalBio?: string;
  matricNumber?: string;
  hospitalId?: string;
}

export interface ForgotPasswordDto extends Pick<User, 'email'> {}

export interface VerifyMailDto extends Pick<User, 'email'> {}

export interface sendOTPDto extends Pick<User, 'email'> {
  otp: string;
}

export interface verifyOTPDto extends Pick<User, 'email'> {
  otp: string;
}

export interface resendOTPDto extends Pick<User, 'email'> {}

export interface resetPasswordDto {
  newPassword: string;
  email: string;
}
