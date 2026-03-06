const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Create hotel booking
router.post('/hotel', (req, res) => {

    const {
        hotelName,
        fromDate,
        toDate,
        numDays,
        foodPackage,
        accommodationType,
        offerCode,
        totalAmount
    } = req.body;

    const sql = `
        INSERT INTO bookings
        (hotelName, fromDate, toDate, numDays, foodPackage, accommodationType, offerCode, totalAmount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [hotelName, fromDate, toDate, numDays, foodPackage, accommodationType, offerCode, totalAmount],
        (err, result) => {

            if (err) {
                console.error(err);
                return res.status(500).json({ message: "Database error" });
            }

            res.json({
                booking: {
                    bookingId: result.insertId
                }
            });

        }
    );

});

module.exports = router;