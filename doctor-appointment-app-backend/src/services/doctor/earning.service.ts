import { Transaction } from 'sequelize';
import { DayAvailability } from '../../db/models';
import doctorService from './doctor.service';
import BaseService from '../base.service';
import { BadRequestError } from '../../errors';
import helperUtil from '../../utils/helper.util';
import Earnings from '../../db/models/finance/earning.model';

class EarningService extends BaseService<Earnings> {
  constructor() {
    super(Earnings, 'Earnings');
  }
}

export default new EarningService();
