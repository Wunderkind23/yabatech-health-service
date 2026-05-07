import { Transaction } from 'sequelize';
import Patient from '../../db/models/patient/patient.model';
import BaseService from '../base.service';
import { BadRequestError, NotFoundError } from '../../errors';
import userService from '../auth/user.service';
import studentPatient from '../../routes/v1/student-patient';
import { studentPatientService } from '../student-patient';

class PatientService extends BaseService<Patient> {
  constructor() {
    super(Patient, 'patient');
  }

  private PatientModel = Patient;
  public async create(
    data: Partial<Patient>,
    transaction?: Transaction,
  ): Promise<Patient> {
    const { userId, credits } = data;

    const attributes = {
      userId,
    };

    const [patient] = await this.PatientModel.findOrCreate({
      where: { userId, credits, isStudent: true },
      defaults: attributes,
      transaction,
    });

    return patient;
  }

  public async revokeStudent(id: number): Promise<Patient> {
    const patient = await this.getOrError({ id });

    if (!patient.isStudent) {
      throw new BadRequestError(
        'This patient student privileges has already been revoked',
      );
    }

    await studentPatientService.delete({
      patientId: patient.id,
    });

    patient.isStudent = false;
    patient.save();

    return patient;
  }

  public async suspend(data: {
    patientId: number;
    type: 'suspend' | 'reinstate';
  }): Promise<Patient> {
    const { patientId, type } = data;

    const patient = await this.getOrError({ id: patientId });

    const user = await userService.getOrError({ id: patient.userId });

    if (type === 'suspend') {
      if (!user.isActive) {
        throw new BadRequestError('This patient is already suspended');
      }

      user.isActive = false;
    }

    if (type === 'reinstate') {
      if (user.isActive) {
        throw new BadRequestError('This patient is already active');
      }

      user.isActive = true;
    }

    await user.save();

    return patient;
  }

  public async giveMonthlyStudentCredits(): Promise<void> {
    const studentPatients = await this.PatientModel.findAll({
      where: { isStudent: true },
    });

    await Promise.all(
      studentPatients.map((patient) => {
        patient.credits += 1000;
        return patient.save();
      }),
    );

    console.log(
      `[Cron] Gave 1000 credits to ${studentPatients.length} student patients`,
    );
  }
}

export default new PatientService();
