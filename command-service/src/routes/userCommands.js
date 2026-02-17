import express from "express";
import { pool } from "../db.js";
import { v4 as uuidv4 } from "uuid";
import { producer } from "../kafka.js";

export const userCommandsRouter = express.Router();

userCommandsRouter.post("/users", async (req, res) => {
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: "name and email are required" });
    }

    const userId = uuidv4();
    const eventId = uuidv4();

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1) Write to command model
        await client.query(
            `INSERT INTO users (id, name, email)
             VALUES ($1, $2, $3)`,
            [userId, name, email]
        );

        // 2) Store event (audit)
        const eventPayload = {
            eventId,
            eventType: "USER_CREATED",
            data: {
                id: userId,
                name,
                email,
            },
            createdAt: new Date().toISOString(),
        };

        await client.query(
            `INSERT INTO events (id, event_type, payload)
             VALUES ($1, $2, $3)`,
            [eventId, "USER_CREATED", JSON.stringify(eventPayload)]
        );

        await client.query("COMMIT");

        // 3) Publish to Kafka (after commit)
        await producer.send({
            topic: process.env.KAFKA_TOPIC || "user-events",
            messages: [
                {
                    key: userId,
                    value: JSON.stringify(eventPayload),
                },
            ],
        });

        return res.status(201).json({
            message: "User created (command side) + event published to Kafka",
            userId,
            eventId,
        });
    } catch (err) {
        await client.query("ROLLBACK");

        if (String(err.message).includes("duplicate key")) {
            return res.status(409).json({ error: "Email already exists" });
        }

        return res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});
