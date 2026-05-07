import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { Doctor } from '../doctor';
import { EarningsAttributeI } from '../../../interfaces/finance';

class Earnings
  extends Model<InferAttributes<Earnings>, InferCreationAttributes<Earnings>>
  implements EarningsAttributeI
{
  declare id: CreationOptional<number>;
  declare doctorId: number;
  declare earning: number;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  Earnings.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      doctorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      earning: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'earnings',
    },
  );
}

export function associate() {
  const Doctor = registry.getModel('Doctor');

  Earnings.belongsTo(Doctor, {
    foreignKey: 'doctorId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Earnings',
  model: Earnings,
  init,
  associate,
});

export default Earnings;
