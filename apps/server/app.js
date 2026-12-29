const express = require("express");
const cors = require("cors");
const authRoutes = require("./src/modules/authentication/auth.routes");
const privilegeRoutes = require("./src/modules/privileges/privilege.routes");

const app = express();

app.use(cors({
    origin: true,
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-Client-App'],
}));
app.use(express.json());


// Test API
app.get("/", (req, res) => {
    res.json({
        message: "GPS Tracker API is running successfully"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/privileges", privilegeRoutes);

app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({
        message: "Internal server error."
    });
});

module.exports = app;
