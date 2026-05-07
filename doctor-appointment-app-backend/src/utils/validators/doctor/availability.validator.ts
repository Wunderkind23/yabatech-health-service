import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import { DayAvailabilityAttributeI } from '../../../interfaces/doctor';

class AvailabilityValidatorUtil extends BaseValidatorUtil {
  public update = (req: Request): ValidationResult => {
    const dayAvailabilitySchema = Joi.object<DayAvailabilityAttributeI>({
      id: Joi.number().integer().positive().required(),
      doctorId: Joi.number().integer().positive().required(),
      dayOfWeek: Joi.number().integer().min(0).max(6).required(),
      startTime: Joi.string()
        .pattern(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
        .allow(null)
        .required(),
      endTime: Joi.string()
        .pattern(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
        .allow(null)
        .required(),
      isEnabled: Joi.boolean().required(),
    });

    const schema = Joi.array()
      .length(7)
      .items(dayAvailabilitySchema)
      .required();

    return schema.validate(req.body, { abortEarly: false });
  };
}

export default new AvailabilityValidatorUtil();
