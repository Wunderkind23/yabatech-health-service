import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';

import { BookingAttributeI } from '../../../interfaces/booking';
import { Patient } from '../patient';
import { Doctor } from '../doctor';
import { AppointmentStatusEnum, BookingTypeEnum } from '../../../enums';

class Booking
  extends Model<InferAttributes<Booking>, InferCreationAttributes<Booking>>
  implements BookingAttributeI
{
  declare id: CreationOptional<number>;
  declare patientId: number;
  declare doctorId: number;
  declare bookingDate: Date;
  declare medicalConcern: string;
  declare startTime: string;
  declare endTime: string;
  declare creditCost: number;
  declare doctorNote: string;
  declare status: AppointmentStatusEnum;
  declare type: BookingTypeEnum;
  declare isReviewed: boolean;

  declare roomId: string;
  declare callStartedAt: Date;
  declare callEndedAt: Date;
  declare callDuration: number;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare patient?: Patient;
  declare doctor?: Doctor;
}

export function init(connection: Sequelize) {
  Booking.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      patientId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      doctorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      bookingDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      medicalConcern: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      startTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      endTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      creditCost: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 5,
      },
      type: {
        type: DataTypes.ENUM(...Object.values(BookingTypeEnum)),
        allowNull: false,
        defaultValue: BookingTypeEnum.CHAT,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(AppointmentStatusEnum)),
        allowNull: false,
        defaultValue: AppointmentStatusEnum.SCHEDULED,
      },
      doctorNote: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      roomId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      callStartedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
      callEndedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
      callDuration: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
      },
      isReviewed: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'bookings',
    },
  );
}

export function associate() {
  const Patient = registry.getModel('Patient');
  const Doctor = registry.getModel('Doctor');

  Booking.belongsTo(Patient, {
    foreignKey: 'patientId',
    as: 'patient',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  Booking.belongsTo(Doctor, {
    foreignKey: 'doctorId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Booking',
  model: Booking,
  init,
  associate,
});

export default Booking;
