-- URL Shortener Database Schema
-- Run against PostgreSQL to initialize the database

-- Create the database (run as superuser if needed)
-- CREATE DATABASE url_shortener;

-- Users table (for Auth Service)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    name            VARCHAR(255),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- URLs table (for Write/Read Services)
CREATE TABLE IF NOT EXISTS urls (
    id              BIGINT PRIMARY KEY,
    short_code      VARCHAR(11) UNIQUE NOT NULL,
    long_url        TEXT NOT NULL,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    click_count     BIGINT NOT NULL DEFAULT 0,
    qr_click_count  BIGINT NOT NULL DEFAULT 0,
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    platform        VARCHAR(50),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMP,
    deleted         BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls(short_code);
CREATE INDEX IF NOT EXISTS idx_urls_user_id ON urls(user_id);
CREATE INDEX IF NOT EXISTS idx_urls_user_id_deleted ON urls(user_id, deleted);
