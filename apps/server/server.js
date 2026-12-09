
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});

const app = require("./app");

const PORT = process.env.PORT || 5001;

console.log("Loaded PORT:", process.env.PORT);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
