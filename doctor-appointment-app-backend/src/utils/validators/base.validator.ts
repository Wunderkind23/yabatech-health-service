import Joi, { ValidationOptions } from 'joi';

class BaseValidatorUtil {
  protected validate = (schema: Joi.AnySchema, payload: unknown) => {
    return schema.validate(payload, this.validationOption);
  };

  protected nullableStringFields = ['', null];

  // Custom date format validation
  protected dateFormatValidator = Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .message('Date format must be YYYY-MM-DD');

  private validationOption: ValidationOptions = {
    errors: { wrap: { label: '' } },
    abortEarly: false,
  };
}

export default BaseValidatorUtil;
