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

const app = express();

// Middleware
app.use(cors()); 
app.use(express.json()); 

// Routes
app.use("/api/auth", authRoutes);

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});