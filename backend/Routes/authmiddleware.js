import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export const authenticateToken = (req, res, next) => {

    
    // 1. Get the token from the header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    // 2. If no token is provided, STOP and return 401 Unauthorized
    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    // 3. Verify token and attach user data
    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        // If the token is expired or invalid, STOP and return 401 Unauthorized
        if (err) {
            return res.status(401).json({ error: 'Session expired or invalid token.' });
        }
        
        // 4. Token is good! Attach user and proceed to the route
        req.user = decodedUser; 
        next();
    });

};