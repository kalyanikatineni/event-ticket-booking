
const bcrypt = require("bcryptjs");
const db = require("./src/config/database");

const name = "Admin User";
const email = "admin@example.com";
const password = "Admin12345";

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
  console.log("Password:", password);

} catch (error) {
  console.error("Failed to create admin:", error.message);
}
