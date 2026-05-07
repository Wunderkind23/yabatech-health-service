import cron from 'node-cron';
import { bookingService } from '../services';

export const startAutoEndCallsJob = () => {
  // Run every minute: '* * * * *'
  cron.schedule('* * * * *', async () => {
    try {
      console.log('[Cron] Checking for expired calls...');
      await bookingService.autoEndExpiredCalls();
    } catch (error) {
      console.error('[Cron] Error auto-ending expired calls:', error);
    }
  });

  console.log('[Cron] Auto-end calls job started (runs every minute)');
};
