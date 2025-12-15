import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import sequelize from "./database";
import Product from "./models/Product";
import Users from "./models/Users";

const app = express();

/* ------------------------------------------
   MIDDLEWARE
-------------------------------------------- */
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

/* ------------------------------------------
   JWT CONFIG
-------------------------------------------- */
const JWT_SECRET = "dev_secret_for_local";

/* ------------------------------------------
   EXTEND REQUEST
-------------------------------------------- */
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

/* ------------------------------------------
   AUTH MIDDLEWARE
-------------------------------------------- */
const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token" });

  try {
    const token = header.split(" ")[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

/* ------------------------------------------
   GET ALL PRODUCTS
-------------------------------------------- */
app.get("/api/products", async (_req, res) => {
  try {
    const products = await Product.findAll();
    res.json(products);
  } catch (err) {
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
    const product = await Product.create({ title, price });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Insert failed" });
  }
});

/* ------------------------------------------
   REGISTER
-------------------------------------------- */
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);
    const user = await Users.create({ name, email, password: hashed });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: "Email already exists" });
  }
});

/* ------------------------------------------
   LOGIN
-------------------------------------------- */
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await Users.findOne({ where: { email } });
  if (!user) {
    return res.status(400).json({ message: "Invalid Username credentials/Register Failed" });
  }

  const valid = await bcrypt.compare(password, user.getDataValue("password"));
  if (!valid) {
    return res.status(400).json({ message: "Invalid Password credentials" });
  }

  const token = jwt.sign(
    { id: user.getDataValue("id"), email },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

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
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("SQLite connected via Sequelize");

    app.listen(5000, () => {
      console.log("Server running on http://localhost:5000");
    });
  } catch (err) {
    console.error("DB connection failed", err);
  }
})();
