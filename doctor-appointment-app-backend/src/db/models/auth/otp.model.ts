import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import User from './user.model';
import { OtpAttributeI } from '../../../interfaces/auth.interface';

class Otp
  extends Model<InferAttributes<Otp>, InferCreationAttributes<Otp>>
  implements OtpAttributeI
{
  declare otp: string;
  declare isUsed: boolean;
  declare email: string;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare user?: User;
}

export function init(connection: Sequelize) {
  Otp.init(
    {
      otp: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      isUsed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'otps',
    },
  );
}

export function associate() {}

registry.register({
  name: 'Otp',
  model: Otp,
  init,
  associate,
});

export default Otp;
