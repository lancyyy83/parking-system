import express from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import pool from '../db.js'
import dotenv from 'dotenv'

dotenv.config()

const router = express.Router()

const accessPolicy = {
    roles: {
        Admin: {
            label: 'Admin',
            routes: ['/dashboard','check-in', '/check-out', '/reports', '/history'],
            actions: {
                users: {
                    canCreate: true,
                    canEdit: true,
                    canDeactivate: true,
                },
                transactions: { canView: true, canProcess: false },
                reports: { canGenerate: true },
            },
        },
        Cashier: {
            label: 'Cashier',
            routes: ['/dashboard'],
            actions: {
                users: {
                    canCreate: false,
                    canEdit: false,
                    canDeactivate: false,
                },
                transactions: { canView: true, canProcess: true },
                reports: { canGenerate: false },
            },
        },
    },
}
// Access Policy Endpoint
router.get('/access-policy', (req, res) => {
    res.json(accessPolicy)
})

// Get all users (exclude password)
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT user_id, email, name, phone, user_type, status 
            FROM public."User" 
            ORDER BY name ASC
        `
        const result = await pool.query(query)
        res.json(result.rows)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Database error' })
    }
})

// Get single user by ID
router.get('/:id', async (req, res) => {
    const { id } = req.params
    try {
        const query = `
            SELECT user_id, email, name, phone, user_type, status 
            FROM public."User" 
            WHERE user_id = $1
        `
        const result = await pool.query(query, [id])
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' })
        }
        res.json(result.rows[0])
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Database error' })
    }
})

// POST /api/auth/login (Integrated with your JWT logic)
router.post('/login', async (req, res) => {
        try {
                const { email, password } = req.body;
                //console.log("1. Attempting login for email:", email); //debugging log to trace the flow of login attempts

                const userResult = await pool.query('SELECT * FROM public."User" WHERE email = $1', [email]);
                
                if (userResult.rows.length === 0) {
                    //console.log("2. Failed: Email not found in database."); //debugging log to trace the flow of login attempts
                    return res.status(401).json({ message: "Invalid email or password" });
                }

                const user = userResult.rows[0];
                //console.log("3. User found! Now checking password..."); //debugging log to trace the flow of login attempts

                const validPassword = await bcrypt.compare(password, user.password_hash);
                if (!validPassword) {
                    //console.log("4. Failed: Password did not match the hash."); //debugging log to trace the flow of login attempts
                    return res.status(401).json({ message: "Invalid email or password" });
                }

        // 3. Ensure account is active
        if (user.status !== 'Active') {
            return res.status(403).json({ message: "Account is disabled" })
        }

        // 4. Generate JWT
        const token = jwt.sign(
            { 
                id: user.user_id, 
                role: user.user_type,
                name: user.name
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        )

        // 5. Send response
        res.json({
            message: "Login successful",
            token: token,
            user: {
                id: user.user_id,
                name: user.name,
                role: user.user_type
            }
        })

    } catch (error) {
        console.error("Login Error:", error.message)
        res.status(500).json({ message: "Server error during login" })
    }
})

// Create new user
router.post('/', async (req, res) => {
    const { email, name, phone, user_type, status, password } = req.body
    const client = await pool.connect()
    try {
        await client.query('BEGIN')

        // 1. Hash password
        const saltRounds = 10
        const hashedPassword = await bcrypt.hash(password, saltRounds)

        // 2. Insert into User table
        const userResult = await client.query(
            `INSERT INTO public."User" (email, password_hash, name, phone, user_type, status) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING user_id, email, name, phone, user_type, status`,
            [email, hashedPassword, name, phone, user_type, status || 'Active']
        )
        const newUser = userResult.rows[0]

        await client.query('COMMIT')
        res.status(201).json(newUser)
    } catch (err) {
        await client.query('ROLLBACK')
        console.error(err)
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Email already exists' })
        }
        res.status(500).json({ error: 'Database error', details: err.message })
    } finally {
        client.release()
    }
})

// Update user
router.put('/:id', async (req, res) => {
    const { id } = req.params
    const { email, name, phone, user_type, status, password } = req.body
    const client = await pool.connect()
    
    try {
        await client.query('BEGIN')

        let query, params
        
        // If password is included, hash and update it
        if (password && password.trim() !== '') {
            const saltRounds = 10
            const hashedPassword = await bcrypt.hash(password, saltRounds)
            query = `
                UPDATE public."User" 
                SET email = $1, name = $2, phone = $3, user_type = $4, status = $5, password_hash = $6 
                WHERE user_id = $7 
                RETURNING user_id, email, name, phone, user_type, status
            `
            params = [email, name, phone, user_type, status, hashedPassword, id]
        } else {
            // Update without changing the password
            query = `
                UPDATE public."User" 
                SET email = $1, name = $2, phone = $3, user_type = $4, status = $5 
                WHERE user_id = $6 
                RETURNING user_id, email, name, phone, user_type, status
            `
            params = [email, name, phone, user_type, status, id]
        }

        const userResult = await client.query(query, params)
        
        if (userResult.rows.length === 0) {
            await client.query('ROLLBACK')
            return res.status(404).json({ error: 'User not found' })
        }

        await client.query('COMMIT')
        res.json(userResult.rows[0])
    } catch (err) {
        await client.query('ROLLBACK')
        console.error(err)
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Email already exists' })
        }
        res.status(500).json({ error: 'Database error', details: err.message })
    } finally {
        client.release()
    }
})


export default router