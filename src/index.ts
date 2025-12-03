import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Pool } from "pg";

const app = express();

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

/* ------------------------------------------
   PostgreSQL Connection
-------------------------------------------- */
const pool = new Pool({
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
   Extend Request type to include `user`
-------------------------------------------- */
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

/* ------------------------------------------
   Auth Middleware
-------------------------------------------- */
const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({ message: "No token" });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // <-- TypeScript now knows this exists
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

/* ------------------------------------------
   GET ALL PRODUCTS
-------------------------------------------- */
app.get("/api/products", async (req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM products");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

/* ------------------------------------------
   ADD PRODUCT (Protected Route)
-------------------------------------------- */
app.post("/api/products", authMiddleware, async (req: Request, res: Response) => {
  const { title, price } = req.body;

  try {
    const result = await pool.query(
      "INSERT INTO products (title, price) VALUES ($1, $2) RETURNING *",
      [title, price]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Insert failed" });
  }
});

/* ------------------------------------------
   REGISTER
-------------------------------------------- */
app.post("/api/auth/register", async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *",
      [name, email, hashed]
    );

    res.json(result.rows[0]);
  } catch (err: any) {
    res.status(400).json({
      message: err.detail || "Email already exists"
    });
  }
});

/* ------------------------------------------
   LOGIN
-------------------------------------------- */
app.post("/api/auth/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    const user = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({ message: "Invalid Username  credentials" });
    }

    const valid = await bcrypt.compare(password, user.rows[0].password);
    if (!valid) {
      return res.status(400).json({ message: "Invalid  Passwordcredentials" });
    }

    const token = jwt.sign(
      { id: user.rows[0].id, email: user.rows[0].email },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: user.rows[0]
    });

  } catch (err) {
    res.status(500).json({ message: "Login failed" });
  }
});

/* ------------------------------------------
   CHECKOUT (Protected)
-------------------------------------------- */
app.post("/api/checkout", authMiddleware, (req: Request, res: Response) => {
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
