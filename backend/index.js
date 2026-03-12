import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool, { auditContext } from "./db.js"; 
import { authenticateToken } from "./Routes/authmiddleware.js"

// Route Imports
import dashboardRoutes from "./Routes/dashboard.js";
import apiRouter from './Routes/checkin.js';
import authRoutes from "./Routes/auth.js"; 
import checkoutRoutes from './Routes/checkout.js';
import parkingHistoryRoutes from "./Routes/parkingHistory.js";
import reservationRoutes from "./Routes/reservation.js";
import parkingSpaceRoutes from "./Routes/parkingSpace.js";
import ratesRoutes from "./Routes/rates.js";
import reportsRoutes from "./Routes/Reports.js";
import userRoutes from "./Routes/user.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Standard Middleware
app.use(cors());
app.use(express.json());

// ==========================================
// 💡 THE MAGIC HAPPENS HERE
// ==========================================

// 2. Wrap the request in the Audit Bubble
app.use((req, res, next) => {
  auditContext.run(req, () => {
    next();
  });
});

// 3. Scan EVERY incoming request for a JWT token
app.use(authenticateToken); 

// ==========================================

// Routes (Now you don't need to put authenticateToken inside these files!)
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/parking-spaces", parkingSpaceRoutes);
app.use("/api", apiRouter);
app.use('/api/checkout', checkoutRoutes); 
app.use('/api/parking-history', parkingHistoryRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/user", userRoutes);
app.use("/api/rates", ratesRoutes);

// Health Check Endpoint
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});