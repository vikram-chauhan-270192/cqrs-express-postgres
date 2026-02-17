import express from "express";
import { pool } from "../db.js";

export const userQueriesRouter = express.Router();

/**
 * QUERY: Get all users
 */
userQueriesRouter.get("/users", async (req, res) => {
    const result = await pool.query(
        `SELECT id, name, email, created_at
     FROM users_read_model
     ORDER BY created_at DESC`
    );

    res.json({
        source: "query_db.users_read_model",
        count: result.rows.length,
        users: result.rows,
    });
});

/**
 * QUERY: Get user by id
 */
userQueriesRouter.get("/users/:id", async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(
        `SELECT id, name, email, created_at
     FROM users_read_model
     WHERE id = $1`,
        [id]
    );

    if (result.rows.length === 0) {
        return res.status(404).json({ error: "User not found in read model" });
    }

    res.json(result.rows[0]);
});
