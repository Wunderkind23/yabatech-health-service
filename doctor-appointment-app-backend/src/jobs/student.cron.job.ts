import cron from 'node-cron';
import { patientService } from '../services';

export const startMonthlyStudentCreditJob = () => {
  // Runs at 00:00 on the 1st of every month
  cron.schedule('0 0 1 * *', async () => {
    try {
      console.log('[Cron] Giving monthly credits to student patients...');
      await patientService.giveMonthlyStudentCredits();
    } catch (error) {
      console.error('[Cron] Error giving monthly student credits:', error);
    }
  });

  console.log(
    '[Cron] Monthly student credit job started (runs 1st of each month)',
  );
};
