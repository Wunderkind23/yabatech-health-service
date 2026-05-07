import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import { PayoutAttributeI } from '../../../interfaces/doctor';
import { PayoutStatusEnum } from '../../../enums';

class PayoutValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<PayoutAttributeI>({
      doctorId: Joi.number().integer().positive().required(),
      amount: Joi.number().positive().precision(2).required(),
      accountName: Joi.string().trim().min(2).max(100).required(),
      bankName: Joi.string().trim().min(2).max(100).required(),
      accountNumber: Joi.string().trim().required(),
    });

    return schema.validate(req.body, { abortEarly: false });
  };
}

export default new PayoutValidatorUtil();
