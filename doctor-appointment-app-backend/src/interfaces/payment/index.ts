export class InitializePaymentAttributeI {
  patientId: string;
  amount: number;
}

export interface PaystackCreatePaymentDto {
  amount: number;
  email: string;
  callback_url?: string;
  metadata: PaystackMetadata;
}

export interface PaystackMetadata {
  user_id?: number;
  callback_url?: string;
  custom_fields: PaystackMetadataCustomField[];
}

export interface PaystackMetadataCustomField {
  display_name: string;
  variable_name: string;
  value: string;
}

export interface PaystackCreatePaymentResponseDto {
  status: boolean;
  message: string;
  data: { authorization_url: string; access_code: string; reference: string };
}

export class PaystackCallbackDto {
  reference: string;
}

export type PaystackVerifyPaymentResponseDto = {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
  };
};

export type PaystackVerifyTransactionResponseDto = {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
  };
};
