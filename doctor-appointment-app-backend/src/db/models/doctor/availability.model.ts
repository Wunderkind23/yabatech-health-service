import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { AvailabilityAttributeI } from '../../../interfaces/doctor';
import { SlotStatusEnum } from '../../../enums';
import Doctor from './doctor.model';

class Availability
  extends Model<
    InferAttributes<Availability>,
    InferCreationAttributes<Availability>
  >
  implements AvailabilityAttributeI
{
  declare id: CreationOptional<number>;
  declare doctorId: string;
  declare startTime: Date;
  declare endTime: Date;
  declare status: SlotStatusEnum;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  Availability.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      doctorId: { type: DataTypes.INTEGER, allowNull: false },
      startTime: { type: DataTypes.DATE, allowNull: false },
      endTime: { type: DataTypes.DATE, allowNull: false },
      status: {
        type: DataTypes.ENUM(...Object.values(SlotStatusEnum)),
        allowNull: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'availabilities',
    },
  );
}

export function associate() {
  // const Doctor = registry.getModel('Doctor');
  // Availability.belongsTo(Doctor, {
  //   foreignKey: 'doctorId',
  //   as: 'doctor',
  //   onDelete: 'CASCADE',
  //   onUpdate: 'CASCADE',
  // });
}

registry.register({
  name: 'Availability',
  model: Availability,
  init,
  associate,
});

export default Availability;
