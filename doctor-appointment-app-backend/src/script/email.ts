import dotenv from 'dotenv';
dotenv.config();

import { MailOptionsAttributeI } from '../interfaces/notification/mail.interface';
import { mailService } from '../services';

const testing = async () => {
  const readline = require('readline');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(prompt, (answer: string) => {
        resolve(answer.trim());
      });
    });
  };

  try {
    console.log('\n📧 Mail Service Testing Tool\n');
    console.log('================================\n');

    // const to = await question('Recipient email (to): ');
    // if (!to) throw new Error('Recipient email is required!');

    // const subject = await question('Subject: ');
    // if (!subject) throw new Error('Subject is required!');

    // const from = await question('From (optional): ');
    // const cc = await question('CC (optional, comma-separated): ');
    // const bcc = await question('BCC (optional, comma-separated): ');

    // const useTemplate = await question('Use template? (y/n): ');

    let mailOptions: MailOptionsAttributeI = {
      to: 'Odiorseth@gmail.com',
      subject: 'Testing',
      from: 'seth',
      templateName: 'verifyAccount',
    };

    // if (from) mailOptions.from = from;
    // if (cc)
    //   mailOptions.cc = cc.includes(',')
    //     ? cc.split(',').map((e) => e.trim())
    //     : cc;
    // if (bcc)
    //   mailOptions.bcc = bcc.includes(',')
    //     ? bcc.split(',').map((e) => e.trim())
    //     : bcc;

    // if (useTemplate.toLowerCase() === 'y') {
    //   const templateName = await question('Template name (without .html): ');
    //   if (!templateName) throw new Error('Template name is required!');

    //   mailOptions.templateName = templateName;

    //   const hasReplacements = await question(
    //     'Add template replacements? (y/n): ',
    //   );
    //   if (hasReplacements.toLowerCase() === 'y') {
    //     console.log(
    //       '\nEnter replacements as key=value (type "done" when finished):',
    //     );
    //     const replacements: Record<string, any> = {};

    //     while (true) {
    //       const pair = await question('Replacement (key=value) or "done": ');
    //       if (pair.toLowerCase() === 'done') break;

    //       const [key, ...valueParts] = pair.split('=');
    //       const value = valueParts.join('=');

    //       if (key && value) {
    //         replacements[key.trim()] = value.trim();
    //       }
    //     }

    //     if (Object.keys(replacements).length > 0) {
    //       mailOptions.replacements = replacements;
    //     }
    //   }
    // } else {
    //   console.log('\nEnter email body (type "END" on new line when done):');
    //   let body = '';

    //   while (true) {
    //     const line = await question('');
    //     if (line === 'END') break;
    //     body += line + '\n';
    //   }

    //   if (!body.trim()) throw new Error('Email body is required!');
    //   mailOptions.body = body.trim();
    // }

    console.log('\n================================');
    console.log('📋 Email Summary:');
    console.log('================================');
    console.log(`To: ${mailOptions.to}`);
    if (mailOptions.from) console.log(`From: ${mailOptions.from}`);
    if (mailOptions.cc) console.log(`CC: ${mailOptions.cc}`);
    if (mailOptions.bcc) console.log(`BCC: ${mailOptions.bcc}`);
    console.log(`Subject: ${mailOptions.subject}`);
    if (mailOptions.templateName) {
      console.log(`Template: ${mailOptions.templateName}.html`);
      if (mailOptions.replacements) {
        console.log(
          'Replacements:',
          JSON.stringify(mailOptions.replacements, null, 2),
        );
      }
    }
    console.log('================================\n');

    const confirm = await question('Send this email? (y/n): ');

    if (confirm.toLowerCase() === 'y') {
      console.log('\n📤 Sending email...\n');
      await mailService.sendMail(mailOptions);
      console.log('✅ Email sent successfully!\n');
    } else {
      console.log('❌ Email sending cancelled.\n');
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
  } finally {
    rl.close();
  }
};

// Run the testing function
testing();
