import {
  parseISO,
  isBefore,
  isAfter,
  isWithinInterval,
  getDay,
  format,
  isSameDay,
  addMinutes,
  differenceInMinutes,
  setHours,
  setMinutes,
  addDays,
  startOfDay,
} from 'date-fns';
import { Op } from 'sequelize';
import { BadRequestError } from '../../../errors';
import {
  Booking,
  DayAvailability,
  Patient,
  StudentPatient,
} from '../../../db/models';

interface BookedAppointment {
  startTime: Date;
  endTime: Date;
}

export interface TimeSlot {
  startTime: string; // ISO string
  endTime: string; // ISO string
  isAvailable: boolean;
}

export interface DaySlots {
  date: string; // YYYY-MM-DD
  displayDate: string;
  dayOfWeek: number;
  slots: TimeSlot[];
}

class BookingValidator {
  // public generateSlotsForNextDays(
  //   availability: DayAvailability[],
  //   bookedAppointments: BookedAppointment[] = [],
  //   numberOfDays: number = 4,
  //   slotDurationMinutes: number = 30,
  // ): DaySlots[] {
  //   const result: DaySlots[] = [];
  //   const today = new Date();

  //   for (let i = 0; i < numberOfDays; i++) {
  //     const targetDate = addDays(today, i);
  //     const dayOfWeek = getDay(targetDate);

  //     const adjustedDayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  //     const dayAvailability = availability.find(
  //       (avail) => avail.dayOfWeek === adjustedDayOfWeek && avail.isEnabled,
  //     );

  //     const daySlots: DaySlots = {
  //       date: format(targetDate, 'yyyy-MM-dd'),
  //       displayDate: format(targetDate, 'EEEE, MMMM d, yyyy'),
  //       dayOfWeek: adjustedDayOfWeek,
  //       slots: [],
  //     };

  //     if (
  //       dayAvailability &&
  //       dayAvailability.startTime &&
  //       dayAvailability.endTime
  //     ) {
  //       daySlots.slots = this.generateSlotsForDay(
  //         targetDate,
  //         dayAvailability.startTime,
  //         dayAvailability.endTime,
  //         bookedAppointments,
  //         slotDurationMinutes,
  //       );
  //     }

  //     result.push(daySlots);
  //   }

  //   return result;
  // }

