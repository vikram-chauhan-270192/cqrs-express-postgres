import express from "express";
import { pool } from "./db.js";
import { userQueriesRouter } from "./routes/userQueries.js";
import fs from "fs";
import path from "path";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true, service: "query" }));

app.use("/queries", userQueriesRouter);

async function runMigrations() {
    const sqlPath = path.resolve("src/migrations/001_init.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await pool.query(sql);
    console.log("✅ Query DB migrations done");
}

const PORT = process.env.PORT || 5000;

runMigrations()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`🚀 Query service running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("❌ Query migrations failed:", err);
        process.exit(1);
    });
