import { commandPool } from "./commandDb.js";
import { queryPool } from "./queryDb.js";

export async function processEventsOnce() {
    // Pick some events that are not processed yet
    const eventsResult = await commandPool.query(
        `SELECT id, event_type, payload
     FROM events
     WHERE processed = FALSE
     ORDER BY created_at ASC
     LIMIT 10`
    );

    if (eventsResult.rows.length === 0) {
        return 0;
    }

    for (const evt of eventsResult.rows) {
        const { id, event_type, payload } = evt;

        if (event_type === "USER_CREATED") {
            // Apply to read model
            await queryPool.query(
                `INSERT INTO users_read_model (id, name, email)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
                [payload.id, payload.name, payload.email]
            );
        }

        // Mark processed
        await commandPool.query(
            `UPDATE events
       SET processed = TRUE
       WHERE id = $1`,
            [id]
        );
    }

    return eventsResult.rows.length;
}
