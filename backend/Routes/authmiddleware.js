import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export const authenticateToken = (req, res, next) => {

    
    /** * DEV BYPASS: Hardcoding a dummy user 
     * This ensures your audit trails and B2B logic don't crash.
     **/
    req.user = { 
        id: 1, 
        user_id: 1, 
        name: 'Dev Admin', 
        role: 'SystemAdmin', // Matches your new 'test' schema role
        permissions: ["*"],  // Grants access to everything
        tenant_id: null      // Represents the main hospital admin
    };

    // Move to the next function (the actual route) immediately
    return next();

    /* --- COMMENTED OUT REAL LOGIC FOR LATER ---
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(401).json({ error: 'Session expired or invalid token.' });
        }
        req.user = decodedUser; 
        next();
    });
    -------------------------------------------- */

};