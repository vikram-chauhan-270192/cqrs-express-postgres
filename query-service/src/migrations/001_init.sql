CREATE TABLE IF NOT EXISTS users_read_model (
                                                id UUID PRIMARY KEY,
                                                name TEXT NOT NULL,
                                                email TEXT NOT NULL,
                                                created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
