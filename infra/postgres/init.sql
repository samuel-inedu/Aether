-- Runs once on first container start (as superuser).
CREATE EXTENSION IF NOT EXISTS vector;
CREATE DATABASE aether_test OWNER aether;
\c aether_test
CREATE EXTENSION IF NOT EXISTS vector;
