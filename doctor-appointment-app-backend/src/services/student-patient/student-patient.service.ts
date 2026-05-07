import BaseService from '../base.service';
import { StudentPatient } from '../../db/models';
import { patientService } from '../patient';

class StudentPatientService extends BaseService<StudentPatient> {
  constructor() {
    super(StudentPatient, 'Student Patient');
  }

  public async create(data: Partial<StudentPatient>): Promise<StudentPatient> {
    const { patientId } = data;

    let student: StudentPatient;

    await this.defaultModel.sequelize.transaction(async (transaction) => {
      const patient = await patientService.getOrError(
        { id: patientId },
        undefined,
        undefined,
        transaction,
      );

      student = await this.defaultModel.create(data, { transaction });

      patient.isStudent = true;
      patient.isExternal = false;

      patient.save();
    });

    return student;
  }
}

export default new StudentPatientService();