  public generateSlotsForNextDays(
    availability: DayAvailability[],
    bookedAppointments: BookedAppointment[] = [],
    numberOfDays: number = 4,
    slotDurationMinutes: number = 30,
  ): DaySlots[] {
    const result: DaySlots[] = [];
    const now = new Date();
    const today = new Date();

    for (let i = 0; i < numberOfDays; i++) {
      const targetDate = addDays(today, i);
      const dayOfWeek = getDay(targetDate);

      const adjustedDayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

      const dayAvailability = availability.find(
        (avail) => avail.dayOfWeek === adjustedDayOfWeek && avail.isEnabled,
      );

      const daySlots: DaySlots = {
        date: format(targetDate, 'yyyy-MM-dd'),
        displayDate: format(targetDate, 'EEEE, MMMM d, yyyy'),
        dayOfWeek: adjustedDayOfWeek,
        slots: [],
      };

      if (
        dayAvailability &&
        dayAvailability.startTime &&
        dayAvailability.endTime
      ) {
        // Check if this is today
        const isToday = isSameDay(targetDate, now);

        // Adjust start time if it's today and current time is past the availability start
        let effectiveStartTime = dayAvailability.startTime;

        if (isToday) {
          const currentTime = format(now, 'HH:mm:ss');
          // If current time is past the availability start time, use current time + buffer
          if (currentTime > dayAvailability.startTime) {
            // Round up to next slot (e.g., if it's 7:15, make it 7:30)
            const currentMinutes = now.getHours() * 60 + now.getMinutes();
            const roundedMinutes =
              Math.ceil(currentMinutes / slotDurationMinutes) *
              slotDurationMinutes;
            const hours = Math.floor(roundedMinutes / 60);
            const minutes = roundedMinutes % 60;
            effectiveStartTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`;
          }
        }

        daySlots.slots = this.generateSlotsForDay(
          targetDate,
          effectiveStartTime,
          dayAvailability.endTime,
          bookedAppointments,
          slotDurationMinutes,
        );
      }

      result.push(daySlots);
    }

    return result;
  }

  private generateSlotsForDay(
    date: Date,
    startTimeStr: string,
    endTimeStr: string,
    bookedAppointments: BookedAppointment[],
    slotDurationMinutes: number,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];

    const [startHour, startMinute] = startTimeStr.split(':').map(Number);
    const [endHour, endMinute] = endTimeStr.split(':').map(Number);

    let slotStart = startOfDay(date);
    slotStart = setHours(slotStart, startHour);
    slotStart = setMinutes(slotStart, startMinute);

    let dayEnd = startOfDay(date);
    dayEnd = setHours(dayEnd, endHour);
    dayEnd = setMinutes(dayEnd, endMinute);

    slotStart = this.roundToNearest30Minutes(slotStart);

    const now = new Date();

    while (isBefore(slotStart, dayEnd)) {
      const slotEnd = addMinutes(slotStart, slotDurationMinutes);

      if (isAfter(slotEnd, dayEnd)) {
        break;
      }

      const isPast = isBefore(slotStart, now);

      const isBooked = bookedAppointments.some((appointment) => {
        return (
          (isBefore(slotStart, appointment.endTime) ||
            slotStart.getTime() === appointment.endTime.getTime()) &&
          (isAfter(slotEnd, appointment.startTime) ||
            slotEnd.getTime() === appointment.startTime.getTime())
        );
      });

      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        isAvailable: !isPast && !isBooked,
      });

      slotStart = slotEnd;
    }

    return slots;
  }

  private roundToNearest30Minutes(date: Date): Date {
    const minutes = date.getMinutes();

    if (minutes === 0 || minutes === 30) {
      return date;
    }

    if (minutes < 30) {
      return setMinutes(date, 30);
    } else {
      return addMinutes(setMinutes(date, 0), 60);
    }
  }
  /**
   * Validate that the booking time is in the future
   */
  public validateFutureTime(startTime: string): void {
    const now = new Date();
    const bookingStart = parseISO(startTime);

    if (isBefore(bookingStart, now)) {
      throw new BadRequestError('Cannot book appointments in the past');
    }
  }

  /**
   * Validate that start time is before end time
   */
  public validateTimeOrder(startTime: string, endTime: string): void {
    const start = parseISO(startTime);
    const end = parseISO(endTime);

    if (!isBefore(start, end)) {
      throw new BadRequestError('End time must be after start time');
    }
  }

  /**
   * Validate booking duration (should be 30 minutes)
   */
  public validateDuration(
    startTime: string,
    endTime: string,
    expectedDuration: number = 30,
  ): void {
    const start = parseISO(startTime);
    const end = parseISO(endTime);

    const duration = differenceInMinutes(end, start);

    if (duration !== expectedDuration) {
      throw new BadRequestError(
        `Booking duration must be exactly ${expectedDuration} minutes`,
      );
    }
  }

  /**
   * Validate that the booking time falls within doctor's available hours
   */
  public async validateDoctorAvailability(
    doctorId: number,
    startTime: string,
    endTime: string,
    transaction?: any,
  ): Promise<void> {
    const start = parseISO(startTime);
    const end = parseISO(endTime);
    const dayOfWeek = getDay(start) - 1; // 0=Sunday, 1=Monday, etc.

    // Get doctor's availability for this day
    const availability = await DayAvailability.findOne({
      where: {
        doctorId,
        dayOfWeek,
        isEnabled: true,
      },
      transaction,
    });

    if (!availability) {
      throw new BadRequestError(
        `Doctor is not available on ${format(start, 'EEEE')}s`,
      );
    }

    if (!availability.startTime || !availability.endTime) {
      throw new BadRequestError(
        `Doctor has not set availability hours for ${format(start, 'EEEE')}s`,
      );
    }

    // Parse doctor's availability times for this specific date
    const [availStartHour, availStartMin] = availability.startTime
      .split(':')
      .map(Number);
    const [availEndHour, availEndMin] = availability.endTime
      .split(':')
      .map(Number);

    // Create Date objects for doctor's availability on the booking date
    const doctorAvailStart = new Date(start);
    doctorAvailStart.setHours(availStartHour, availStartMin, 0, 0);

    const doctorAvailEnd = new Date(start);
    doctorAvailEnd.setHours(availEndHour, availEndMin, 0, 0);

    // Check if booking falls within doctor's availability
    const isWithinAvailability =
      !isBefore(start, doctorAvailStart) && !isAfter(end, doctorAvailEnd);

    if (!isWithinAvailability) {
      throw new BadRequestError(
        `Booking time must be between ${availability.startTime} and ${availability.endTime}`,
      );
    }
  }

  /**
   * Check if there's already a booking at this time
   */
  public async validateNoConflictingBookings(
    doctorId: number,
    startTime: string,
    endTime: string,
    transaction?: any,
  ): Promise<void> {
    const start = parseISO(startTime);
    const end = parseISO(endTime);

    // Find any overlapping bookings
    const conflictingBooking = await Booking.findOne({
      where: {
        doctorId,
        status: {
          [Op.notIn]: ['CANCELLED'], // Don't count cancelled bookings
        },
        [Op.or]: [
          // New booking starts during existing booking
          {
            startTime: {
              [Op.lte]: start,
            },
            endTime: {
              [Op.gt]: start,
            },
          },
          // New booking ends during existing booking
          {
            startTime: {
              [Op.lt]: end,
            },
            endTime: {
              [Op.gte]: end,
            },
          },
          // New booking completely contains existing booking
          {
            startTime: {
              [Op.gte]: start,
            },
            endTime: {
              [Op.lte]: end,
            },
          },
        ],
      },
      transaction,
    });

    if (conflictingBooking) {
      throw new BadRequestError(
        `This time slot is already booked. Please choose another time.`,
      );
    }
  }

  /**
   * Validate that booking date matches start time date
   */
  public validateBookingDate(bookingDate: Date, startTime: string): void {
    const start = new Date(startTime);

    if (!isSameDay(bookingDate, start)) {
      throw new BadRequestError(
        'Booking date must match the date of the selected time slot',
      );
    }
  }

  /**
   * Check if patient has enough credits
   */
  public async validatePatientCredits(
    patientId: number,
    requiredCredits: number,
    transaction?: any,
  ): Promise<boolean> {
    const patient = await Patient.findByPk(patientId, {
      attributes: ['id', 'credits'],
      transaction,
    });

    if (!patient) {
      throw new BadRequestError('Patient not found');
    }

    const isStudent = await StudentPatient.findOne({
      where: { patientId: patient?.id },
    });

    if (!isStudent) {
      if (patient.credits < requiredCredits) {
        throw new BadRequestError(
          `Insufficient credits. You have ${patient.credits} credits but need ${requiredCredits}.`,
        );
      }

      return true;
    }

    return false;
  }

  /**
   * Validate time slot alignment (must be on :00 or :30)
   */
  public validateTimeAlignment(startTime: string, endTime: string): void {
    const start = parseISO(startTime);
    const end = parseISO(endTime);

    const startMinutes = start.getMinutes();
    const endMinutes = end.getMinutes();

    if (startMinutes !== 0 && startMinutes !== 30) {
      throw new BadRequestError(
        'Start time must be on the hour (:00) or half hour (:30)',
      );
    }

    if (endMinutes !== 0 && endMinutes !== 30) {
      throw new BadRequestError(
        'End time must be on the hour (:00) or half hour (:30)',
      );
    }
  }
}

export default new BookingValidator();
