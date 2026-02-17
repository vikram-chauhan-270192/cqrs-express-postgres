import express from "express";
import { pool } from "./db.js";
import { userCommandsRouter } from "./routes/userCommands.js";
import fs from "fs";
import path from "path";
import { producer } from "./kafka.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) =>
    res.json({ ok: true, service: "command", kafka: true })
);

app.use("/commands", userCommandsRouter);

async function runMigrations() {
    const sqlPath = path.resolve("src/migrations/001_init.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await pool.query(sql);
    console.log("✅ Command DB migrations done");
}

async function startKafka() {
    await producer.connect();
    console.log("✅ Kafka producer connected");
}

const PORT = process.env.PORT || 4000;

Promise.all([runMigrations(), startKafka()])
    .then(() => {
        app.listen(PORT, () => {
            console.log(`🚀 Command service running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("❌ Startup failed:", err);
        process.exit(1);
    });

// Clean shutdown
process.on("SIGINT", async () => {
    console.log("Shutting down...");
    await producer.disconnect();
    await pool.end();
    process.exit(0);
});
