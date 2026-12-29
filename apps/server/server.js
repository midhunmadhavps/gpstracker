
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
const { getListenPort, getServerUrl } = require("./src/config/urls");

const PORT = getListenPort();

async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required.");
        }

        await initializeDatabase();
        const server = app.listen(PORT, () => {
            console.log(`Server running at ${getServerUrl()}`);
        });

        server.on("error", async (error) => {
            if (error.code === "EADDRINUSE") {
                console.error(`Unable to start server: port ${PORT} is already in use.`);
            } else {
                console.error(`Unable to start server: ${error.message}`);
            }
            await pool.end();
            process.exitCode = 1;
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
