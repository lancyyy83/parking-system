const db = require('./db');

(async () => {
  try {
    const res = await db.query('SELECT space_id, lot_id, space_code, space_type, status FROM parkingspace ORDER BY space_id LIMIT 100');
    console.log('rows:', res.rows.length);
    console.table(res.rows);
  } catch (err) {
    console.error('query error', err.message || err);
  } finally {
    db.end();
  }
})();
