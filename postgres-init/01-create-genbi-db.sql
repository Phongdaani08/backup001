-- frontend/'s auth database, hosted on the same Postgres instance as the
-- backend's text2sql database (kept as a separate logical database, not
-- merged tables, so the two apps' schemas can't collide).
CREATE USER genbi WITH PASSWORD 'password';
CREATE DATABASE genbi OWNER genbi;
