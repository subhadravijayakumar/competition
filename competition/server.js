const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs/promises");
const multer = require("multer");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads", "aadhaar");
const BOOKINGS_FILE = path.join(DATA_DIR, "bookings.json");

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      cb(null, `${Date.now()}-${safeName}`);
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".pdf"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error("Invalid Aadhaar file format. Use JPG, PNG, or PDF."));
    }
    cb(null, true);
  }
});

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(express.static(path.join(__dirname, "frontend")));

function parsePositiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function isIsoDateString(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

async function ensureStorage() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  try {
    await fs.access(BOOKINGS_FILE);
  } catch (_err) {
    await fs.writeFile(
      BOOKINGS_FILE,
      JSON.stringify({ hotel: [], bike: [], car: [] }, null, 2),
      "utf-8"
    );
  }
}

async function readBookings() {
  await ensureStorage();
  const raw = await fs.readFile(BOOKINGS_FILE, "utf-8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch (_err) {
    data = { hotel: [], bike: [], car: [] };
  }
  return {
    hotel: Array.isArray(data.hotel) ? data.hotel : [],
    bike: Array.isArray(data.bike) ? data.bike : [],
    car: Array.isArray(data.car) ? data.car : []
  };
}

async function saveBooking(type, payload) {
  const all = await readBookings();
  const record = {
    bookingId: `${type.toUpperCase()}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    createdAt: new Date().toISOString(),
    ...payload
  };
  all[type].push(record);
  await fs.writeFile(BOOKINGS_FILE, JSON.stringify(all, null, 2), "utf-8");
  return record;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/bookings", async (_req, res) => {
  try {
    const all = await readBookings();
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to read bookings." });
  }
});

app.post("/api/bookings/hotel", async (req, res) => {
  try {
    const {
      hotelName,
      fromDate,
      toDate,
      numDays,
      foodPackage,
      accommodationType,
      offerCode,
      totalAmount
    } = req.body || {};

    if (!hotelName || !fromDate || !toDate) {
      return res.status(400).json({ error: "Missing required hotel booking fields." });
    }

    if (!isIsoDateString(fromDate) || !isIsoDateString(toDate)) {
      return res.status(400).json({ error: "Invalid date format. Use YYYY-MM-DD." });
    }

    const from = new Date(`${fromDate}T00:00:00Z`);
    const to = new Date(`${toDate}T00:00:00Z`);
    const diffDays = Math.round((to - from) / (1000 * 60 * 60 * 24));
    if (diffDays < 1) {
      return res.status(400).json({ error: "To date must be after from date." });
    }

    const days = parsePositiveNumber(numDays);
    const total = parsePositiveNumber(totalAmount);
    if (!days || days < 1) {
      return res.status(400).json({ error: "Invalid number of days." });
    }
    if (!total) {
      return res.status(400).json({ error: "Invalid total amount." });
    }
    if (Math.abs(days - diffDays) > 0) {
      return res.status(400).json({ error: "Number of days does not match selected dates." });
    }

    const booking = await saveBooking("hotel", {
      hotelName,
      fromDate,
      toDate,
      numDays: days,
      foodPackage: foodPackage || "No Food",
      accommodationType: accommodationType || "Standard",
      offerCode: offerCode || "",
      totalAmount: total,
      status: "confirmed"
    });

    return res.status(201).json({ message: "Hotel booking confirmed.", booking });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to save hotel booking." });
  }
});

app.post("/api/bookings/bike", async (req, res) => {
  try {
    const { bikeName, pricePerDay, pickupLocation, agency, numberOfDays, totalAmount } = req.body || {};
    if (!bikeName || !pickupLocation || !agency) {
      return res.status(400).json({ error: "Missing required bike booking fields." });
    }

    const days = parsePositiveNumber(numberOfDays);
    const price = parsePositiveNumber(pricePerDay);
    const total = parsePositiveNumber(totalAmount);
    if (!days || days < 1) {
      return res.status(400).json({ error: "Invalid number of days." });
    }
    if (!price || !total) {
      return res.status(400).json({ error: "Invalid pricing details." });
    }
    if (Math.abs(total - (price * days)) > 0.01) {
      return res.status(400).json({ error: "Total amount mismatch." });
    }

    const booking = await saveBooking("bike", {
      bikeName,
      pickupLocation,
      agency,
      numberOfDays: days,
      pricePerDay: price,
      totalAmount: total,
      status: "confirmed"
    });

    return res.status(201).json({ message: "Bike booking confirmed.", booking });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to save bike booking." });
  }
});

app.post("/api/bookings/car", upload.single("aadhaar"), async (req, res) => {
  try {
    const {
      carName,
      pricePerDay,
      pickupLocation,
      agency,
      nearbyPickupPoint,
      startDate,
      endDate,
      numberOfDays,
      customerName,
      customerPhone,
      totalAmount
    } = req.body || {};

    if (!carName || !pickupLocation || !agency || !nearbyPickupPoint || !startDate || !endDate || !customerName || !customerPhone) {
      return res.status(400).json({ error: "Missing required car booking fields." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Aadhaar upload is required." });
    }

    if (!isIsoDateString(startDate) || !isIsoDateString(endDate)) {
      return res.status(400).json({ error: "Invalid date format. Use YYYY-MM-DD." });
    }
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
    if (diffDays < 1) {
      return res.status(400).json({ error: "End date must be after start date." });
    }

    const days = parsePositiveNumber(numberOfDays);
    const price = parsePositiveNumber(pricePerDay);
    const total = parsePositiveNumber(totalAmount);
    if (!days || days < 1) {
      return res.status(400).json({ error: "Invalid number of days." });
    }
    if (!price || !total) {
      return res.status(400).json({ error: "Invalid pricing details." });
    }
    if (Math.abs(days - diffDays) > 0) {
      return res.status(400).json({ error: "Number of days does not match selected dates." });
    }
    if (Math.abs(total - (price * days)) > 0.01) {
      return res.status(400).json({ error: "Total amount mismatch." });
    }
    if (!/^\d{10}$/.test(String(customerPhone).trim())) {
      return res.status(400).json({ error: "Customer phone must be a 10-digit number." });
    }

    const booking = await saveBooking("car", {
      carName,
      pickupLocation,
      agency,
      nearbyPickupPoint,
      startDate,
      endDate,
      numberOfDays: days,
      customerName,
      customerPhone,
      pricePerDay: price,
      totalAmount: total,
      aadhaarFile: req.file.filename,
      status: "confirmed"
    });

    return res.status(201).json({ message: "Car booking confirmed.", booking });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to save car booking." });
  }
});

app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body." });
  }
  if (err && err.message && err.message.includes("Invalid Aadhaar file format")) {
    return res.status(400).json({ error: err.message });
  }
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "Aadhaar file is too large. Max 2MB." });
  }
  return res.status(500).json({ error: err.message || "Internal server error." });
});

app.use("/api", (_req, res) => {
  return res.status(404).json({ error: "API endpoint not found." });
});

ensureStorage()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error("Failed to initialize storage:", err);
    process.exit(1);
  });
