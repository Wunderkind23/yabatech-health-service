// Enums
export enum UserRoleEnum {
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  ADMIN = 'ADMIN',
}

export enum VerificationStatusEnum {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum DoctorVerificationStatusEnum {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum PaymentStatusEnum {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

export enum PayoutStatusEnum {
  PAID = 'PAID',
  PENDING = 'PENDING',
  REJECTED = 'REJECTED',
}

export enum SlotStatusEnum {
  AVAILABLE = 'AVAILABLE',
  BOOKED = 'BOOKED',
  BLOCKED = 'BLOCKED',
}

export enum AppointmentStatusEnum {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  IN_PROGRESS = 'IN_PROGRESS',
}

export enum BookingTypeEnum {
  CHAT = 'CHAT',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
}

export enum TransactionTypeEnum {
  CREDIT_PURCHASE = 'CREDIT_PURCHASE',
  APPOINTMENT_DEDUCTION = 'APPOINTMENT_DEDUCTION',
  ADMIN_ADJUSTMENT = 'ADMIN_ADJUSTMENT',
}

export enum GenderEnum {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export enum SpecialtyEnum {
  GENERAL_PRACTICE = 'General-Practice',
  CARDIOLOGY = 'Cardiology',
  DERMATOLOGY = 'Dermatology',
  ORTHOPEDICS = 'Orthopedics',
  PEDIATRICS = 'Pediatrics',
  PSYCHIATRY = 'Psychiatry',
  NEUROLOGY = 'Neurology',
  OPHTHALMOLOGY = 'Ophthalmology',
  ENT = 'ENT',
  UROLOGY = 'Urology',
  GYNECOLOGY = 'Gynecology',
  GASTROENTEROLOGY = 'Gastroenterology',
  PULMONOLOGY = 'Pulmonology',
  RHEUMATOLOGY = 'Rheumatology',
  ENDOCRINOLOGY = 'Endocrinology',
}

export enum DayOfWeekEnum {
  MONDAY = 'Monday',
  TUESDAY = 'Tuesday',
  WEDNESDAY = 'Wednesday',
  THURSDAY = 'Thursday',
  FRIDAY = 'Friday',
  SATURDAY = 'Saturday',
  SUNDAY = 'Sunday',
}
