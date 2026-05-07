import { Transaction } from 'sequelize';
import { DayAvailability } from '../../db/models';
import doctorService from './doctor.service';
import BaseService from '../base.service';
import { BadRequestError } from '../../errors';
import helperUtil from '../../utils/helper.util';

class DayAvailabilityService extends BaseService<DayAvailability> {
  constructor() {
    super(DayAvailability, 'DayAvailability');
  }
  private dayAvailabilityModel = DayAvailability;

  /**
   * Create default availability for all 7 days after doctor creation
   */
  public async bulkCreateForDoctor(
    doctorId: number,
    transaction?: Transaction,
  ): Promise<DayAvailability[]> {
    const doc = await doctorService.get(
      { id: doctorId },
      undefined,
      undefined,
      undefined,
      undefined,
      transaction,
    );

    if (!doc) {
      throw new BadRequestError(
        'Doctor not found for creating day availability',
      );
    }

    const payload: Partial<DayAvailability>[] = Array.from({ length: 7 }).map(
      (_, index) => ({
        dayOfWeek: index,
        startTime: null,
        endTime: null,
        isEnabled: false,
      }),
    );

    return this.dayAvailabilityModel.bulkCreate(
      payload.map((d) => ({
        ...d,
        doctorId,
      })),
      { transaction },
    );
  }

  /**
   * Update availability — frontend must always send all 7 days
   * This performs a full replace (delete + recreate) atomically
   */
  public async updateWeeklyAvailability(
    doctorId: number,
    days: DayAvailability[],
    transaction?: Transaction,
  ): Promise<DayAvailability[]> {
    if (days.length !== 7) {
      throw new Error('All 7 days of availability must be provided');
    }
    await doctorService.getOrError({ id: doctorId });

    const daySet = new Set(days.map((d) => d.dayOfWeek));
    if (daySet.size !== 7 || [...daySet].some((d) => d < 0 || d > 6)) {
      throw new BadRequestError('Invalid or duplicate dayOfWeek values');
    }

    for (const day of days) {
      if (day.isEnabled) {
        if (!day.startTime || !day.endTime) {
          throw new BadRequestError(
            `startTime and endTime required for enabled day ${helperUtil.dayOfWeekToName(day.dayOfWeek)}`,
          );
        }
        if (day.startTime >= day.endTime) {
          throw new BadRequestError(
            `startTime must be before endTime for ${helperUtil.dayOfWeekToName(day.dayOfWeek)}`,
          );
        }
      }
    }

    await this.dayAvailabilityModel.destroy({
      where: { doctorId },
      transaction,
    });

    return this.dayAvailabilityModel.bulkCreate(
      days.map((d) => ({
        ...d,
        doctorId,
      })),
      { transaction },
    );
  }
}

export default new DayAvailabilityService();
