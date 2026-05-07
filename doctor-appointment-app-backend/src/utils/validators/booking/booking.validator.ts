import Joi, { object, ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import { CreateBookingDto } from '../../../interfaces/dtos/booking';
import { BookingTypeEnum } from '../../../enums';

class BookingValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<CreateBookingDto>({
      doctorId: Joi.number().integer().positive().required().messages({
        'number.base': 'Doctor ID must be a number',
        'number.integer': 'Doctor ID must be an integer',
        'number.positive': 'Doctor ID must be positive',
        'any.required': 'Doctor ID is required',
      }),

      bookingDate: Joi.date().iso().min('now').required().messages({
        'date.base': 'Booking date must be a valid date',
        'date.format': 'Booking date must be in ISO format (YYYY-MM-DD)',
        'date.min': 'Booking date must be in the future',
        'any.required': 'Booking date is required',
      }),

      medicalConcern: Joi.string().trim().max(1000).required().messages({
        'string.base': 'Medical concern must be text',
        'string.empty': 'Medical concern cannot be empty',
        'string.max': 'Medical concern cannot exceed 1000 characters',
        'any.required': 'Medical concern is required',
      }),

      startTime: Joi.string().isoDate().required().messages({
        'string.base': 'Start time must be a string',
        'string.empty': 'Start time cannot be empty',
        'string.isoDate':
          'Start time must be a valid ISO 8601 datetime string (e.g., 2025-12-30T11:00:00.000Z)',
        'any.required': 'Start time is required',
      }),

      endTime: Joi.string().isoDate().required().messages({
        'string.base': 'End time must be a string',
        'string.empty': 'End time cannot be empty',
        'string.isoDate':
          'End time must be a valid ISO 8601 datetime string (e.g., 2025-12-30T11:30:00.000Z)',
        'any.required': 'End time is required',
      }),

      type: Joi.string()
        .valid(...Object.values(BookingTypeEnum))
        .required()
        .label('Booking Type'),
    })
      .custom((value, helpers) => {
        const { startTime, endTime } = value;

        if (startTime && endTime) {
          const start = new Date(startTime);
          const end = new Date(endTime);

          // Check if dates are valid
          if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return helpers.error('custom.invalidDateTime');
          }

          // Check if end time is after start time
          if (end <= start) {
            return helpers.error('custom.endTimeAfterStart');
          }

          // Calculate duration in minutes
          const durationMs = end.getTime() - start.getTime();
          const durationMinutes = durationMs / (1000 * 60);

          if (durationMinutes !== 30) {
            return helpers.error('custom.durationMustBe30');
          }
        }

        return value;
      }, 'Time validation')
      .messages({
        'custom.invalidDateTime':
          'Start time and end time must be valid ISO datetime strings',
        'custom.endTimeAfterStart': 'End time must be after start time',
        'custom.durationMustBe30':
          'Booking duration must be exactly 30 minutes',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public update = (req: Request): ValidationResult => {
    const schema = Joi.object({
      status: Joi.string()
        .valid('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED')
        .messages({
          'string.base': 'Status must be a string',
          'any.only':
            'Status must be one of: PENDING, CONFIRMED, COMPLETED, CANCELLED, REJECTED',
        }),

      doctorNote: Joi.string().trim().max(2000).allow('').messages({
        'string.base': 'Doctor note must be text',
        'string.max': 'Doctor note cannot exceed 2000 characters',
      }),

      medicalConcern: Joi.string().trim().min(10).max(1000).messages({
        'string.base': 'Medical concern must be text',
        'string.min': 'Medical concern must be at least 10 characters',
        'string.max': 'Medical concern cannot exceed 1000 characters',
      }),
    })
      .min(1)
      .messages({
        'object.min': 'At least one field must be provided for update',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public cancel = (req: Request): ValidationResult => {
    const schema = Joi.object({
      cancellationReason: Joi.string()
        .trim()
        .min(5)
        .max(500)
        .optional()
        .messages({
          'string.base': 'Cancellation reason must be text',
          'string.min': 'Cancellation reason must be at least 5 characters',
          'string.max': 'Cancellation reason cannot exceed 500 characters',
        }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public updateNote = (req: Request): ValidationResult => {
    const schema = Joi.object({
      doctorNote: Joi.string().trim().required(),
    });

    return schema.validate(req.body, { abortEarly: false });
  };
}

export default new BookingValidatorUtil();
