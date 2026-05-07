import { AppointmentStatusEnum } from '../../enums';

export interface AppointmentAttributeI {
  id: string;
  patientId: string;
  doctorId: string;
  startTime: Date;
  endTime: Date;
  status: AppointmentStatusEnum;
  notes?: string;
  patientDescription: string;
  videoSessionId: string;
  videoSessionToken: string;
}
