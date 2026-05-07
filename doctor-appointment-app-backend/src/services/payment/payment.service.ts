import axios, { AxiosResponse } from 'axios';
import serverConfig from '../../config/server.config';
import { BadRequestError } from '../../errors';
import {
  InitializePaymentAttributeI,
  PaystackCallbackDto,
  PaystackCreatePaymentDto,
  PaystackCreatePaymentResponseDto,
  PaystackMetadata,
  PaystackVerifyTransactionResponseDto,
} from '../../interfaces/payment';
import userService from '../auth/user.service';
import { patientService } from '../patient';
import BaseService from '../base.service';
import { Payment } from '../../db/models';
import { PaymentAttributeI } from '../../interfaces/payment/transaction.interface';
import { PaymentStatusEnum } from '../../enums';
import { ServerError } from '@azure/msal-node';

class PaymentService extends BaseService<Payment> {
  constructor() {
    super(Payment, 'Payment');
  }

  async initializePaystackPayment(
    initializePaymentDto: InitializePaymentAttributeI,
  ): Promise<any> {
    let result: PaystackCreatePaymentResponseDto;
    let payment: Payment;

    await this.defaultModel.sequelize.transaction(async (transaction) => {
      const patient = await patientService.getOrError(
        {
          id: initializePaymentDto.patientId,
        },
        undefined,
        undefined,
        transaction,
      );

      const user = await userService.getOrError(
        { id: patient.userId },
        undefined,
        undefined,
        transaction,
      );

      const email = user.email;

      const metadata: PaystackMetadata = {
        user_id: user.id,
        custom_fields: [
          {
            display_name: 'Name',
            variable_name: 'fullName',
            value: JSON.stringify(`${user.firstName} ${user.lastName}`),
          },
          {
            display_name: 'Email',
            variable_name: 'email',
            value: user.email,
          },

          {
            display_name: ' Amount',
            variable_name: 'amount',
            value: JSON.stringify(initializePaymentDto.amount),
          },
        ],
      };

      const paystackCreateTransactionDto: PaystackCreatePaymentDto = {
        email: email,
        callback_url: serverConfig.PAYSTACK.CALLBACK_URL,
        amount: initializePaymentDto.amount * 100,
        metadata: metadata,
      };

      const payload = JSON.stringify(paystackCreateTransactionDto);

      try {
        const response = await axios.post<PaystackCreatePaymentResponseDto>(
          'https://api.paystack.co/transaction/initialize',
          payload,
          {
            headers: {
              Authorization: `Bearer ${serverConfig.PAYSTACK.SECRET_KEY}`,
              'Content-Type': 'application/json',
            },
          },
        );

        result = response.data;
      } catch (error: any) {
        console.log(error);
        throw new BadRequestError('An error occurred.');
      }

      if (result.status === true) {
        const data = result.data;

        console.log(data, 'This is the paystack data');

        const creationAttributeI: Partial<PaymentAttributeI> = {
          patientId: patient.id,
          email: user.email,
          reference: data.reference,
          paymentLink: data.authorization_url,
          accessCode: data.access_code,
          status: PaymentStatusEnum.PENDING,
          amount: initializePaymentDto.amount,
        };

        payment = await this.defaultModel.create(creationAttributeI, {
          transaction,
        });
      }
    });

    return payment;
  }

  async verifyTransaction(dto: PaystackCallbackDto) {
    let payment: Payment;

    await this.defaultModel.sequelize.transaction(async (transaction) => {
      payment = await this.getOrError(
        {
          reference: dto.reference,
        },
        undefined,
        undefined,
        transaction,
      );

      const patient = await patientService.getOrError({
        id: payment.patientId,
      });

      const reference = payment.reference;

      const url = `https://api.paystack.co/transaction/verify/${reference}`;

      let response: AxiosResponse<PaystackVerifyTransactionResponseDto>;

      try {
        response = await axios.get<PaystackVerifyTransactionResponseDto>(url, {
          headers: {
            Authorization: `Bearer ${serverConfig.PAYSTACK.SECRET_KEY}`,
          },
        });
      } catch (error) {
        console.log(error);
        throw new BadRequestError('An Error occurred.');
      }

      if (!response) {
        throw new BadRequestError('Something went wrong, Try again later.');
      }

      const result = response.data;

      const transactionStatus = result?.data?.status;
      const paymentConfirmed = transactionStatus === 'success';

      if (paymentConfirmed) {
        payment.status = PaymentStatusEnum.PAID;
        await payment.save();

        console.log('payment amount:', payment.amount);

        console.log('credit worth:', payment.amount / 200);

        console.log('patient credit:', patient.credits);

        const creditWorth = payment.amount / 200;

        const update = Number(patient.credits) + creditWorth;

        console.log('update:', update);

        patient.credits = update;
        await patient.save();
      } else {
        payment.status = PaymentStatusEnum.FAILED;
        payment.save();
      }
    });

    return payment;
  }
}

export default new PaymentService();
