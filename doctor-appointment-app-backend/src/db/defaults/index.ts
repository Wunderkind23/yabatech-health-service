import userService from '../../services/auth/user.service';
import User from '../models/auth/user.model';
import { GenderEnum, UserRoleEnum, VerificationStatusEnum } from '../../enums';
import serverConfig from '../../config/server.config';

class DefaultData {
  constructor(private readonly models = {}) {}

  public async runDataMigration() {
    await this.migrateDefaultAdmins();
  }

  private async migrateDefaultAdmins() {
    const isExisting = await userService.get({
      email: 'admin@ycthealth.online',
    });

    if (!isExisting) {
      const creationAttributeI: Partial<User> = {
        firstName: 'Yabatech',
        lastName: 'College',
        gender: GenderEnum.MALE,
        email: serverConfig.ADMIN.EMAIL as string,
        password: serverConfig.ADMIN.PASSWORD as string,
        role: UserRoleEnum.ADMIN,
        phoneNumber: '0812345678',
        isActive: true,
        dob: new Date(),
        verificationStatus: VerificationStatusEnum.VERIFIED,
      };

      await User.create(creationAttributeI as User);
    }
  }
}

export default new DefaultData();
