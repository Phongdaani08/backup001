-- Runs frontend/database/schema.sql (mounted separately, outside
-- /docker-entrypoint-initdb.d so it isn't also auto-executed against the
-- default database) against the genbi database created in 01-create-genbi-db.sql.
\c genbi
\i /frontend-schema.sql

-- schema.sql runs as the connecting superuser (postgres), not genbi, so
-- genbi needs explicit privileges on everything it created.
GRANT USAGE, CREATE ON SCHEMA public TO genbi;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO genbi;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO genbi;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO genbi;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO genbi;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO genbi;
