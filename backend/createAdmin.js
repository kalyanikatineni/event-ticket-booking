require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const bcrypt = require("bcryptjs");
const db = require("./src/config/database");

const name = process.env.ADMIN_NAME || "Admin User";
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error("Please set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file.");
  process.exit(1);
}

try {
  const hashedPassword = bcrypt.hashSync(password, 10);

  const existingAdmin = db.prepare(
    "SELECT id FROM users WHERE email = ?"
  ).get(email);

  if (existingAdmin) {
    db.prepare(`
      UPDATE users
      SET name = ?, password = ?, role = 'admin'
      WHERE email = ?
    `).run(name, hashedPassword, email);
  } else {
    db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, 'admin')
    `).run(name, email, hashedPassword);
  }

  console.log("Admin account created successfully!");
  console.log("Email:", email);
} catch (error) {
  console.error("Failed to create admin:", error.message);
  process.exitCode = 1;
}
