-- Run this against the 'postgres' database as superuser to create the project database
-- psql -U postgres -f 000_create_database.sql

CREATE DATABASE dec_audit_manual
  ENCODING 'UTF8'
  LC_COLLATE 'en_US.UTF-8'
  LC_CTYPE 'en_US.UTF-8'
  TEMPLATE template0;

\connect dec_audit_manual

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
