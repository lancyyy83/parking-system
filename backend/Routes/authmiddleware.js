import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

// 1. Verifies WHO the user is
export const authenticateToken = (req, res, next) => {
    // Get the token from the header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Please log in to continue.' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Session expired.' });
        req.user = user; 
        next();
    });
};

// 2. THE PERMISSION DICTIONARY (Maps every backend route to its required permission)
const permissionMap = {
    // ====================================
    // DASHBOARD & ANALYTICS
    // ====================================
    'GET /api/dashboard': 'view_dashboard',
    'GET /api/audit/logs': 'view_stats',
    'GET /api/ai/activity': 'view_dashboard',
    'GET /api/notifications': 'view_dashboard', 

    // ====================================
    // CHECK-IN & CHECK-OUT & AI
    // ====================================
    'POST /api/event': 'process_checkin',            // Manual check-in
    'GET /api/active-status': 'process_checkin',     // Checking if car is parked
    'POST /api/ai/entry': 'process_checkin',         // AI auto check-in
    'GET /api/vehicles': 'process_checkin',          // Plate lookup
    
    // Vehicle types dropdowns (everyone needs to read them, but only map managers can edit them)
    'GET /api/vehicle-types': 'view_dashboard',     
    'POST /api/vehicle-types': 'manage_map',        
    'PATCH /api/vehicle-types': 'manage_map',       
    'DELETE /api/vehicle-types': 'manage_map',      
    
    'GET /api/checkout/parked-vehicles': 'view_dashboard', 
    'POST /api/checkout/process': 'process_payment', 

    // ====================================
    // PARKING HISTORY
    // ====================================
    'GET /api/parking-history': 'view_checkin_history',

    // ====================================
    // RESERVATIONS
    // ====================================
    'GET /api/reservations': 'process_checkin',
    'POST /api/reservations': 'process_checkin',
    'PATCH /api/reservations': 'process_checkin',   // Covers Cancel, Update, and Restore
    'DELETE /api/reservations': 'process_checkin',

    // ====================================
    // PARKING MAP, ZONES & SPACES 
    // ====================================
    // Viewing the map is allowed if you have dashboard or checkin access
    'GET /api/parking-map': 'view_dashboard',
    'GET /api/parking-spaces': 'view_dashboard',
    
    // Modifying the map requires admin-level map management
    'POST /api/parking-map': 'manage_map',
    'POST /api/parking-spaces': 'manage_map',
    'PUT /api/parking-spaces': 'manage_map',
    
    // Facility Management Routes (Lots, Zones, Spaces bulk editing)
    'GET /api/facility': 'manage_map',
    'POST /api/facility': 'manage_map',
    'PUT /api/facility': 'manage_map',

    // ====================================
    // FINANCIALS & REPORTS
    // ====================================
    'GET /api/reports': 'view_reports',
    'GET /api/financial': 'view_reports',          // Covers daily-revenue, peak-hours, etc.
    'POST /api/financial': 'process_payment',      // Covers Invoice Creation & Payments

    // ====================================
    // RATES MANAGEMENT
    // ====================================
    'GET /api/rates': 'view_dashboard',            // Everyone needs to be able to fetch rates to calculate fees
    'POST /api/rates': 'manage_rates',
    'PUT /api/rates': 'manage_rates',

    // ====================================
    // TENANTS & STAFF (Hospital Management)
    // ====================================
    'GET /api/staff-tenants': 'view_users',
    'POST /api/staff-tenants': 'edit_user',        // Adding staff/contracts
    'PUT /api/staff-tenants': 'edit_user',
    'DELETE /api/staff-tenants': 'delete_user',

    // ====================================
    // USERS MANAGEMENT
    // ====================================
    'GET /api/user': 'view_users',
    'POST /api/user': 'create_user',
    'PUT /api/user': 'edit_user',
    'PATCH /api/user': 'edit_user',               // Covers toggling Active/Inactive status
    'DELETE /api/user': 'delete_user',

    // ====================================
    // ROLES & PERMISSIONS
    // ====================================
    'GET /api/role': 'view_roles',
    'POST /api/role': 'manage_permissions',
    'PUT /api/role': 'manage_permissions',
    'DELETE /api/role': 'manage_permissions',
};

// 3. THE GLOBAL GATEKEEPER
export const globalPermissionGuard = (req, res, next) => {
    //  SystemAdmins automatically bypass all permission checks
    if (req.user?.role === 'SystemAdmin') return next();

    const method = req.method;
    const path = req.originalUrl.split('?')[0]; // Strip query strings like ?page=1

    let requiredPerm = null;

    // Loop through the dictionary to find a matching route
    for (const [routeRule, perm] of Object.entries(permissionMap)) {
        const [ruleMethod, rulePath] = routeRule.split(' ');
        
        // Match the exact method and ensure the URL starts with the defined path
        // e.g., 'PUT /api/user' will successfully match a request to 'PUT /api/user/5'
        if (method === ruleMethod && path.startsWith(rulePath)) {
            requiredPerm = perm;
            break;
        }
    }

    // If a rule exists for this route, enforce it
    if (requiredPerm) {
        const userPermissions = req.user?.permissions || [];
        
        if (!userPermissions.includes(requiredPerm)) {
            return res.status(403).json({ 
                success: false, 
                message: `Access denied. You lack the '${requiredPerm}' permission to perform this action.` 
            });
        }
    }

    // If they have permission (or if the route doesn't have a strict rule mapped yet), let them pass
    next();
};