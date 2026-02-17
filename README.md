
https://chatgpt.com/share/6994a5e6-40d0-800e-aa7e-3407f83a8ffc

That is **nested code fencing**, and it will break in many renderers (including ChatGPT UI).

---

## ✅ Fix
I will give you the README **WITHOUT wrapping it in an outer ``` block**.

So you can copy-paste it directly as `README.md`.

---

# ✅ FINAL README.md (Proper Markdown, No Nesting, No Breaking)

# CQRS with Express.js + PostgreSQL + Kafka (Confluent Kafka in KRaft mode)

A complete local CQRS example using:

- **Express.js** (Node.js)
- **PostgreSQL** (two DBs: write + read)
- **Kafka** (Confluent Kafka in **KRaft mode**, no Zookeeper)
- **Projection Worker** (Kafka consumer that builds the read model)
- **Docker + Docker Compose**

---

## Architecture

This project runs these containers:

- `command-db` (Postgres) → write model + events table
- `query-db` (Postgres) → read model
- `kafka` (Confluent Kafka KRaft) → event stream
- `kafka-ui` → Kafka browser UI
- `command-service` → Express API for commands
- `query-service` → Express API for queries
- `projection-worker` → Kafka consumer (projections)

---

## CQRS in this project

### Command side (Write)

- Accepts write requests
- Stores data in `command-db`
- Publishes events to Kafka

Example:

    POST /commands/users

---

### Query side (Read)

- Reads only from `query-db`
- Never writes anything

Example:

    GET /queries/users

---

## Data flow (How it works)

### Step 1 — Client sends command

    POST http://localhost:4000/commands/users

### Step 2 — Command service does

1. Inserts user into `command_db.users`
2. Inserts event into `command_db.events`
3. Publishes event to Kafka topic `user-events`

### Step 3 — Projection worker does

1. Consumes event from Kafka topic `user-events`
2. Updates `query_db.users_read_model`

### Step 4 — Client sends query

    GET http://localhost:5000/queries/users

---

## Eventual consistency

This system is **eventually consistent**.

Meaning:

- The command request succeeds immediately
- The query side may show the new user after ~0.5 to 2 seconds

This is expected in CQRS systems because the read model is built asynchronously.

---

## Ports

| Service | Port |
|--------|------|
| command-service | 4000 |
| query-service | 5000 |
| kafka | 9092 |
| kafka-ui | 8080 |
| command-db | 5433 |
| query-db | 5434 |

---

## Project structure

    cqrs-express-postgres-kafka/
    ├── docker-compose.yml
    ├── command-service/
    │   ├── Dockerfile
    │   ├── package.json
    │   └── src/
    │       ├── index.js
    │       ├── db.js
    │       ├── kafka.js
    │       ├── routes/
    │       │   └── userCommands.js
    │       └── migrations/
    │           └── 001_init.sql
    ├── query-service/
    │   ├── Dockerfile
    │   ├── package.json
    │   └── src/
    │       ├── index.js
    │       ├── db.js
    │       ├── routes/
    │       │   └── userQueries.js
    │       └── migrations/
    │           └── 001_init.sql
    └── projection-worker/
        ├── Dockerfile
        ├── package.json
        └── src/
            ├── index.js
            ├── kafka.js
            └── queryDb.js

---

## Run the project

Start everything:

    docker compose up --build

Clean restart (recommended when debugging Kafka):

    docker compose down -v
    docker compose up --build

---

## Test the APIs

### Create a user (Command API)

    curl -X POST http://localhost:4000/commands/users \
      -H "Content-Type: application/json" \
      -d '{"name":"Vikram","email":"vikram@cqrs.com"}'

Expected response:

    {
      "message": "User created (command side) + event published to Kafka",
      "userId": "...",
      "eventId": "..."
    }

---

### Read users (Query API)

    curl http://localhost:5000/queries/users

Expected response:

    {
      "source": "query_db.users_read_model",
      "count": 1,
      "users": []
    }

---

## Kafka UI

Kafka UI runs at:

    http://localhost:8080

You can use it to:

- See topics
- Inspect messages
- View consumer groups

---

## Example Kafka event

Topic:

    user-events

Example message payload:

    {
      "eventId": "e3e9f32b-2fd2-4c9a-9e67-1234567890ab",
      "eventType": "USER_CREATED",
      "data": {
        "id": "c92fd13c-4a3c-4e1a-a9c0-1234567890ab",
        "name": "Vikram",
        "email": "vikram@cqrs.com"
      },
      "createdAt": "2026-02-17T15:26:10.000Z"
    }

---

# File-by-file explanation

## docker-compose.yml

Defines all containers:

- `command-db` Postgres (write DB)
- `query-db` Postgres (read DB)
- `kafka` Confluent Kafka (KRaft mode)
- `kafka-ui` Kafka UI
- `command-service` Express write API
- `query-service` Express read API
- `projection-worker` Kafka consumer worker

### Why healthchecks exist

Docker Compose `depends_on` only starts containers.

It does not wait until Postgres and Kafka are ready.

So healthchecks ensure:

- Postgres is ready before Node services connect
- Kafka is ready before producers/consumers connect

This prevents:

- `ECONNREFUSED command-db:5432`
- `ECONNREFUSED kafka:9092`

---

## command-service/

Write-side service.

### command-service/Dockerfile
Builds the command service container.

### command-service/package.json
Defines dependencies:
- express
- pg
- uuid
- kafkajs

### command-service/src/index.js
Entry point:
- runs DB migrations
- connects Kafka producer
- starts Express server

### command-service/src/db.js
Creates Postgres pool for command DB.

### command-service/src/kafka.js
Creates KafkaJS producer.

### command-service/src/migrations/001_init.sql
Creates:
- `users` (write model)
- `events` (audit trail)

### command-service/src/routes/userCommands.js
Defines:

- `POST /commands/users`

Logic:
- insert user into write DB
- store event in events table
- publish event to Kafka

---

## query-service/

Read-side service.

### query-service/Dockerfile
Builds the query service container.

### query-service/package.json
Dependencies:
- express
- pg

### query-service/src/index.js
Entry point:
- runs migrations
- starts Express server

### query-service/src/db.js
Creates Postgres pool for query DB.

### query-service/src/migrations/001_init.sql
Creates:
- `users_read_model`

### query-service/src/routes/userQueries.js
Defines:
- `GET /queries/users`
- `GET /queries/users/:id`

---

## projection-worker/

Kafka consumer that builds the read model.

### projection-worker/Dockerfile
Builds the worker container.

### projection-worker/package.json
Dependencies:
- pg
- kafkajs

### projection-worker/src/index.js
Entry point:
- connects Kafka consumer
- subscribes to topic
- consumes events
- writes to query DB read model

### projection-worker/src/kafka.js
Creates Kafka consumer.

### projection-worker/src/queryDb.js
Creates Postgres pool for query DB.

---

## Known limitations (by design)

This is a learning project.

1. No Outbox pattern yet  
   If Kafka is down during publish, the event is stored in DB but not in Kafka.

2. No retries / dead-letter topic  
   Projection worker logs errors but does not reroute failures.

3. No schema versioning  
   Production CQRS needs versioned events.

---

## Recommended production upgrades

- Outbox pattern publisher service
- Dead-letter topic (DLQ)
- Event versioning
- Replayable projections
- Update and delete commands

---

If you want, I’ll generate a **proper Outbox Pattern version** next (the real production CQRS approach).
