const path = require("path");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

/** @type {import('drizzle-kit').Config} */
module.exports = {
  schema: path.join(__dirname, "./src/schema/*.ts").replace(/\\/g, "/"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
};
