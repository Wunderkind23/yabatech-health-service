import {
  DataTypes,
  Model,
  Sequelize,
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { registry } from '../model-registry';
import { PaymentAttributeI } from '../../../interfaces/payment/transaction.interface';
import { Patient } from '../patient';
import { PaymentStatusEnum } from '../../../enums';

class Payment
  extends Model<InferAttributes<Payment>, InferCreationAttributes<Payment>>
  implements PaymentAttributeI
{
  declare id: CreationOptional<number>;
  declare patientId: number;
  declare email: string;
  declare paymentLink: string;
  declare reference: string;
  declare accessCode: string;
  declare status: PaymentStatusEnum;
  declare amount: number;

  declare readonly createdAt?: CreationOptional<Date>;
  declare readonly updatedAt?: CreationOptional<Date>;

  declare patient?: Patient;
}

export function init(connection: Sequelize) {
  Payment.init(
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
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      paymentLink: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      accessCode: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      reference: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(PaymentStatusEnum)),
        allowNull: false,
      },
    },
    {
      timestamps: true,
      sequelize: connection,
      tableName: 'payments',
    },
  );
}

export function associate() {
  const Patient = registry.getModel('Patient');

  Payment.belongsTo(Patient, {
    foreignKey: 'patientId',
    as: 'patient',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}

registry.register({
  name: 'Payment',
  model: Payment,
  init,
  associate,
});

export default Payment;
