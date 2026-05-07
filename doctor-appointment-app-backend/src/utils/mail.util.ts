import serverConfig from '../config/server.config';
import User from '../db/models/auth/user.model';
import { MailOptionsAttributeI } from '../interfaces/notification/mail.interface';
import { mailService } from '../services';
import userService from '../services/auth/user.service';

class MailUtil {
  public async sendOTPMail(OTP: string, email: string): Promise<void> {
    const options: MailOptionsAttributeI = {
      to: email,
      subject: 'Verify Your Account',
      templateName: 'sendOtp',
      replacements: {
        OTP,
      },
    };

    await mailService.sendMail(options);
  }

  public async sendForgotPasswordMail(
    user: User,
    operatingSystem: string,
    browserName: string,
  ): Promise<void> {
    const { id, email, firstName, lastName } = user;
    const token = await userService.generateVerificationToken(id);
    const options: MailOptionsAttributeI = {
      to: email,
      subject: 'Reset my Password',
      templateName: 'forgotPassword',
      replacements: {
        email,
        fullName: `${firstName} ${lastName}`,
        operatingSystem,
        browserName,
        link: `${serverConfig.server.frontendUrl}/reset-password?uid=${id}&token=${token}&email=${email}`,
      },
    };
    await mailService.sendMail(options);
  }
}

export default new MailUtil();
