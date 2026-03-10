// GET /api/session-slot?session_id=...
router.get('/session-slot', async (req, res) => {
  const { session_id } = req.query;

  if (!session_id) {
    return res.status(400).json({ error: 'Missing session_id' });
  }

  try {
    const query = `
      SELECT ps.space_code AS slot
      FROM checkinevent e
      JOIN parkingspace ps ON e.space_id = ps.space_id
      WHERE e.session_id = $1
        AND e.event_type = 'Entry'
      LIMIT 1
    `;
    const result = await pool.query(query, [session_id]);

    if (result.rows.length === 0) {
      return res.json({ slot: null });
    }

    res.json({ slot: result.rows[0].slot });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});