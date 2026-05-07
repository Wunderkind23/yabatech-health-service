import jwt from 'jsonwebtoken';
import authenticateService from './auth.service';
import User from '../../db/models/auth/user.model';
import { ConflictError, NotFoundError } from '../../errors';
import serverConfig from '../../config/server.config';
import logger from '../../logger';
import { Passwords } from '../../interfaces/auth';
import { UserRoleEnum, VerificationStatusEnum } from '../../enums';
import { VerifyUserPassword } from '../../interfaces/user';
import { patientService } from '../patient';
import { CreateUserDto } from '../../interfaces/dtos/user/user.dto';
import { doctorService } from '../doctor';
import Otp from '../../db/models/auth/otp.model';
import BaseService from '../base.service';
import { StudentPatient } from '../../db/models';

class UserService extends BaseService<User> {
  constructor() {
    super(User, 'user');
  }
  private UserModel = User;

  public async create(data: CreateUserDto): Promise<User> {
    const {
      firstName,
      lastName,
      email,
      password,
      phoneNumber,
      role,
      dob,
      gender,
    } = data;

    const attributes = {
      firstName,
      lastName,
      email,
      phoneNumber,
      password,
      dob,
      gender,
      role,
    };

    let userData: User;

    await this.UserModel.sequelize.transaction(async (transaction) => {
      const isExisting = await this.getByEmail(email, false);

      if (isExisting && isExisting.verificationStatus === 'VERIFIED') {
        throw new ConflictError('An account already exists with this email.');
      }

      if (isExisting && isExisting.verificationStatus !== 'VERIFIED') {
        await Otp.destroy({ where: { email: isExisting?.email }, transaction });
        await isExisting.destroy({ transaction });
      }

      const user = await this.UserModel.create(
        {
          ...attributes,
        },
        { transaction },
      );

      if (role === UserRoleEnum.PATIENT) {
        const patient = await patientService.create(
          { userId: user.id, credits: 1000 },
          transaction,
        );

        const { matricNumber, hospitalId } = data;

        const isExistingStudent = await StudentPatient.findOne({
          where: { matricNumber },
        });

        if (!isExistingStudent) {
          await StudentPatient.create(
            { patientId: patient.id, matricNumber, hospitalId },
            { transaction },
          );
        }
      }

      if (role === UserRoleEnum.DOCTOR) {
        const {
          medicalLicense,
          specialization,
          yearsOfExperience,
          hospitalAffiliation,
          professionalBio,
        } = data;

        await doctorService.create(
          {
            userId: user.id,
            termsAccepted: true,
            medicalLicense,
            specialization,
            yearsOfExperience,
            hospitalAffiliation,
            professionalBio,
          },
          transaction,
        );
      }

      userData = user;
    });

    return userData;
  }

  public async getOrCreateByEmail({
    email,
    fullName,
    password,
  }: {
    email: string;
    fullName: string;
    password?: string;
  }) {
    const attributes = {
      fullName,
      email,
      password,
    };

    const [user] = await this.UserModel.findOrCreate({
      where: { email },
      defaults: attributes,
      include: ['admin'],
    });

    return user;
  }

  public async getByEmail(
    email: string,
    withErrorResponse = true,
  ): Promise<User> {
    const user = await this.UserModel.findOne({
      where: { email },
    });

    if (user && withErrorResponse) {
      throw new ConflictError('An account already exists with this email.');
    }

    return user;
  }

  public async generateVerificationToken(id: number) {
    const user = await this.UserModel.scope('withPassword').findOne({
      where: { id },
    });

    if (!user) throw new NotFoundError('User not found.');

    return jwt.sign({ id: user.id }, serverConfig.auth.verificationSecret, {
      expiresIn: '24h',
    });
  }

  private async validateVerificationToken(id: number, token: string) {
    const user = await this.UserModel.scope('withPassword').findOne({
      where: { id },
    });

    if (!user) throw new NotFoundError('User not found.');

    try {
      jwt.verify(token, serverConfig.auth.verificationSecret);
      return { status: true, user };
    } catch (error) {
      logger.error(`Error verifying token: ${error.message}`);
      return { status: false, user };
    }
  }

  public async verifyAccountAndSetPassword(
    id: number,
    token: string,
    data: VerifyUserPassword,
  ) {
    const { status, user } = await this.validateVerificationToken(id, token);

    const { password } = data;

    if (!status) {
      throw new ConflictError('Email link is invalid.');
    }

    await user.update({
      verificationStatus: VerificationStatusEnum.VERIFIED,
      password,
    });

    return user.reload();
  }

  public async changePassword(userId: number, data: Passwords): Promise<void> {
    const user = await this.UserModel.scope('withPassword').findByPk(userId);

    const { currentPassword, confirmPassword } = data;

    if (!authenticateService.validatePassword(user, currentPassword)) {
      throw new ConflictError('Current password is incorrect.');
    }

    if (authenticateService.validatePassword(user, confirmPassword)) {
      throw new ConflictError(
        'Current password cannot be used as new password.',
      );
    }

    await user.set('password', confirmPassword).save();
  }

  public async resetPassword(
    id: number,
    token: string,
    data: Passwords,
  ): Promise<User> {
    const { status, user } = await this.validateVerificationToken(id, token);

    if (!status) {
      throw new ConflictError('Email link is invalid.');
    }

    const { confirmPassword } = data;

    if (authenticateService.validatePassword(user, confirmPassword)) {
      throw new ConflictError(
        'Current password cannot be used as new password.',
      );
    }

    await user.set('password', confirmPassword).save();
    return user.reload();
  }
}

export default new UserService();
