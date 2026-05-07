import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { DayAvailabilityAttributeI } from '../../../interfaces/doctor';
import Doctor from './doctor.model';

class DayAvailability
  extends Model<
    InferAttributes<DayAvailability>,
    InferCreationAttributes<DayAvailability>
  >
  implements DayAvailabilityAttributeI
{
  declare id: CreationOptional<number>;
  declare doctorId: number;
  declare dayOfWeek: number;
  declare startTime: string;
  declare endTime: string;
  declare isEnabled: boolean;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  DayAvailability.init(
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
      dayOfWeek: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        validate: {
          min: 0,
          max: 6,
        },
      },
      startTime: { type: DataTypes.TIME, allowNull: true },

      endTime: { type: DataTypes.TIME, allowNull: true },

      isEnabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'dayAvailabilities',
    },
  );
}

export function associate() {
  const Doctor = registry.getModel('Doctor');

  DayAvailability.belongsTo(Doctor, {
    foreignKey: 'doctorId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'DayAvailability',
  model: DayAvailability,
  init,
  associate,
});

export default DayAvailability;
