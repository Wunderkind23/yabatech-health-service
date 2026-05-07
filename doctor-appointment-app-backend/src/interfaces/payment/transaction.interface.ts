import { PaymentStatusEnum } from '../../enums';

export interface PaymentAttributeI {
  id: number;
  patientId: number;
  email: string;
  reference: string;
  paymentLink: string;
  accessCode: string;
  status: PaymentStatusEnum;
  amount: number;
}
