import pg from "pg";

export const commandPool = new pg.Pool({
    host: process.env.COMMAND_PGHOST,
    port: Number(process.env.COMMAND_PGPORT),
    user: process.env.COMMAND_PGUSER,
    password: process.env.COMMAND_PGPASSWORD,
    database: process.env.COMMAND_PGDATABASE,
});
