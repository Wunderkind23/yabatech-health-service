import { Rating } from '../../db/models';
import doctorService from './doctor.service';
import BaseService from '../base.service';
import { BadRequestError } from '../../errors';
import { bookingService } from '../booking';

interface CreateRatingPayload {
  rating: number;
  comment: string;
  patientId: number;
  doctorId: number;
  id: number;
}

class RatingService extends BaseService<Rating> {
  constructor() {
    super(Rating, 'Ratings');
  }

  public async addRating(payload: CreateRatingPayload): Promise<Rating> {
    const { rating, comment, patientId, doctorId, id } = payload;

    if (rating < 1 || rating > 5) {
      throw new BadRequestError('Rating must be between 1 and 5');
    }

    return this.defaultModel.sequelize.transaction(async (transaction) => {
      await doctorService.getOrError({
        id: doctorId,
      });

      const appointment = await bookingService.getOrError(
        {
          id,
        },
        undefined,
        undefined,
        transaction,
      );

      appointment.isReviewed = true;
      appointment.save({ transaction });

      const existingRating = await this.defaultModel.findOne({
        where: { patientId, doctorId, appointmentId: appointment.id },
      });

      if (existingRating) {
        throw new BadRequestError('You have already rated this doctor');
      }

      const newRating = await this.defaultModel.create(
        {
          rating,
          comment,
          patientId,
          doctorId,
        },
        { transaction },
      );

      return newRating;
    });
  }
}

export default new RatingService();
