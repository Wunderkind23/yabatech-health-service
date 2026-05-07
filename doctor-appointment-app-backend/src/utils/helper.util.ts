import { Request } from 'express';
import { Platform } from '../interfaces/auth';
import {
  addDays,
  format,
  startOfDay,
  setHours,
  setMinutes,
  addMinutes,
  isBefore,
  isAfter,
  getDay,
} from 'date-fns';

const moment = require('moment');

class HelperUtil {
  generateSlug(name: string): string {
    const slug = name.replace(/([^\w ]|_)/g, '');
    return `${slug.replace(/\s+/g, '-').toLowerCase()}`;
  }

  isBetweenDateRange(startDate: Date, endDate: Date) {
    const today = moment().startOf('day');

    const inDateRange = today.isBetween(
      moment(startDate).startOf('day'),
      moment(endDate).endOf('day'),
      undefined,
      '[]',
    );

    return inDateRange;
  }

  isBeforeDate(date: Date): boolean {
    const today = moment().startOf('day');
    const targetDate = moment(date).startOf('day');

    return today.isBefore(targetDate);
  }

  public asyncForEach = async (array: Array<any>, callback) => {
    for (let index = 0; index < array.length; index++) {
      await callback(array[index], index, array);
    }
  };

  public getExplicitLabel(name: string): string {
    const label = name.replace(/([^\w ]|_)/g, '');
    return `${label.replace(/\s+/g, '-').toLowerCase()}`;
  }

  public getLabel(name: string): string {
    return `${name.replace(/\s+/g, '-').toLowerCase()}`;
  }

  public objectIsEmpty(obj: object) {
    return Object.keys(obj).length === 0 && obj.constructor === Object;
  }

  public getOperatingSystem(req: Request) {
    const userAgent = req.headers['user-agent'];
    let os: string;
    if (userAgent.toLowerCase().indexOf('mac') !== -1) {
      os = 'a Mac OS';
    } else if (userAgent.toLowerCase().indexOf('windows') !== -1) {
      os = 'a Windows';
    } else if (userAgent.toLowerCase().indexOf('x11') !== -1) {
      os = 'a Unix';
    } else if (userAgent.toLowerCase().indexOf('android') !== -1) {
      os = 'an Android';
    } else if (userAgent.toLowerCase().indexOf('iphone') !== -1) {
      os = 'an IOS';
    } else {
      os = 'an Unknown OS';
    }
    return os;
  }

  public getBrowserName(req: Request) {
    const userAgent = req.headers['user-agent'];
    let browser: string;
    if (userAgent.toLowerCase().indexOf('chrome') !== -1) {
      browser = 'Chrome';
    } else if (userAgent.toLowerCase().indexOf('safari') !== -1) {
      browser = 'Safari';
    } else if (userAgent.toLowerCase().indexOf('firefox') !== -1) {
      browser = 'Firefox';
    } else if (userAgent.toLowerCase().indexOf('edge') !== -1) {
      browser = 'Edge';
    } else if (userAgent.toLowerCase().indexOf('opera') !== -1) {
      browser = 'Opera';
    } else if (
      userAgent.toLowerCase().indexOf('msie') !== -1 ||
      userAgent.toLowerCase().indexOf('trident') !== -1
    ) {
      browser = 'Internet Explorer';
    } else {
      browser = 'an Unknown Browser';
    }
    return browser;
  }

  public getPlatform(req: Request) {
    const requestedFrom = req.headers['x-platform'];

    let platform: Platform;
    if (requestedFrom === 'web') {
      platform = Platform.WEB;
    } else if (requestedFrom === 'mobile') {
      platform = Platform.MOBILE;
    } else {
      platform = Platform.UNKNOWN;
    }

    return platform;
  }

  public detectRequestAndDevice(req: Request) {
    const platform = this.getPlatform(req);
    const browser = this.getBrowserName(req);
    const browserVersion = req.headers['user-agent'];
    const os = this.getOperatingSystem(req);
    const ip = req.headers['x-forwarded-for'] as string;

    return {
      platform,
      browser,
      browserVersion,
      os,
      ip,
    };
  }

  public generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // utils/dayOfWeek.ts
  private DAY_OF_WEEK_LABELS: Record<number, string> = {
    0: 'Monday',
    1: 'Tuesday',
    2: 'Wednesday',
    3: 'Thursday',
    4: 'Friday',
    5: 'Saturday',
    6: 'Sunday',
  };

  public dayOfWeekToName = (day: number): string =>
    this.DAY_OF_WEEK_LABELS[day] ?? `Day(${day})`;

  /**
   * Round time to nearest 30-minute mark (00 or 30)
   */
  public roundToNearest30Minutes(date: Date): Date {
    const minutes = date.getMinutes();

    if (minutes === 0 || minutes === 30) {
      return date;
    }

    // Round up to next 30-minute mark
    if (minutes < 30) {
      return setMinutes(date, 30);
    } else {
      // Round up to next hour
      return addMinutes(setMinutes(date, 0), 60);
    }
  }
}

export default new HelperUtil();
