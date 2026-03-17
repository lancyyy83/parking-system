// Jobs/reservationSweeper.js
import cron from 'node-cron';
import pool from '../db.js';

export const initReservationSweeper = () => {
  // Runs every minute
  cron.schedule('* * * * *', async () => {
    try {
      const result = await pool.query(`
        UPDATE public.reservation 
        SET status = 'Completed' 
        WHERE status = 'Active' 
          AND end_at <= NOW()
        RETURNING reservation_id, space_id
      `);

      if (result.rowCount > 0) {
        console.log(`[Sweeper] ${new Date().toLocaleTimeString()}: Auto-completed ${result.rowCount} expired reservations.`);
      }
    } catch (err) {
      console.error('[Sweeper Error]:', err.message);
    }
  });

  console.log('✅ Reservation Sweeper Job Initialized');
};