import { consumer } from "./kafka.js";
import { queryPool } from "./queryDb.js";

async function start() {
    console.log("🔁 Projection worker started (Kafka consumer)...");

    await consumer.connect();
    console.log("✅ Kafka consumer connected");

    const topic = process.env.KAFKA_TOPIC || "user-events";
    await consumer.subscribe({ topic, fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ message }) => {
            try {
                const eventPayload = JSON.parse(message.value.toString());

                if (eventPayload.eventType === "USER_CREATED") {
                    const { id, name, email } = eventPayload.data;

                    await queryPool.query(
                        `INSERT INTO users_read_model (id, name, email)
             VALUES ($1, $2, $3)
             ON CONFLICT (id) DO NOTHING`,
                        [id, name, email]
                    );

                    console.log(`✅ Projected USER_CREATED for userId=${id}`);
                }
            } catch (err) {
                console.error("❌ Projection failed:", err.message);
            }
        },
    });
}

start().catch((err) => {
    console.error("❌ Worker crashed:", err);
    process.exit(1);
});

// Clean shutdown
process.on("SIGINT", async () => {
    console.log("Shutting down...");
    await consumer.disconnect();
    await queryPool.end();
    process.exit(0);
});
