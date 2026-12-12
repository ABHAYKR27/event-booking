const app = require("./app");
const connectDB = require("./db");

async function startServer() {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing from backend/.env");
    }

    await connectDB();

    const port = Number(process.env.PORT || 5000);

    app.listen(port, "127.0.0.1", () => {
        console.log(`Backend running at http://127.0.0.1:${port}`);
    });
}

startServer().catch(error => {
    console.error("Could not start backend:", error.message);
    process.exit(1);
});
