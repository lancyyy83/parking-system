//package Import
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool, { auditContext } from "./db.js"; 
import { authenticateToken } from "./Routes/authmiddleware.js"
import { initReservationSweeper } from "./Routes/reservationSweeper.js";


// Route backend Imports
import dashboardRoutes from "./Routes/dashboard.js";
import apiRouter from './Routes/checkin.js';
import authRoutes from "./Routes/auth.js"; 
import checkoutRoutes from './Routes/checkout.js';
import parkingHistoryRoutes from "./Routes/parkingHistory.js";
import reservationRoutes from "./Routes/reservation.js";
import parkingSpaceRoutes from "./Routes/parkingSpace.js";
import ratesRouter from "./Routes/rates.js";
import reportsRoutes from "./Routes/Reports.js";
import userRoutes from "./Routes/user.js";
import auditRoutes from "./Routes/audit.js";
import carDetectorRoutes from "./Routes/carDetector.js";
import FinancialeRoutes from "./Routes/Financial.js";
import parkingMapRoutes from "./Routes/parkingMap.js";
import { validationResult } from "express-validator";
import staffTenantRoutes from "./Routes/staffTenants.js";
import roleRoutes from './routes/role.js';
import notificationsRoutes from "./Routes/notifications.js";
import vehicleTypesRoutes from "./Routes/vehicleTypes.js";
import facilityRoutes from "./Routes/facility.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5006;

// Standard Middleware
app.use(cors());
app.use(express.json());

// ==========================================
// 1. PUBLIC ROUTES (No token required!)
// ==========================================
app.use("/api/auth", authRoutes); 

// Health Check Endpoint (Also fine to be public)
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// ==========================================
// 2. THE SECURITY GATE (Everything below requires a token)
// ==========================================
app.use(authenticateToken); 

// ==========================================
// 3. THE AUDIT BUBBLE
// ==========================================
app.use((req, res, next) => {
  auditContext.run(req, () => {
    next();
  });
});


// ==========================================
// 4. PROTECTED ROUTES
// ==========================================
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/parking-spaces", parkingSpaceRoutes);
app.use("/api", apiRouter);
app.use('/api/checkout', checkoutRoutes); 
app.use('/api/parking-history', parkingHistoryRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/user", userRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/car-detector", carDetectorRoutes); 
app.use("/api/financial", FinancialeRoutes);
app.use("/api/rates", ratesRouter);
app.use("/api/parking-map", parkingMapRoutes);
app.use("/api/staff-tenants", staffTenantRoutes);
app.use('/api/role', roleRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/facility", facilityRoutes);
app.use("/api/vehicle-types", vehicleTypesRoutes);


app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

initReservationSweeper(); 

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://0.0.0.0:${PORT}`);
  console.log(`Server running on port ${PORT}`);
});
