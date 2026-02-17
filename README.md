# CQRS with Express.js + PostgreSQL + Kafka (Confluent KRaft) — Dockerized

This project demonstrates a complete working CQRS architecture using:

- **Express.js (Node.js)**
- **PostgreSQL** (2 separate databases)
- **Kafka** (Confluent Kafka in **KRaft mode**, no Zookeeper)
- **Projection Worker** (Kafka consumer that builds the read model)
- **Docker + Docker Compose** for local setup

---

## ⭐ What you will learn

This repository teaches you:

1. What CQRS is (Command vs Query separation)
2. How to maintain **two different databases**
3. How to publish events into Kafka from the command side
4. How to consume events from Kafka and update a read model
5. How eventual consistency works in CQRS
6. How to run everything locally using Docker Compose
7. How to structure services cleanly

---

## 🧠 CQRS Pattern (High-Level Explanation)

CQRS stands for:

> **Command Query Responsibility Segregation**

Meaning:

### ✅ Commands (Write side)
- Responsible for changing state
- Contains business rules and validations
- Example:
    - `POST /commands/users`

### ✅ Queries (Read side)
- Responsible for fetching data
- Optimized for read performance
- Example:
    - `GET /queries/users`

---

## 🏗️ Architecture (This Project)

We run **5 containers**:

### 1. `command-db` (Postgres)
Stores:
- Write model tables (`users`)
- Event audit table (`events`)

### 2. `query-db` (Postgres)
Stores:
- Read model tables (`users_read_model`)

### 3. `kafka` (Confluent Kafka KRaft)
Stores:
- Event stream topic: `user-events`

### 4. `command-service` (Express API)
- Accepts commands
- Writes to command DB
- Publishes event to Kafka

### 5. `query-service` (Express API)
- Reads from query DB only

### 6. `projection-worker` (Node Worker)
- Kafka consumer
- Builds the query DB read model

---

## 📌 Data Flow (How it works)

### Step 1: Create user (Command side)
Client calls:

