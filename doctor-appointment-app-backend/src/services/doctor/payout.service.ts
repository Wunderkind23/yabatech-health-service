import { Transaction } from 'sequelize';
import { DayAvailability, Payout } from '../../db/models';
import doctorService from './doctor.service';
import BaseService from '../base.service';
import { BadRequestError } from '../../errors';
import { PayoutAttributeI } from '../../interfaces/doctor';
import { PayoutStatusEnum } from '../../enums';

class PayoutService extends BaseService<Payout> {
  constructor() {
    super(Payout, 'Payout');
  }

  public async create(data: PayoutAttributeI): Promise<Payout> {
    const { doctorId, amount } = data;

    return this.defaultModel.sequelize?.transaction(
      async (transaction: Transaction) => {
        const doctor = await doctorService.getOrError(
          { id: doctorId },
          undefined,
          undefined,
          transaction,
        );

        const pendingPayout = await this.get(
          {
            doctorId,
            status: PayoutStatusEnum.PENDING,
          },
          undefined,
          undefined,
          undefined,
          undefined,
          transaction,
        );

        if (pendingPayout) {
          throw new BadRequestError(
            'You cannot request for a payout, you still have pending pay request.',
          );
        }

        if (doctor.credits < amount) {
          throw new BadRequestError(
            "You don't have enough credit to request payout.",
          );
        }

        doctor.credits -= amount;

        await doctor.save({ transaction });

        const payout = await this.defaultModel.create(
          {
            ...data,
            status: PayoutStatusEnum.PENDING,
          },
          { transaction },
        );

        return payout;
      },
    );
  }

  public async paid(
    id: number,
    data: Partial<PayoutAttributeI>,
  ): Promise<Payout> {
    const { doctorId } = data;

    await doctorService.getOrError({ id: doctorId });

    const payout = await this.getOrError({ id, doctorId });

    if (payout.status === PayoutStatusEnum.PAID) {
      throw new BadRequestError('Payout Request already paid out.');
    }

    if (payout.status === PayoutStatusEnum.REJECTED) {
      throw new BadRequestError('Payout Request was rejected.');
    }

    payout.status = PayoutStatusEnum.PAID;
    payout.save();

    return payout;
  }

  public async rejected(
    id: number,
    data: Partial<PayoutAttributeI>,
  ): Promise<Payout> {
    const { doctorId } = data;

    await doctorService.getOrError({ id: doctorId });

    const payout = await this.getOrError({ id, doctorId });

    if (payout.status === PayoutStatusEnum.PAID) {
      throw new BadRequestError('Payout Request already paid out.');
    }

    if (payout.status === PayoutStatusEnum.REJECTED) {
      throw new BadRequestError('Payout Request has been rejected already.');
    }

    payout.status = PayoutStatusEnum.REJECTED;
    payout.save();

    return payout;
  }
}

export default new PayoutService();
