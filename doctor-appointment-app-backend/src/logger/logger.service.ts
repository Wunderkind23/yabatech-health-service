import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { NotFoundError } from '../errors';
import logger from '.';

class LoggerService {
  private readdir = promisify(fs.readdir);

  private readFile = promisify(fs.readFile);

  public logDirectory = path.join(__dirname, '../..', '.log');

  public async getAllForLevel(logLevel: string): Promise<string[]> {
    try {
      const levelPath = path.join(this.logDirectory, logLevel);
      const files = await this.readdir(levelPath);

      const logFilePattern = new RegExp(
        `^\\d{4}-\\d{2}-\\d{2}-${logLevel}\\.log$`,
      );

      const logFiles = files.filter((file) => logFilePattern.test(file));
      return logFiles;
    } catch (error) {
      throw new NotFoundError('Log files not found for this level.');
    }
  }

  public async getLogContent(logLevel: string, date?: string): Promise<string> {
    const filePath = this.getLogPath(logLevel, date);
    const content = await this.readFile(filePath, 'utf8');
    return content;
  }

  public getLogPath(logLevel: string, date?: string): string {
    date = date || new Date().toISOString().split('T')[0];

    const filePath = path.join(
      this.logDirectory,
      logLevel,
      `${date}-${logLevel}.log`,
    );

    try {
      // Check if the file exists using fs.existsSync
      if (!fs.existsSync(filePath)) {
        logger.debug('Log file check failed', { filePath });
        throw new NotFoundError('This log file does not exist.');
      }
    } catch (error) {
      logger.error('Error checking log file existence', error);
      throw new NotFoundError('This log file does not exist.');
    }

    return filePath;
  }
}

export default new LoggerService();
