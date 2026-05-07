/* eslint-disable @typescript-eslint/indent */
import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';

import {
  CreateUserDto,
  LoginUserDto,
  resendOTPDto,
  resetPasswordDto,
  verifyOTPDto,
  ForgotPasswordDto,
} from '../../interfaces/dtos/user/user.dto';
import BaseValidatorUtil from './base.validator';
import { UserRoleEnum, SpecialtyEnum, GenderEnum } from '../../enums';

class AuthValidatorUtil extends BaseValidatorUtil {
  public signUp = (req: Request): ValidationResult => {
    const baseSchema = {
      firstName: Joi.string().required().trim().min(2).max(50).messages({
        'string.empty': 'First name is required',
        'string.min': 'First name must be at least 2 characters',
      }),
      lastName: Joi.string().required().trim().min(2).max(50).messages({
        'string.empty': 'Last name is required',
        'string.min': 'Last name must be at least 2 characters',
      }),
      email: Joi.string().required().email().lowercase().trim().messages({
        'string.empty': 'Email is required',
        'string.email': 'Please provide a valid email address',
      }),
      password: Joi.string()
        .required()
        .min(8)
        .pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        )
        .messages({
          'string.empty': 'Password is required',
          'string.min': 'Password must be at least 8 characters',
          'string.pattern.base':
            'Password must contain uppercase, lowercase, number and special character',
        }),
      phoneNumber: Joi.string()
        .required()
        .trim()
        .pattern(/^[+]?[\d\s()-]+$/)
        .messages({
          'string.empty': 'Phone number is required',
          'string.pattern.base': 'Please provide a valid phone number',
        }),
      gender: Joi.string()
        .valid(...Object.values(GenderEnum))
        .required()
        .messages({
          'any.only':
            'Gender must be one of: ' + Object.values(GenderEnum).join(', '),
          'string.empty': 'Gender is required',
        }),
      role: Joi.string()
        .valid(...Object.values(UserRoleEnum))
        .required()
        .messages({
          'any.only':
            'Role must be one of: ' + Object.values(UserRoleEnum).join(', '),
          'string.empty': 'Role is required',
        }),
      dob: Joi.date().optional().max('now').iso().messages({
        'date.max': 'Date of birth cannot be in the future',
      }),
    };

    const doctorSchema = {
      medicalLicense: Joi.string()
        .when('role', {
          is: UserRoleEnum.DOCTOR,
          then: Joi.required(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'string.empty': 'Medical license is required for doctors',
          'any.unknown': 'Medical license should only be provided for doctors',
        }),
      specialization: Joi.string()
        .when('role', {
          is: UserRoleEnum.DOCTOR,
          then: Joi.valid(...Object.values(SpecialtyEnum)).required(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'any.only':
            'Specialization must be one of: ' +
            Object.values(SpecialtyEnum).join(', '),
          'string.empty': 'Specialization is required for doctors',
          'any.unknown': 'Specialization should only be provided for doctors',
        }),
      yearsOfExperience: Joi.number()
        .min(0)
        .max(100)
        .when('role', {
          is: UserRoleEnum.DOCTOR,
          then: Joi.required(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'number.base': 'Years of experience must be a number',
          'number.min': 'Years of experience cannot be negative',
          'number.max': 'Years of experience seems unrealistic',
          'any.required': 'Years of experience is required for doctors',
          'any.unknown':
            'Years of experience should only be provided for doctors',
        }),
      hospitalAffiliation: Joi.string()
        .when('role', {
          is: UserRoleEnum.DOCTOR,
          then: Joi.required(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'string.empty': 'Hospital affiliation is required for doctors',
          'string.min': 'Hospital affiliation must be at least 2 characters',
          'any.unknown':
            'Hospital affiliation should only be provided for doctors',
        }),
      professionalBio: Joi.string()
        .max(1000)
        .when('role', {
          is: UserRoleEnum.DOCTOR,
          then: Joi.optional(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'string.max': 'Professional bio must not exceed 1000 characters',
          'any.unknown': 'Professional bio should only be provided for doctors',
        }),
    };

    const studentSchema = {
      matricNumber: Joi.string()
        .when('role', {
          is: UserRoleEnum.PATIENT,
          then: Joi.required(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'string.empty': 'Matric is required for student',
          'any.unknown': 'Matric should only be provided for student',
        }),
      hospitalId: Joi.string()
        .when('role', {
          is: UserRoleEnum.PATIENT,
          then: Joi.optional(),
          otherwise: Joi.forbidden(),
        })
        .messages({
          'string.empty': 'hospital id is required for student',
          'any.unknown': 'hospital id should only be provided for student',
        }),
    };

    const schema = Joi.object<CreateUserDto>().keys({
      ...baseSchema,
      ...doctorSchema,
      ...studentSchema,
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public login = (req: Request): ValidationResult => {
    const schema = Joi.object<LoginUserDto>().keys({
      email: Joi.string().required().email().lowercase().trim().messages({
        'string.empty': 'Email is required',
        'string.email': 'Please provide a valid email address',
      }),
      password: Joi.string().required().messages({
        'string.empty': 'Password is required',
      }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public forgotPassword = (req: Request): ValidationResult => {
    const schema = Joi.object<ForgotPasswordDto>().keys({
      email: Joi.string().required().email().lowercase().trim().messages({
        'string.empty': 'Email is required',
        'string.email': 'Please provide a valid email address',
      }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public resetPassword = (req: Request): ValidationResult => {
    const schema = Joi.object<resetPasswordDto>().keys({
      email: Joi.string().email().required().lowercase().trim().messages({
        'string.empty': 'token is required',
      }),
      newPassword: Joi.string()
        .required()
        .min(8)
        .pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        )
        .messages({
          'string.empty': 'New password is required',
          'string.min': 'Password must be at least 8 characters',
          'string.pattern.base':
            'Password must contain uppercase, lowercase, number and special character',
        }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public verifyOtp = (req: Request): ValidationResult => {
    const schema = Joi.object<verifyOTPDto>().keys({
      email: Joi.string().required().email().lowercase().trim().messages({
        'string.empty': 'Email is required',
        'string.email': 'Please provide a valid email address',
      }),
      otp: Joi.string().required().length(6).pattern(/^\d+$/).messages({
        'string.empty': 'OTP is required',
        'string.length': 'OTP must be exactly 6 digits',
        'string.pattern.base': 'OTP must contain only numbers',
      }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public resendOTP = (req: Request): ValidationResult => {
    const schema = Joi.object<resendOTPDto>().keys({
      email: Joi.string().required().email().lowercase().trim().messages({
        'string.empty': 'Email is required',
        'string.email': 'Please provide a valid email address',
      }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };
}

export default new AuthValidatorUtil();
