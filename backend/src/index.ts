import express from 'express';
import pg from 'pg';
import argon2 from 'argon2'
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import 'dotenv/config'
import { userMiddleware } from './middleware.js';
import { randomHash, getEmbedding, buildEmbeddingText } from './util.js';
import cors  from 'cors' 
import cookieParser from 'cookie-parser'
import crypto from 'crypto';
import nodemailer from 'nodemailer';


const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const isProduction = process.env.NODE_ENV === "production"
const PORT = Number(process.env.PORT) || 3000

const app = express();
app.use(express.json());
app.use(cookieParser())

app.use(cors({
    origin : isProduction ? "https://myside.com" : "http://localhost:5173",
    credentials : true
}))

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});


const JWT_SECRET = process.env.JWT_SECRET || "";

// Zod Schema
const signSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6)
});

// Helper function to generate vector embeddings

app.post('/api/v1/signup', async (req, res) => {
    const { username, password } = req.body;

    try {
        signSchema.parse({ username, password });

        const hashpassword = await argon2.hash(password, { type : argon2.argon2id});

        await pool.query(
            `INSERT INTO users (username, password) VALUES ($1, $2)`,
            [username, hashpassword]
        );

        res.json({ message: "User successfully signed up" });
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({
                message: "Validation failed",
                error: err.issues.map((e) => ({
                    path : e.path,
                    message : e.message
                }))
            });
        }
        
    //    @ts-ignore
        if (err.code === '23505') {
            return res.status(400).json({ message: "User already exists" });
        }
        
        console.error("Unexpected Error: ", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.post('/api/v1/signin', async (req, res) => {
    const { username, password, rememberMe } = req.body;
    const maxDays = rememberMe ? 7 : 1
    try {

        const userResult = await pool.query(
            `SELECT * FROM users WHERE LOWER(username) = LOWER($1)`,
            [username]
        );
    
        const user = userResult.rows[0];
    
        if (user) {
            const isMatch = await argon2.verify(user.password, password);
            if (isMatch) {
                const token = jwt.sign({ id: user.id }, JWT_SECRET);
    
                res.cookie('token', token, {
                    httpOnly: true,
                    secure: isProduction,   
                    sameSite: 'lax', 
                    path : '/',
                    maxAge: maxDays * 24 * 60 * 60 * 1000 // 7 days
                });
    
                return res.status(200).json({ message : "User SignIn Successfully"})
            } else {
                return res.status(401).json({ message: "Password does not match" });
            }
        } else {
            return res.status(401).json({ message: "Incorrect username" });
        }
    }catch(err) {
        console.log("---------ERROR---------- : ",err);
        return res.status(500).json({
            message : "Internal Server Error"
        })
    }
});

//logout
app.post('/api/v1/logout', (req, res) => {

    res.clearCookie('token', {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path : "/"
    });
    res.json({ message: "Logged out successfully" });
});

app.get('/api/v1/me', userMiddleware, async (req, res) => {
    try {

        const userResult = await pool.query(
            `SELECT id, username FROM users WHERE id = $1`,
            [req.userId]
        );
    
        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }
    
        res.json({ user: userResult.rows[0] });
    }catch{
        res.status(500).json({ message : "Server Error"})
    }
});

app.post('/api/v1/content', userMiddleware, async (req, res) => {
    const { title, link, type, description, tags, is_public} = req.body;
    console.log(" ============= data ===== : ", req.body);
    const userId = req.userId;

    try {
        const textToEmbed = buildEmbeddingText({title, type, tags, description})
        const vectorString = await getEmbedding(textToEmbed);

        const result = await pool.query(
            `INSERT INTO contents (user_id, title, link, type, tags, embedding, is_public)
             VALUES ($1, $2, $3, $4, $5, $6::vector, $7)
             RETURNING id`,
            [userId, title, link, type, tags, vectorString, is_public]
        );

        return res.status(201).json({ 
            id: result.rows[0].id,
            message: "Content added successfully" 
        });
    } catch (err) {
        console.error("Error adding content:", err);
        res.status(500).json({ message: "Failed to create content" });
    }
});

// Vector + keyword search
app.get('/api/v1/content/search', userMiddleware, async (req, res) => {
    const { q: searchQuery, category, threshold } = req.query;
    const userId = req.userId;

    if (typeof searchQuery !== 'string' || !searchQuery.trim()) {
        return res.status(400).json({
            message: 'searchQuery must be a non-empty string'
        });
    }

    try {
        const cleanQuery = searchQuery.trim();

        const queryVector = await getEmbedding(cleanQuery);

        const params = [queryVector, userId, cleanQuery]; 
        let categoryFilter = "";

        if (typeof category === 'string' && category.toLowerCase() !== 'all') {
            params.push(category);
            categoryFilter = `AND type = $${params.length}`;
        }

        const minSimilarity = typeof threshold === 'string' ? threshold : '0.45';
        params.push(minSimilarity);
        const thresholdParamIndex = params.length;

        const sqlQuery = `
            WITH search_results AS (
                SELECT 
                    id, title, link, type, tags, is_public,
                    (1 - (embedding <=> $1::vector)) AS raw_similarity,
                    CASE 
                        -- Exact or partial match in title gets +0.25 similarity boost
                        WHEN title ILIKE '%' || $3 || '%' THEN 0.25
                        -- Exact match inside tags array gets +0.20 similarity boost
                        WHEN $3 ILIKE ANY(tags) OR $3 = ANY(tags) THEN 0.20
                        ELSE 0.00
                    END AS keyword_boost
                FROM contents
                WHERE user_id = $2 ${categoryFilter}
            )
            SELECT 
                id, title, link, type, tags, is_public,
                (raw_similarity + keyword_boost) AS similarity
            FROM search_results
            WHERE (raw_similarity + keyword_boost) >= $${thresholdParamIndex}
            ORDER BY similarity DESC
            LIMIT 12;
        `;

        const { rows } = await pool.query(sqlQuery, params);
        res.json({ results: rows });
    } catch (err) {
        console.error("Search error:", err);
        res.status(500).json({ message: "Search failed" });
    }
});

//  Retrieve All User Content
app.get('/api/v1/content', userMiddleware, async (req, res) => {
    const userId = req.userId;

    try {
        const result = await pool.query(
            `SELECT id, title, link, type, tags, is_public
             FROM contents
             WHERE user_id = $1`,
            [userId]
        );
    
        res.json({ content: result.rows }); 
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

app.patch('/api/v1/content/:id/visibility', userMiddleware, async (req, res) => {
    const cardId = req.params.id;
    const { is_public } = req.body; // true or false
    const userId = req.userId;

    if (typeof is_public !== 'boolean') {
        return res.status(400).json({ message: "'is_public' boolean is required" });
    }

    try {
        const result = await pool.query(
            `UPDATE contents 
             SET is_public = $1 
             WHERE id = $2 AND user_id = $3 
             RETURNING id, is_public`,
            [is_public, cardId, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Content card not found" });
        }

        res.json({
            message: `Card updated to ${is_public ? 'public' : 'private'}`,
            card: result.rows[0]
        });
    } catch (err) {
        console.error("Error updating visibility:", err);
        res.status(500).json({ message: "Failed to update card visibility" });
    }
});

// Delete Content by ID
app.delete('/api/v1/content', userMiddleware, async (req, res) => {
    const { contentId } = req.body;
    const userId = req.userId;

    try {
        await pool.query(
            `DELETE FROM contents WHERE id = $1 AND user_id = $2`,
            [contentId, userId]
        );

        res.json({ message: "Content deleted successfully" });
    } catch (err) {
        console.error("Delete Error:", err);
        res.status(500).json({ message: "Failed to delete content" });
    }
});

// SHARING ROUTES

app.post('/api/v1/brain/share', userMiddleware, async (req, res) => {
    const { share } = req.body;
    const userId = req.userId;

    try {
        if (share) {
            const existingLink = await pool.query(
                `SELECT hash FROM share_links WHERE user_id = $1`,
                [userId]
            );

            if (existingLink.rows.length > 0) {
                return res.json({ hash: existingLink.rows[0].hash });
            }

            const hash = randomHash(20);
            await pool.query(
                `INSERT INTO share_links (user_id, hash) VALUES ($1, $2)`,
                [userId, hash]
            );

            res.json({ hash });
        } else {
            await pool.query(
                `DELETE FROM share_links WHERE user_id = $1`,
                [userId]
            );

            res.json({ message: "Link removed" });
        }
    } catch (err) {
        console.error("Share Error:", err);
        res.status(500).json({ message: "Failed to update share setting" });
    }
});

app.get('/api/v1/brain/:shareLink', async (req, res) => {
    const hash = req.params.shareLink;

    try {

        const linkResult = await pool.query(
            `SELECT user_id FROM share_links WHERE hash = $1`,
            [hash]
        );

        const link = linkResult.rows[0];
        if (!link) {
            return res.status(404).json({ message: "Shared brain link not found or disabled" });
        }

        const userResult = await pool.query(
            `SELECT username FROM users WHERE id = $1`,
            [link.user_id]
        );

        if (userResult.rows.length === 0) {
            return res.status(500).json({ message: "User account no longer exists" });
        }

        const contentResult = await pool.query(
            `SELECT id, title, link, type, tags, created_at 
             FROM contents 
             WHERE user_id = $1 AND is_public = true`,
            [link.user_id]
        );

        res.json({
            user: userResult.rows[0].username,
            content: contentResult.rows
        });
    } catch (err) {
        console.error("Error fetching public brain:", err);
        res.status(500).json({ message: "Failed to fetch shared brain" });
    }
});

//instagram

// app.get('/api/v1/instagram', async (req, res) => {
//     const { url } = req.query;

//     if (!url || typeof url !== 'string') {
//         return res.status(400).json({ message: "URL is required" });
//     }

//     try {

//         const cleanUrl = url.split('?')[0];

//         const accessToken = `${process.env.META_APP_ID}|${process.env.META_CLIENT_TOKEN}`;

//         const metaResponse = await fetch(
//         `https://graph.facebook.com/v18.0/instagram_oembed?url=${encodeURIComponent(cleanUrl!)}&access_token=${accessToken}`
//         );

//         if (!metaResponse.ok) {
//         const errorData = await metaResponse.json();
//         console.error("Meta Graph API Error Detail:", errorData);
//         return res.status(metaResponse.status).json({ 
//             message: "Failed to fetch oEmbed from Meta", 
//             detail: errorData 
//         });
//         }

//         const data = await metaResponse.json();
//         return res.json({ html: data.html });

//     } catch (error) {
//         console.error("Server Error:", error);
//         return res.status(500).json({ message: "Internal server error" });
//     }
// });

// Check Username Availability

app.get('/api/v1/check-username', async (req, res) => {
    const { username } = req.query;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ 
            available: false, 
            message: "Username parameter is required" 
        });
    }

    const trimmedUsername = username.trim().toLowerCase();

    if (trimmedUsername.length < 3) {
        return res.status(400).json({ 
            available: false, 
            message: "Username must be at least 3 characters long" 
        });
    }

    try {
        const userResult = await pool.query(
            `SELECT id FROM users WHERE LOWER(username) = $1`,
            [trimmedUsername]
        );

        if (userResult.rows.length > 0) {
            return res.status(200).json({ 
                available: false, 
                message: "Username is already taken" 
            });
        }

        res.status(200).json({ 
            available: true, 
            message: "Username is available" 
        });
    } catch (err) {
        console.error("Error checking username:", err);
        res.status(500).json({ message: "Failed to check username availability" });
    }
});

app.post("/api/v1/forgot-password", async (req, res) => {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email is required" });
    }

    try {
        const userResult = await pool.query(
            `SELECT id FROM users WHERE LOWER(email) = LOWER($1)`,
            [email.trim()]
        );

        const user = userResult.rows[0];

        // Anti-enumeration protection: Return 200 regardless of account existence
        if (!user) {
            return res.status(200).json({ 
                message: "If an account exists with this email, a reset link has been sent. Check your spam." 
            });
        }

        // Generate token and expiration timestamp
        const resetToken = crypto.randomBytes(32).toString("hex");
        const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
        const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

        await pool.query(
            `UPDATE users 
             SET reset_token = $1, reset_token_expiry = $2 
             WHERE id = $3`,
            [hashedToken, resetTokenExpiry, user.id]
        );

        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
        const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

        const mailOptions = {
            from: `"Brainly Support" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "Password Reset Request",
            html: `
                <div style="font-family: sans-serif; padding: 20px;">
                    <h3>Reset Your Password</h3>
                    <p>Click the button below to set a new password. This link is valid for 15 minutes.</p>
                    <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 10px 18px; background: #5046e4; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
                </div>
            `,
        };

        await transporter.sendMail(mailOptions);

        res.status(200).json({ 
            message: "If an account exists with this email, a reset link has been sent." 
        });
    } catch (err) {
        console.error("Forgot password error:", err);
        res.status(500).json({ message: "Failed to process request" });
    }
});

app.post("/api/v1/reset-password", async (req, res) => {
    const { token, newPassword } = req.body;

    if (!token || !newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        return res.status(400).json({ message: "Token and a valid password (min 6 chars) are required." });
    }

    try {
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        // Verify token match and expiration time
        const userResult = await pool.query(
            `SELECT id FROM users 
             WHERE reset_token = $1 AND reset_token_expiry > NOW()`,
            [hashedToken]
        );

        const user = userResult.rows[0];

        if (!user) {
            return res.status(400).json({ message: "Token is invalid or has expired." });
        }

        const hashedPassword = await argon2.hash(newPassword, { type: argon2.argon2id });

        // Update password and clear reset tokens
        await pool.query(
            `UPDATE users 
             SET password = $1, reset_token = NULL, reset_token_expiry = NULL 
             WHERE id = $2`,
            [hashedPassword, user.id]
        );

        res.status(200).json({ message: "Password updated successfully!" });
    } catch (err) {
        console.error("Reset password error:", err);
        res.status(500).json({ message: "Failed to reset password" });
    }
});

app.listen(PORT, () => {
    console.log(`Server live on port ${PORT}`);
})