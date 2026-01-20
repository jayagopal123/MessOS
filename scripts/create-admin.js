const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
require("dotenv").config();

async function createAdmin() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/digital_mess",
    );
    console.log("Connected to MongoDB");

    const hash = await bcrypt.hash("admin123", 10);

    const result = await mongoose.connection.db.collection("users").updateOne(
      { email: "admin@messos.com" },
      {
        $set: {
          full_name: "Mess Admin",
          email: "admin@messos.com",
          password_hash: hash,
          role: "admin",
          created_at: new Date(),
        },
      },
      { upsert: true },
    );

    console.log("Admin user updated!");
    console.log("Login with:");
    console.log("  Email: admin@messos.com");
    console.log("  Password: admin123");

    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

createAdmin();
