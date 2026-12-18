-- Runs once on first container start (as superuser).
CREATE EXTENSION IF NOT EXISTS vector;
CREATE DATABASE aether_test OWNER aether;
\c aether_test
CREATE EXTENSION IF NOT EXISTS vector;
\c postgres
CREATE DATABASE aether_e2e OWNER aether;
\c aether_e2e
CREATE EXTENSION IF NOT EXISTS vector;
