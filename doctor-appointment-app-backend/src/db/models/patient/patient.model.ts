import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { PatientAttributeI } from '../../../interfaces/patient';
import User from '../auth/user.model';

class Patient
  extends Model<InferAttributes<Patient>, InferCreationAttributes<Patient>>
  implements PatientAttributeI
{
  declare id: CreationOptional<number>;
  declare userId: number;
  declare isStudent: boolean;
  declare isExternal: boolean;
  declare credits: number;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare user?: User;
}

export function init(connection: Sequelize) {
  Patient.init(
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
      isStudent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      isExternal: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
      tableName: 'patients',
    },
  );
}

export function associate() {
  const User = registry.getModel('User');

  Patient.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Patient',
  model: Patient,
  init,
  associate,
});

export default Patient;
