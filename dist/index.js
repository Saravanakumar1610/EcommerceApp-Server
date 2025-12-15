"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = __importDefault(require("./database"));
const Product_1 = __importDefault(require("./models/Product"));
const Users_1 = __importDefault(require("./models/Users"));
const app = (0, express_1.default)();
/* ------------------------------------------
   MIDDLEWARE
-------------------------------------------- */
app.use((0, cors_1.default)({
    origin: "http://localhost:5173",
    credentials: true
}));
app.use(express_1.default.json());
/* ------------------------------------------
   JWT CONFIG
-------------------------------------------- */
const JWT_SECRET = "dev_secret_for_local";
/* ------------------------------------------
   AUTH MIDDLEWARE
-------------------------------------------- */
const authMiddleware = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header)
        return res.status(401).json({ message: "No token" });
    try {
        const token = header.split(" ")[1];
        req.user = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        next();
    }
    catch {
        res.status(401).json({ message: "Invalid token" });
    }
};
/* ------------------------------------------
   GET ALL PRODUCTS
-------------------------------------------- */
app.get("/api/products", async (_req, res) => {
    try {
        const products = await Product_1.default.findAll();
        res.json(products);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch products" });
    }
});
/* ------------------------------------------
   ADD PRODUCT (Protected)
-------------------------------------------- */
app.post("/api/products", authMiddleware, async (req, res) => {
    const { title, price } = req.body;
    try {
        const product = await Product_1.default.create({ title, price });
        res.json(product);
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
        const user = await Users_1.default.create({ name, email, password: hashed });
        res.json(user);
    }
    catch (err) {
        res.status(400).json({ message: "Email already exists" });
    }
});
/* ------------------------------------------
   LOGIN
-------------------------------------------- */
app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user = await Users_1.default.findOne({ where: { email } });
    if (!user) {
        return res.status(400).json({ message: "Invalid Username credentials/Register Failed" });
    }
    const valid = await bcryptjs_1.default.compare(password, user.getDataValue("password"));
    if (!valid) {
        return res.status(400).json({ message: "Invalid Password credentials" });
    }
    const token = jsonwebtoken_1.default.sign({ id: user.getDataValue("id"), email }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token, user });
});
/* ------------------------------------------
   CHECKOUT
-------------------------------------------- */
app.post("/api/checkout", authMiddleware, (req, res) => {
    res.json({
        message: "Order placed successfully!",
        user: req.user
    });
});
/* ------------------------------------------
   START SERVER
-------------------------------------------- */
(async () => {
    try {
        await database_1.default.authenticate();
        await database_1.default.sync();
        console.log("SQLite connected via Sequelize");
        app.listen(5000, () => {
            console.log("Server running on http://localhost:5000");
        });
    }
    catch (err) {
        console.error("DB connection failed", err);
    }
})();
