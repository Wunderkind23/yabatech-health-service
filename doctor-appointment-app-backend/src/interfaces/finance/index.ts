import { PayoutStatusEnum, TransactionTypeEnum } from '../../enums';

export interface EarningsAttributeI {
  id: number;
  doctorId: number;
  earning: number;
}

export interface CreditTransactionAttributeI {
  id: number;
  userId: number;
  amount: number;
  type: TransactionTypeEnum;
  packageId: number;
  createdAt: Date;
}

export interface PayoutAttributeI {
  id: number;
  doctorId: number;
  amount: number;
  credits: number;
  platformFee: number;
  netAmount: number;
  status: PayoutStatusEnum;
  processedAt: Date;
  processedBy: string;
}
