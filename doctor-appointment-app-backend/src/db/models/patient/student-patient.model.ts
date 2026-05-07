import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { StudentPatientAttributeI } from '../../../interfaces/patient';
import Patient from './patient.model';
import { registry } from '../model-registry';

class StudentPatient
  extends Model<
    InferAttributes<StudentPatient>,
    InferCreationAttributes<StudentPatient>
  >
  implements StudentPatientAttributeI
{
  declare id: CreationOptional<number>;
  declare patientId: number;
  declare hospitalId: string;
  declare matricNumber: string;
  declare department: string;
  declare faculty: string;
  declare level: string;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare patient?: Patient;
}

export function init(connection: Sequelize) {
  StudentPatient.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      patientId: { type: DataTypes.INTEGER, allowNull: false },
      matricNumber: { type: DataTypes.STRING, allowNull: false, unique: true },
      department: { type: DataTypes.STRING, allowNull: true },
      faculty: { type: DataTypes.STRING, allowNull: true },
      level: { type: DataTypes.STRING, allowNull: true },
      hospitalId: { type: DataTypes.STRING, allowNull: true },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'student_patients',
    },
  );
}

export function associate() {
  const Patient = registry.getModel('Patient');

  StudentPatient.belongsTo(Patient, {
    foreignKey: 'patientId',
    as: 'patient',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'StudentPatient',
  model: StudentPatient,
  init,
  associate,
});

export default StudentPatient;
