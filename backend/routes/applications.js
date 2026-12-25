
const express = require("express");
const { randomUUID } = require("crypto");
const router = express.Router();

const db = require("../config/database");

// POST: Request Certificate
router.post("/", (req, res) => {
    const { name, phone, gender, city, state } = req.body;

    // Validate required fields
    if (!name || !phone || !gender || !city || !state) {
        return res.status(400).json({
            success: false,
            message: "All fields are required"
        });
    }

    // Validate phone number
    if (!/^[0-9]{10}$/.test(String(phone))) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid 10-digit phone number"
        });
    }

    // Generate unique Application ID
    const applicationId =
        "APP-" + randomUUID().split("-")[0].toUpperCase();

    try {
        // Save application in database
        const insert = db.prepare(`
            INSERT INTO Applications
            (applicationId, name, phone, gender, city, state)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        insert.run(
            applicationId,
            name.trim(),
            String(phone),
            gender,
            city.trim(),
            state.trim()
        );

        return res.status(201).json({
            success: true,
            message: "Certificate request submitted successfully",
            applicationId: applicationId,
            status: "Pending"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit application"
        });
    }
});

// GET: Track Application
router.get("/track/:applicationId", (req, res) => {

    const { applicationId } = req.params;

    try {
        const application = db.prepare(`
            SELECT applicationId, name, status, submittedAt
            FROM Applications
            WHERE applicationId = ?
        `).get(applicationId);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        return res.status(200).json({
            applicationId: application.applicationId,
            name: application.name,
            status: application.status,
            submittedAt: application.submittedAt
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Unable to track application"
        });
    }
});

module.exports = router;
