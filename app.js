const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const crypto = require("crypto");
const Url = require("./models/Url");

dotenv.config();

const app = express();

app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));

// Generate unique short code
function generateCode() {
    return crypto.randomBytes(4).toString("hex");
}

// Home route
app.get("/", (req, res) => {
    res.send("URL Shortener Backend is Running");
});

// Create short URL
app.post("/api/shorten", async (req, res) => {
    try {
        const { originalUrl } = req.body;

        if (!originalUrl) {
            return res.status(400).json({
                message: "Please provide a URL"
            });
        }

        let parsedUrl;

        try {
            parsedUrl = new URL(originalUrl);
        } catch {
            return res.status(400).json({
                message: "Invalid URL"
            });
        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            return res.status(400).json({
                message: "Only HTTP and HTTPS URLs are allowed"
            });
        }

        let shortCode;

        do {
            shortCode = generateCode();
        } while (await Url.exists({ shortCode }));

        const newUrl = await Url.create({
            originalUrl,
            shortCode
        });

        res.status(201).json({
            message: "Short URL created successfully",
            originalUrl: newUrl.originalUrl,
            shortUrl: `${process.env.BASE_URL}/${newUrl.shortCode}`,
            shortCode: newUrl.shortCode
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});

// Redirect to original URL
app.get("/:shortCode", async (req, res) => {
    try {
        const url = await Url.findOne({
            shortCode: req.params.shortCode
        });

        if (!url) {
            return res.status(404).send("Short URL not found");
        }

        url.clicks += 1;
        await url.save();

        res.redirect(url.originalUrl);

    } catch (error) {
        res.status(500).send("Server error");
    }
});

// Get URL details
app.get("/api/url/:shortCode", async (req, res) => {
    try {
        const url = await Url.findOne({
            shortCode: req.params.shortCode
        });

        if (!url) {
            return res.status(404).json({
                message: "URL not found"
            });
        }

        res.json(url);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});