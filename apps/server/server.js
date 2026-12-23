
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});
dotenv.config({
    path: path.resolve(__dirname, ".env.local"),
    override: true
});

const app = require("./app");
const { initializeDatabase, pool } = require("./src/config/database");

const PORT = process.env.PORT || 5001;

async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required.");
        }

        await initializeDatabase();
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        const details = error.errors
            ?.map((cause) => `${cause.code || cause.name}: ${cause.message}`)
            .join("; ");
        console.error(`Unable to start server: ${details || error.message || error.code || "Unknown error"}`);
        await pool.end();
        process.exitCode = 1;
    }
}

startServer();
