import { GenderEnum } from '../../enums';

export interface PatientAttributeI {
  userId: number;
  isStudent: boolean;
  isExternal: boolean;
  credits: number;
}

export interface StudentPatientAttributeI {
  id: number;
  patientId: number;
  hospitalId: string;
  matricNumber: string;
  department: string;
  faculty: string;
  level: string;
}
