const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./src/modules/authentication/auth.routes");
const privilegeRoutes = require("./src/modules/privileges/privilege.routes");
const employeeRoutes = require("./src/modules/employees/employee.routes");
const clientRoutes = require("./src/modules/clients/client.routes");
const clientBulkUploadRoutes = require("./src/modules/clientBulkUpload/clientBulkUpload.routes");
const emailConfigurationRoutes = require("./src/modules/emailConfigurations/emailConfiguration.routes");
const departmentDesignationRoutes = require("./src/modules/departmentDesignation/departmentDesignation.routes");
const { getAllowedOrigins, getServerUrl, getFrontendUrl } = require("./src/config/urls");

const app = express();
const allowedOrigins = getAllowedOrigins();

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }

        callback(null, false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-Client-App'],
}));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// Test API
app.get("/", (req, res) => {
    res.json({
        message: "GPS Tracker API is running successfully",
        serverUrl: getServerUrl(),
        frontendUrl: getFrontendUrl(),
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/privileges", privilegeRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/clientBulkUpload", clientBulkUploadRoutes);
app.use("/api/emailConfigurations", emailConfigurationRoutes);
app.use("/api/departmentDesignation", departmentDesignationRoutes);

app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({
        message: "Internal server error."
    });
});

module.exports = app;
