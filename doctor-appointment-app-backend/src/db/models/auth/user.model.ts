import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { UserAttributeI } from '../../../interfaces/auth.interface';
import {
  GenderEnum,
  UserRoleEnum,
  VerificationStatusEnum,
} from '../../../enums';
import serverConfig from '../../../config/server.config';
import bcrypt from 'bcryptjs';
import { Doctor } from '../doctor';
import { Patient } from '../patient';

class User
  extends Model<InferAttributes<User>, InferCreationAttributes<User>>
  implements UserAttributeI
{
  declare id: CreationOptional<number>;
  declare firstName: string;
  declare lastName: string;
  declare password: string;
  declare gender: GenderEnum;
  declare phoneNumber: string;
  declare email: string;
  declare imageUrl?: string;
  declare role: UserRoleEnum;
  declare credits: number;
  declare verificationStatus: VerificationStatusEnum;
  declare isActive: boolean;
  declare dob: Date;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare doctor?: Doctor;
  declare patient?: Patient;
}

export function init(connection: Sequelize) {
  User.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      firstName: { type: DataTypes.STRING, allowNull: false },
      lastName: { type: DataTypes.STRING, allowNull: false },
      password: { type: DataTypes.STRING, allowNull: false },
      phoneNumber: { type: DataTypes.STRING, allowNull: false },
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      imageUrl: { type: DataTypes.STRING, allowNull: true },
      role: {
        type: DataTypes.ENUM(...Object.values(UserRoleEnum)),
        allowNull: false,
      },
      gender: {
        type: DataTypes.ENUM(...Object.values(GenderEnum)),
        allowNull: false,
      },
      credits: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      verificationStatus: {
        type: DataTypes.ENUM(...Object.values(VerificationStatusEnum)),
        allowNull: false,
        defaultValue: VerificationStatusEnum.PENDING,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      dob: { type: DataTypes.DATE, allowNull: false },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'users',
      defaultScope: {
        attributes: { exclude: ['password'] },
      },
      scopes: {
        withPassword: {
          attributes: {
            include: ['password'],
          },
        },
      },
      hooks: {
        beforeCreate: async (user) => {
          if (user.password) {
            const salt = bcrypt.genSaltSync(serverConfig.auth.saltRounds);
            user.password = bcrypt.hashSync(user.password, salt);
          }
        },
        beforeUpdate: async (user) => {
          const changes = user.changed() as string[];
          if (user.changed() && changes.includes('password')) {
            const salt = bcrypt.genSaltSync(serverConfig.auth.saltRounds);
            user.password = bcrypt.hashSync(user.password, salt);
          }
        },
      },
    },
  );
}

export function associate() {
  const Doctor = registry.getModel('Doctor');
  const Patient = registry.getModel('Patient');

  User.hasOne(Doctor, {
    foreignKey: 'userId',
    as: 'doctor',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  User.hasOne(Patient, {
    foreignKey: 'userId',
    as: 'patient',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'User',
  model: User,
  init,
  associate,
});

export default User;
