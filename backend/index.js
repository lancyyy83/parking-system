import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

// Initialize dotenv
dotenv.config();


// Custom files MUST have the .js extension!
import pool from "./db.js";
import authRoutes from "./Routes/auth.js"; 
import reservationRoutes from "./Routes/reservation.js";
import parkingSpaceRoutes from "./Routes/parkingSpace.js";


const express = require('express');
const cors = require('cors');
const apiRouter = require('./Routes/checkin');

const app = express();

// Middleware
app.use(cors()); 
app.use(express.json()); 
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/parking-spaces", parkingSpaceRoutes);

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
// mount API router
app.use('/api', apiRouter);

app.get('/', (req, res) => res.redirect('/api/health'));

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});