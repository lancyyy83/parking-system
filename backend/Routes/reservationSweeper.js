import cron from 'node-cron';
import pool from '../db.js';

export const initReservationSweeper = () => {
  // Wakes up every 60 seconds
  cron.schedule('* * * * *', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // TASK 1: CLEAN UP EXPIRED RESERVATIONS
      // Finds 'Active' reservations that ended in the past and marks them 'Completed'
      await client.query(`
        UPDATE test.reservation 
        SET status = 'Completed' 
        WHERE status = 'Active' AND end_at <= NOW()
      `);

      // TASK 2: ACTIVATE NEW RESERVATIONS (4-Hour Buffer)
      // Updates the space to 'Reserved' AND attaches the reservation_id so the Map can read it
      await client.query(`
        UPDATE test.parkingspace ps
        SET status = 'Reserved',
            upcoming_reservation_id = r.reservation_id
        FROM test.reservation r
        WHERE ps.space_id = r.space_id
          AND r.status = 'Active' 
          AND r.start_at <= NOW() + INTERVAL '4 hours' 
          AND r.end_at > NOW()
          AND (ps.status = 'Available' OR ps.upcoming_reservation_id IS DISTINCT FROM r.reservation_id)
      `);
      
      // TASK 3: RESET EXPIRED/CANCELLED SPACES (4-Hour Buffer)
      // Forces the space back to 'Available' and wipes the ID if no active reservation exists right now
      await client.query(`
        UPDATE test.parkingspace
        SET status = 'Available', 
            upcoming_reservation_id = NULL
        WHERE status = 'Reserved'
        AND space_id NOT IN (
          SELECT space_id FROM test.reservation 
          WHERE status = 'Active' 
            AND start_at <= NOW() + INTERVAL '4 hours' 
            AND end_at > NOW()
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

  console.log('✅ Background Sweeper: Watching the clock (4-Hour Rule Active)...');
};