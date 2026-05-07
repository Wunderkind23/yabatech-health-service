import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { PayoutAttributeI } from '../../../interfaces/doctor';
import { PayoutStatusEnum, SlotStatusEnum } from '../../../enums';
import Doctor from './doctor.model';

class Payout
  extends Model<InferAttributes<Payout>, InferCreationAttributes<Payout>>
  implements PayoutAttributeI
{
  declare id: CreationOptional<number>;
  declare doctorId: number;
  declare accountName: string;
  declare accountNumber: string;
  declare bankName: string;
  declare amount: number;

  declare status: PayoutStatusEnum;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  Payout.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      doctorId: { type: DataTypes.INTEGER, allowNull: false },
      amount: { type: DataTypes.INTEGER, allowNull: false },
      accountName: { type: DataTypes.STRING, allowNull: false },
      accountNumber: { type: DataTypes.STRING, allowNull: false },
      bankName: { type: DataTypes.STRING, allowNull: false },
      status: {
        type: DataTypes.ENUM(...Object.values(PayoutStatusEnum)),
        allowNull: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'payouts',
    },
  );
}

export function associate() {
  const Doctor = registry.getModel('Doctor');

  Payout.belongsTo(Doctor, {
    foreignKey: 'doctorId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Payout',
  model: Payout,
  init,
  associate,
});

export default Payout;
