import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { DoctorAttributeI } from '../../../interfaces/doctor';
import { SpecialtyEnum } from '../../../enums';
import User from '../auth/user.model';

class Doctor
  extends Model<InferAttributes<Doctor>, InferCreationAttributes<Doctor>>
  implements DoctorAttributeI
{
  declare id: CreationOptional<number>;
  declare userId: number;
  declare medicalLicense: string;
  declare specialization: SpecialtyEnum;
  declare yearsOfExperience: number;
  declare hospitalAffiliation: string;
  declare professionalBio: string;
  declare termsAccepted: boolean;
  declare isVerified: boolean;
  declare isSuspended: boolean;
  declare credits: number;

  declare readonly rating?: number;
  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare user?: User;
  declare ratings?: Doctor;
}

export function init(connection: Sequelize) {
  Doctor.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      isVerified: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      isSuspended: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      medicalLicense: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      specialization: {
        type: DataTypes.ENUM(...Object.values(SpecialtyEnum)),
        allowNull: false,
      },
      yearsOfExperience: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      hospitalAffiliation: { type: DataTypes.STRING, allowNull: false },
      professionalBio: { type: DataTypes.TEXT, allowNull: false },
      termsAccepted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      credits: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'doctors',
    },
  );
}

export function associate() {
  const User = registry.getModel('User');
  const DayAvailability = registry.getModel('DayAvailability');
  const Rating = registry.getModel('Rating');

  Doctor.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  Doctor.hasMany(Rating, {
    foreignKey: 'doctorId',
    as: 'ratings',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  Doctor.hasMany(DayAvailability, {
    foreignKey: 'doctorId',
    as: 'dayAvailabilities',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Doctor',
  model: Doctor,
  init,
  associate,
});

export default Doctor;
