/**
 * Create (or update) an admin account.
 *
 * Usage:
 *   node scripts/createAdmin.js <email> <password> [name] [role]
 *   npm run create-admin -- <email> <password> [name] [role]
 *
 * Or via env vars (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, ADMIN_ROLE):
 *   npm run create-admin
 *
 * role: "admin" (default) or "superadmin".
 * If the email already exists, its password/name/role are updated.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const config = require("../src/config");
const Admin = require("../src/models/admin/admin");

const run = async () => {
  const [, , argEmail, argPassword, argName, argRole] = process.argv;

  const email = (argEmail || process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = argPassword || process.env.ADMIN_PASSWORD || "";
  const name = argName || process.env.ADMIN_NAME || "Admin";
  const role = argRole || process.env.ADMIN_ROLE || "superadmin";

  if (!email || !password) {
    console.error(
      "\nUsage: node scripts/createAdmin.js <email> <password> [name] [role]\n" +
        "   or set ADMIN_EMAIL and ADMIN_PASSWORD in .env\n"
    );
    process.exit(1);
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    console.error(`Invalid email: ${email}`);
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }
  if (!["admin", "superadmin"].includes(role)) {
    console.error('Role must be "admin" or "superadmin".');
    process.exit(1);
  }
  if (!config.db.url) {
    console.error("MONGODB_URL is not set in .env — cannot connect.");
    process.exit(1);
  }

  await mongoose.connect(config.db.url);

  let admin = await Admin.findOne({ email });
  let action;
  if (admin) {
    admin.name = name;
    admin.role = role;
    admin.status = "active";
    await admin.setPassword(password);
    await admin.save();
    action = "Updated existing";
  } else {
    admin = new Admin({ name, email, role, status: "active" });
    await admin.setPassword(password);
    await admin.save();
    action = "Created";
  }

  console.log(`\n✅ ${action} admin:`);
  console.log(`   name:  ${admin.name}`);
  console.log(`   email: ${admin.email}`);
  console.log(`   role:  ${admin.role}\n`);

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (err) => {
  console.error("\n❌ Failed to create admin:", err.message, "\n");
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
