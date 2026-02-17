import pg from "pg";

export const queryPool = new pg.Pool({
    host: process.env.QUERY_PGHOST,
    port: Number(process.env.QUERY_PGPORT),
    user: process.env.QUERY_PGUSER,
    password: process.env.QUERY_PGPASSWORD,
    database: process.env.QUERY_PGDATABASE,
});
