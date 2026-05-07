import { BookingTypeEnum } from '../../../enums';

export interface CreateBookingDto {
  doctorId: number;
  bookingDate: Date;
  medicalConcern: string;
  startTime: string;
  endTime: string;
  type: BookingTypeEnum;
}
