const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// A simple test route
app.get('/api/status', (req, res) => {
  res.json({ message: "Backend is awake! 🚗" });
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));