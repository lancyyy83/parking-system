import cron from 'node-cron';
import pool from '../db.js';

export const initReservationSweeper = () => {
  // Wakes up every 60 seconds
  cron.schedule('* * * * *', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // TASK 1: CLEAN UP EXPIRED SLOTS
      // Finds Active reservations that ended in the last minute and marks them 'Completed'
      await client.query(`
        UPDATE public.reservation 
        SET status = 'Completed' 
        WHERE status = 'Active' AND end_at <= NOW()
      `);

      // TASK 2: ACTIVATE NEW RESERVATIONS
      // Finds spaces that should be 'Reserved' RIGHT NOW and updates the table
      await client.query(`
        UPDATE public.parkingspace
        SET status = 'Reserved'
        WHERE space_id IN (
          SELECT space_id 
          FROM public.reservation 
          WHERE status = 'Active' 
            AND start_at <= NOW() 
            AND end_at > NOW()
        )
        AND status = 'Available'
      `);
      
      // TASK 3: RESET CANCELLED SPACES
      // Just in case a manual update failed, this ensures 'Available' is correct
      await client.query(`
        UPDATE public.parkingspace
        SET status = 'Available'
        WHERE status = 'Reserved'
        AND space_id NOT IN (
          SELECT space_id FROM public.reservation 
          WHERE status = 'Active' AND NOW() BETWEEN start_at AND end_at
        )
      `);

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[Sweeper Error]:', err.message);
    } finally {
      client.release();
    }
  });

  console.log('✅ Background Sweeper: Watching the clock...');
};