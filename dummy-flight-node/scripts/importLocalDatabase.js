const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const { EJSON } = require("bson");
const config = require("../src/config");

const collections = ["admins", "airports", "currencies", "flightbookings", "prices", "products", "users", "vendors"];

async function main() {
  const sourceDir = process.argv[2];
  const targetUrl = new URL(config.db.url);
  const databaseName = targetUrl.pathname.replace(/^\//, "");

  if (config.db.enabled !== true) throw new Error("Set MONGODB_ENABLED=true in the backend .env first");
  if (!sourceDir) throw new Error("Usage: node scripts/importLocalDatabase.js <folder-with-dummy-flight-*.json>");
  if (!targetUrl.hostname || !["127.0.0.1", "localhost", "::1"].includes(targetUrl.hostname) || databaseName !== "dummy_flight_imported") {
    throw new Error("Import is restricted to the local dummy_flight_imported database");
  }

  const inputDir = path.resolve(sourceDir);
  const documentsByCollection = new Map();
  for (const collection of collections) {
    const filePath = path.join(inputDir, `dummy-flight.${collection}.json`);
    if (!fs.existsSync(filePath)) throw new Error(`Missing import file for ${collection}`);
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!Array.isArray(parsed)) throw new Error(`Expected a JSON array in ${path.basename(filePath)}`);
    documentsByCollection.set(collection, EJSON.deserialize(parsed));
  }

  await mongoose.connect(config.db.url);
  const db = mongoose.connection.db;
  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  if (existing.length) throw new Error(`Refusing to overwrite a database that already has ${existing.length} collections`);

  const counts = {};
  for (const collection of collections) {
    const docs = documentsByCollection.get(collection);
    if (docs.length) await db.collection(collection).insertMany(docs, { ordered: true });
    counts[collection] = docs.length;
  }

  const currencies = db.collection("currencies");
  const inr = await currencies.findOne({ code: "INR" });
  if (!inr) throw new Error("The imported database has no INR currency record");
  await currencies.updateMany({}, { $set: { isBase: false } });
  await currencies.updateOne({ code: "INR" }, { $set: { isBase: true, status: "active", symbol: "₹", decimals: 2 } });
  await db.collection("prices").updateMany(
    { productKey: { $in: ["oneway", "roundtrip", "hotel"] }, currency: "INR" },
    { $set: { amount: 2500, status: "active" } }
  );

  console.log(JSON.stringify({ database: databaseName, importedCounts: counts, baseCurrency: "INR", pricePerPassengerMinorUnits: 2500 }));
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err.message || "Local import failed");
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
