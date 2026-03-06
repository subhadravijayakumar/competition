const express = require('express');
const path = require('path');
const cors = require('cors');

const database = require('./config/database');
const userRoutes = require('./routes/index');
const bookingsRoutes = require('./routes/bookings');

const app = express();
const PORT = process.env.PORT || 3000;

// FRONTEND PATH
const FRONTEND_DIR = path.join(__dirname, '..', '..', 'frontend');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api', userRoutes(database));
app.use('/api/bookings', bookingsRoutes);

// Serve frontend files
app.use(express.static(FRONTEND_DIR));

app.get('/', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, 'home.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});