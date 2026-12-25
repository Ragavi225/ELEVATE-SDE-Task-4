
const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database("credvault.db");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS Applications (
  applicationId TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  gender TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  status TEXT DEFAULT 'Pending',
  submittedAt TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Certificates (
  certificateId TEXT PRIMARY KEY,
  applicationId TEXT NOT NULL,
  issuedOn TEXT DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'Valid',
  FOREIGN KEY(applicationId) REFERENCES Applications(applicationId)
);

CREATE TABLE IF NOT EXISTS Admins (
  username TEXT PRIMARY KEY,
  password TEXT NOT NULL
);
`);

const adminUser = "admin";
const adminPass = "Admin@123";

const existingAdmin = db.prepare(
  "SELECT username FROM Admins WHERE username = ?"
).get(adminUser);

if (!existingAdmin) {
  db.prepare("INSERT INTO Admins (username, password) VALUES (?, ?)")
    .run(adminUser, bcrypt.hashSync(adminPass, 10));
}

const secret = process.env.JWT_SECRET || "credvault-development-secret";

function adminAuth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    req.admin = jwt.verify(token, secret);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

app.get("/", (req, res) => {
  res.json({ message: "CredVault Backend is Running" });
});

app.get("/api/test", (req, res) => {
  res.json({ message: "API is working successfully" });
});

// 1. Submit application
app.post("/api/applications", (req, res) => {
  const { name, phone, gender, city, state } = req.body;

  if (!name || !phone || !gender || !city || !state) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (!/^\d{10}$/.test(String(phone))) {
    return res.status(400).json({ message: "Enter a valid 10-digit phone number" });
  }

  const applicationId = "APP-" + randomUUID();

  db.prepare(`
    INSERT INTO Applications
    (applicationId, name, phone, gender, city, state)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(applicationId, name, phone, gender, city, state);

  res.status(201).json({
    message: "Application submitted successfully",
    applicationId,
    status: "Pending"
  });
});

// 2. Track application
app.get("/api/applications/track/:applicationId", (req, res) => {
  const application = db.prepare(
    "SELECT * FROM Applications WHERE applicationId = ?"
  ).get(req.params.applicationId);

  if (!application) {
    return res.status(404).json({ message: "Application not found" });
  }

  res.json(application);
});


 // 3. Verify certificate
app.get("/api/certificates/verify/:certificateId", (req, res) => {
  try {
    const certificate = db.prepare(`
      SELECT Certificates.*, Applications.name, Applications.phone
      FROM Certificates
      JOIN Applications
      ON Certificates.applicationId = Applications.applicationId
      WHERE Certificates.certificateId = ?
    `).get(req.params.certificateId);

    if (!certificate) {
      return res.status(404).json({
        message: "Certificate not found"
      });
    }

    res.json(certificate);

  } catch (error) {
    console.error("Certificate verification error:", error);
    res.status(500).json({
      message: "Certificate verification failed"
    });
  }

});

// 4. Admin Login
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;

  const admin = db.prepare(
    "SELECT * FROM Admins WHERE username = ?"
  ).get(username);

  if (!admin || !bcrypt.compareSync(password || "", admin.password)) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  const token = jwt.sign({ username }, secret, { expiresIn: "2h" });

  res.json({ message: "Login successful", token });
});

// 5. View Applications
app.get("/api/admin/applications", adminAuth, (req, res) => {
  res.json(db.prepare("SELECT * FROM Applications").all());
});

// 6. Approve Application
app.patch("/api/admin/applications/:applicationId/approve", adminAuth, (req, res) => {
  const id = req.params.applicationId;

  const application = db.prepare(
    "SELECT * FROM Applications WHERE applicationId = ?"
  ).get(id);

  if (!application) {
    return res.status(404).json({ message: "Application not found" });
  }

  if (application.status !== "Pending") {
    return res.status(400).json({ message: "Application is not pending" });
  }

  const certificateId = "CERT-" + randomUUID();

  const approve = db.transaction(() => {
    db.prepare(
      "UPDATE Applications SET status = 'Approved' WHERE applicationId = ?"
    ).run(id);

    db.prepare(
      "INSERT INTO Certificates (certificateId, applicationId) VALUES (?, ?)"
    ).run(certificateId, id);
  });

  approve();

  res.json({
    message: "Application approved",
    certificateId,
    status: "Valid"
  });
});

// 7. Reject Application
app.patch("/api/admin/applications/:applicationId/reject", adminAuth, (req, res) => {
  const id = req.params.applicationId;

  const application = db.prepare(
    "SELECT * FROM Applications WHERE applicationId = ?"
  ).get(id);

  if (!application) {
    return res.status(404).json({ message: "Application not found" });
  }

  if (application.status !== "Pending") {
    return res.status(400).json({ message: "Application is not pending" });
  }

  db.prepare(
    "UPDATE Applications SET status = 'Rejected' WHERE applicationId = ?"
  ).run(id);

  res.json({ message: "Application rejected", status: "Rejected" });
});

// 8. View Certificates
app.get("/api/admin/certificates", adminAuth, (req, res) => {
  res.json(db.prepare("SELECT * FROM Certificates").all());
});

// 9. Revoke Certificate
app.patch("/api/admin/certificates/:certificateId/revoke", adminAuth, (req, res) => {
  const id = req.params.certificateId;

  const certificate = db.prepare(
    "SELECT * FROM Certificates WHERE certificateId = ?"
  ).get(id);

  if (!certificate) {
    return res.status(404).json({ message: "Certificate not found" });
  }

  if (certificate.status === "Revoked") {
    return res.status(400).json({ message: "Certificate is already revoked" });
  }

  db.prepare(
    "UPDATE Certificates SET status = 'Revoked' WHERE certificateId = ?"
  ).run(id);

  res.json({ message: "Certificate revoked", status: "Revoked" });
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log("CREDVAULT BACKEND STARTED");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Admin username: admin");
    console.log("Admin password: Admin@123");
    console.log("Database: SQLite");
});


app.listen(PORT, () => {
    console.log("CREDVAULT BACKEND STARTED");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Admin username: admin");
    console.log("Admin password: Admin@123");
    console.log("Database: SQLite");
});