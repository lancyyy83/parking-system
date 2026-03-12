import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export const authenticateToken = (req, res, next) => {
    // 1. Get the token from the header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    // 2. If no token, let it pass (but req.user will be undefined)
    if (!token) return next(); 

    // 3. Verify token and attach user data
    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        if (err) return next(); 
        
        req.user = decodedUser; 
        next();
    });
};