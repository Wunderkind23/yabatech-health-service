import { createTransport, Transporter } from 'nodemailer';
import SMTPPool from 'nodemailer/lib/smtp-pool';
import fs from 'fs';
import Handlebars from 'handlebars';
import Mail from 'nodemailer/lib/mailer';
import {
  MailOptionsAttributeI,
  ServerAlertOptionsAttributeI,
} from '../../interfaces/notification/mail.interface';
import { BadRequestError } from '../../errors';
import logger from '../../logger';
import dotenv from 'dotenv';

dotenv.config();

import serverConfig from '../../config/server.config';

class MailService {
  private transporter = createTransport({
    host: serverConfig.email.host,
    port: serverConfig.email.port,
    requireTLS: true,
    secure: true,
    auth: {
      user: serverConfig.email.user,
      pass: serverConfig.email.pass,
    },
    tls: {
      ciphers: 'SSLv3',
      rejectUnauthorized: false,
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
  } as SMTPPool.Options);

  public async bulkMail(bulkOptions: MailOptionsAttributeI[]) {
    bulkOptions.map(async (mail) => {
      await this.sendMail(mail);
    });
  }

  public async sendMail(options: MailOptionsAttributeI) {
    const {
      to,
      from,
      subject,
      body,
      templateName,
      replacements,
      attachments,
      bcc,
      cc,
    } = options;

    let mailData: Mail.Options = {
      from: `${from ? from : serverConfig.email.sender} <${
        serverConfig.email.user
      }>`,
      to: to,
      subject: subject,
    };

    // Debug logs for tracking email properties
    logger.debug(`Mail Email Sender: ${serverConfig.email.sender}`);
    logger.debug(`Mail From: ${mailData.from}`);
    logger.debug(`Mail To: ${mailData.to}`);
    logger.debug(`Mail Template: ${templateName}`);
    if (cc) logger.debug(`Mail CC: ${cc}`);
    if (bcc) logger.debug(`Mail BCC: ${bcc}`);
    logger.debug(`Mail Subject: ${mailData.subject}`);

    logger.debug('This got hit!');

    if (templateName) {
      const filePath = `./src/resources/templates/${templateName}.html`;
      const source = fs.readFileSync(filePath, 'utf-8').toString();
      const template = Handlebars.compile(source);
      const html = template(replacements);

      logger.debug('This got hit x1!');
      mailData.html = html;
    } else if (body) {
      logger.debug('This got hit x2!');
      mailData.html = body;
    } else {
      logger.debug('This got hit x3!');
      throw new BadRequestError('Body or template is required.');
    }

    // Add optional parameters
    if (cc) mailData.cc = cc;
    if (bcc) mailData.bcc = bcc;
    if (attachments) mailData.attachments = attachments;

    logger.debug(`${mailData}`);

    try {
      return await this.sendMailWithRetry(mailData);
    } catch (error) {
      throw error;
    }
  }

  public async sendAlert(options: ServerAlertOptionsAttributeI) {
    const { service, error, req, dateTime } = options;

    const mailOptions: MailOptionsAttributeI = {
      to: serverConfig.email.alert,
      subject: 'Critical: Uncaught Error Alert',
      templateName: 'uncaughtErrorAlert',
      replacements: {
        service,
        errorMessage: error.message || 'No error message available',
        errorStack: error.stack || 'No stack trace available',
        timestamp: dateTime,
        requestUrl: req.originalUrl,
        requestMethod: req.method,
        requestHeaders: JSON.stringify(req.headers, null, 2),
        requestBody: JSON.stringify(req.body, null, 2) || 'No body',
        queryParams: JSON.stringify(req.params, null, 2) || 'No query params',
        userAgent: req.headers['user-agent'],
        userIp: req.ip,
      },
    };

    await this.sendMail(mailOptions);
  }

  private async sendMailWithRetry(
    mailData: Mail.Options,
    retries: number = 2,
  ): Promise<SMTPPool.SentMessageInfo> {
    console.log('This got hit x4!');
    return new Promise((resolve, reject) => {
      this.transporter.sendMail(
        mailData,
        (error: Error | null, info: SMTPPool.SentMessageInfo) => {
          if (error) {
            if (
              retries > 0 &&
              error.message.includes('Concurrent connections limit exceeded')
            ) {
              setTimeout(() => {
                this.sendMailWithRetry(mailData, retries - 1)
                  .then(resolve)
                  .catch(reject);
              }, 2000); // Wait 2 seconds before retrying
            } else {
              logger.error(`Error in sending mail: ${error}`);
              reject(error);
            }
          } else {
            logger.debug(`Email ${info.messageId} sent: ${info.response}`);
            resolve(info);
          }
        },
      );
    });
  }
}

export default new MailService();
