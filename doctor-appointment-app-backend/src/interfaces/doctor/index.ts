import {
  AppointmentStatusEnum,
  DayOfWeekEnum,
  DoctorVerificationStatusEnum,
  PayoutStatusEnum,
  SlotStatusEnum,
  SpecialtyEnum,
} from '../../enums';

export interface DoctorAttributeI {
  id: number;
  userId: number;
  isVerified: boolean;
  medicalLicense: string;
  specialization: SpecialtyEnum;
  yearsOfExperience: number;
  hospitalAffiliation: string;
  professionalBio: string;
  termsAccepted: boolean;
  credits: number;
}

export interface AvailabilityAttributeI {
  id: number;
  doctorId: string;
  startTime: Date;
  endTime: Date;
  status: SlotStatusEnum;
}

export interface DayAvailabilityAttributeI {
  id: number;
  doctorId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isEnabled: boolean;
}

export interface AppointmentAttributeI {
  id: number;
  doctorId: number;
  patientBookingId: number;
  note: number;
  status: AppointmentStatusEnum;
}

export interface RatingAttributeI {
  id: number;
  rating: number;
  patientId: number;
  doctorId: number;
  appointmentId: number;
  comment: string;
}

export interface PayoutAttributeI {
  id: number;
  doctorId: number;
  amount: number;
  accountName: string;
  bankName: string;
  accountNumber: string;
  status: PayoutStatusEnum;
}
