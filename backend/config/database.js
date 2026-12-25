
const Database = require("better-sqlite3");
const path = require("path");

// Create database file
const db = new Database(
    path.join(__dirname, "../credvault.db")
);

// Applications table
db.prepare(`
    CREATE TABLE IF NOT EXISTS Applications (
        applicationId TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        gender TEXT NOT NULL,
        city TEXT NOT NULL,
        state TEXT NOT NULL,
        status TEXT DEFAULT 'Pending',
        submittedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
`).run();

// Certificates table
db.prepare(`
    CREATE TABLE IF NOT EXISTS Certificates (
        certificateId TEXT PRIMARY KEY,
        applicationId TEXT NOT NULL,
        issuedOn TEXT DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'Valid',
        FOREIGN KEY (applicationId)
        REFERENCES Applications(applicationId)
    )
`).run();

// Admins table
db.prepare(`
    CREATE TABLE IF NOT EXISTS Admins (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL
    )
`).run();

console.log("Database and tables created successfully!");

module.exports = db;
