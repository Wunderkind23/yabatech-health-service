import { AppointmentStatusEnum } from '../../enums';

export interface BookingAttributeI {
  id: number;
  patientId: number;
  doctorId: number;
  bookingDate: Date;
  medicalConcern: string;
  startTime: string;
  endTime: string;
  creditCost: number;
  doctorNote: string;
  status: AppointmentStatusEnum;
  roomId: string;
  callStartedAt: Date;
  callEndedAt: Date;
  callDuration: number;
  isReviewed: boolean;
}

export interface TimeSlotAttributeI {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface DaySlots {
  date: string;
  displayDate: string;
  dayOfWeek: number;
  slots: TimeSlotAttributeI[];
}

export interface DoctorWithSlots {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  specialization: string;
  availability: DaySlots[];
}
