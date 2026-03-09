import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// Route Imports
import apiRouter from './Routes/checkin.js';
import authRoutes from "./Routes/auth.js"; 
import checkoutRoutes from './Routes/checkout.js';

// Initialize dotenv
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// --- Middleware ---
app.use(cors()); 
app.use(express.json()); 

// --- Routes ---

// Mount API routers
app.use('/api', apiRouter);          // Handles /api/checkinevent, /api/vehicles, etc.
app.use("/api/auth", authRoutes);    // Handles /api/auth/login, /api/auth/register
app.use('/api/checkout', checkoutRoutes); // Handles /api/checkout routes

// Root Redirect to Health Check
app.get('/', (req, res) => res.redirect('/api/health'));

// --- Server Start ---
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔗 Health check available at http://localhost:${PORT}/api/health`);
});