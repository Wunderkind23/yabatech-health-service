import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { RatingAttributeI } from '../../../interfaces/doctor';
import { Patient } from '../patient';
import Doctor from './doctor.model';

class Rating
  extends Model<InferAttributes<Rating>, InferCreationAttributes<Rating>>
  implements RatingAttributeI
{
  declare id: CreationOptional<number>;
  declare rating: number;
  declare patientId: number;
  declare doctorId: number;
  declare appointmentId: number;
  declare comment: string;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare patient?: Patient;
  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  Rating.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      patientId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      doctorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      appointmentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      comment: {
        type: DataTypes.TEXT('medium'),
        allowNull: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'ratings',
    },
  );
}

export function associate() {
  const Patient = registry.getModel('Patient');
  const Doctor = registry.getModel('Doctor');

  Rating.belongsTo(Patient, {
    foreignKey: 'patientId',
    as: 'patient',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  Rating.belongsTo(Doctor, {
    foreignKey: 'doctorId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Rating',
  model: Rating,
  init,
  associate,
});

export default Rating;
