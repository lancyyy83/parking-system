
import express from 'express';
import cors from 'cors';
import apiRouter from './Routes/checkin.js';

const app = express();

app.use(cors());
app.use(express.json());

// mount API router
app.use('/api', apiRouter);

app.get('/', (req, res) => res.redirect('/api/health'));

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});