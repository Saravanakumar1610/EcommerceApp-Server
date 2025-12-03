"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const pg_1 = require("pg");
const app = express_1.default();
app.use(cors_1.default({
    origin: "http://localhost:3000",
    credentials: true
}));
app.use(express_1.default.json());
/* ------------------------------------------
   PostgreSQL Connection
-------------------------------------------- */
const pool = new pg_1.Pool({
    user: "postgres",
    host: "localhost",
    database: "postgres",
    password: "postgres",
    port: 5432
});
pool.query("SELECT NOW()", (err, result) => {
    console.log(err || result);
});
const JWT_SECRET = "dev_secret_for_local";
/* ------------------------------------------
   Auth Middleware
-------------------------------------------- */
const authMiddleware = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) {
        return res.status(401).json({ message: "No token" });
    }
    const token = header.split(" ")[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded; // <-- TypeScript now knows this exists
        next();
    }
    catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
};
/* ------------------------------------------
   GET ALL PRODUCTS
-------------------------------------------- */
app.get("/api/products", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM products");
        res.json(result.rows);
    }
    catch (err) {
        res.status(500).json({ message: "Failed to fetch products" });
    }
});
/* ------------------------------------------
   ADD PRODUCT (Protected Route)
-------------------------------------------- */
app.post("/api/products", authMiddleware, async (req, res) => {
    const { title, price } = req.body;
    try {
        const result = await pool.query("INSERT INTO products (title, price) VALUES ($1, $2) RETURNING *", [title, price]);
        res.json(result.rows[0]);
    }
    catch (err) {
        res.status(500).json({ message: "Insert failed" });
    }
});
/* ------------------------------------------
   REGISTER
-------------------------------------------- */
app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const hashed = await bcryptjs_1.default.hash(password, 10);
        const result = await pool.query("INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *", [name, email, hashed]);
        res.json(result.rows[0]);
    }
    catch (err) {
        res.status(400).json({
            message: err.detail || "Email already exists"
        });
    }
});
/* ------------------------------------------
   LOGIN
-------------------------------------------- */
app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (user.rows.length === 0) {
            return res.status(400).json({ message: "Invalid credentials" });
        }
        const valid = await bcryptjs_1.default.compare(password, user.rows[0].password);
        if (!valid) {
            return res.status(400).json({ message: "Invalid credentials" });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.rows[0].id, email: user.rows[0].email }, JWT_SECRET, { expiresIn: "1h" });
        res.json({
            token,
            user: user.rows[0]
        });
    }
    catch (err) {
        res.status(500).json({ message: "Login failed" });
    }
});
/* ------------------------------------------
   CHECKOUT (Protected)
-------------------------------------------- */
app.post("/api/checkout", authMiddleware, (req, res) => {
    res.json({
        message: "Order placed successfully!",
        user: req.user
    });
});
/* ------------------------------------------
   Start Server
-------------------------------------------- */
app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});
