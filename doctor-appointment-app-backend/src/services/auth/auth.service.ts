import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import User from '../../db/models/auth/user.model';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../errors';
import serverConfig from '../../config/server.config';
import helperUtil from '../../utils/helper.util';
import mailUtil from '../../utils/mail.util';
import { DecodedToken } from '../../interfaces/auth';
import { Request } from 'express';
import Otp from '../../db/models/auth/otp.model';
import userService from './user.service';
import {
  CreateUserDto,
  LoginUserDto,
  resetPasswordDto,
} from '../../interfaces/dtos/user/user.dto';
import BaseService from '../base.service';
import { VerificationStatusEnum } from '../../enums';
import { Doctor, Patient } from '../../db/models';

class AuthService extends BaseService<User> {
  constructor() {
    super(User, 'User');
  }

  private includables = [
    this.generateIncludeable(Doctor, 'doctor'),
    this.generateIncludeable(Patient, 'patient'),
  ];

  private AuthEncryptKey = fs
    .readFileSync(path.join(process.cwd(), 'private.key'))
    .toString();

  private AuthDecryptKey = fs
    .readFileSync(path.join(process.cwd(), 'public.key'))
    .toString();

  public async login(data: LoginUserDto, req: Request) {
    const { email, password } = data;

    const user = await this.defaultModel.scope('withPassword').findOne({
      where: { email },
      include: this.includables,
    });

    if (!user || !this.validatePassword(user, password)) {
      throw new ConflictError('Email or password is incorrect.');
    }

    if (!user.verificationStatus || user.verificationStatus !== 'VERIFIED') {
      throw new ConflictError(
        'You need to verify your account before you can login.',
      );
    }

    if (user.role === 'DOCTOR') {
      const suspended = user?.doctor?.isSuspended;
      if (suspended) {
        throw new UnauthorizedError(
          'You are not allowed to use this platform.',
        );
      }
    }

    const { password: ps, ...userWithoutPassword } = user.toJSON();

    const payloadUser = userWithoutPassword as User;
    const accessToken = this.generateAccessToken(payloadUser);

    return { user: userWithoutPassword, accessToken };
  }

  public async signup(user: CreateUserDto): Promise<User> {
    const createdUser = await userService.create(user);

    await this.generateOTP(createdUser.email);

    return createdUser;
  }

  public async forgotPassword(email: string, req: Request): Promise<User> {
    const user = await this.getOrError({ email });

    const [operatingSystem, browserName] = [
      helperUtil.getOperatingSystem(req),
      helperUtil.getBrowserName(req),
    ];

    await mailUtil.sendForgotPasswordMail(user, operatingSystem, browserName);

    return user;
  }

  public async resetPassword(data: resetPasswordDto): Promise<User> {
    const { email, newPassword } = data;

    let user = await this.getOrError({
      email,
    });

    await user.update({ password: newPassword });

    return user;
  }

  public async generateOTP(email: string): Promise<string> {
    const otp = helperUtil.generateOTP();

    await Otp.create({
      otp,
      email,
      isUsed: false,
    });

    await mailUtil.sendOTPMail(otp, email);

    return otp;
  }

  public async resendOTP(email: string): Promise<string> {
    await Otp.destroy({
      where: { email, isUsed: false },
    });

    return this.generateOTP(email);
  }

  public async verifyOTP(email: string, otp: string): Promise<User> {
    const existingOTP = await Otp.findOne({
      where: { email, otp, isUsed: false },
      order: [['createdAt', 'DESC']],
    });

    if (!existingOTP) {
      throw new NotFoundError('Invalid OTP provided.');
    }

    const otpAgeInMinutes =
      (Date.now().valueOf() - new Date(existingOTP.createdAt).valueOf()) /
      (1000 * 60);

    if (otpAgeInMinutes > 10) {
      throw new BadRequestError('OTP has expired. Please request a new one.');
    }

    await existingOTP.update({ isUsed: true });

    const user = await this.getOrError({ email });

    await user.update({ verificationStatus: VerificationStatusEnum.VERIFIED });

    return user;
  }

  public generateAccessToken(user: User): string {
    const accessToken = jwt.sign({ ...user }, this.AuthEncryptKey, {
      algorithm: 'RS256',
      expiresIn: 864000000,
    });

    return accessToken;
  }

  public validatePassword(user: User, password: string): boolean {
    try {
      return bcrypt.compareSync(password, user.password);
    } catch (error) {
      throw new BadRequestError(
        'Social login is required for authentication; password login is not supported.',
      );
    }
  }

  public async getUserForLogin(email: string, password: string) {
    let user = await this.defaultModel.scope('withPassword').findOne({
      where: { email },
      include: ['admin'],
    });

    if (!user || !this.validatePassword(user, password)) {
      throw new ConflictError('Admin email or password is incorrect.');
    }

    return user;
  }

  public verifyToken(token: string): DecodedToken {
    try {
      const payload = jwt.verify(token, this.AuthDecryptKey) as unknown as User;
      return {
        payload,
        expired: false,
      };
    } catch (error) {
      return {
        payload: null,
        expired: error.message.includes('expired') ? error.message : error,
      };
    }
  }
}

export default new AuthService();
