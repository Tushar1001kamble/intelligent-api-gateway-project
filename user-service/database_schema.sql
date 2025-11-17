-- =====================================================
-- User Service - PostgreSQL Database Schema
-- =====================================================

-- Create database if it doesn't exist
-- Note: This needs to be run as a superuser or with createdb privileges
-- CREATE DATABASE userdb WITH ENCODING 'UTF8' LC_COLLATE='en_US.UTF-8' LC_CTYPE='en_US.UTF-8';

-- Connect to the userdb database
-- \c userdb;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    role VARCHAR(20) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_username_length CHECK (LENGTH(username) >= 3 AND LENGTH(username) <= 50),
    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_role_values CHECK (role IN ('USER', 'ADMIN'))
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123)
-- BCrypt hash for 'admin123' with strength 12
INSERT INTO users (username, email, password_hash, first_name, last_name, role) 
VALUES (
    'admin', 
    'admin@apigateway.com', 
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfBPd.LhqeqUBIu', 
    'Admin', 
    'User', 
    'ADMIN'
) ON CONFLICT (username) DO NOTHING;

-- Insert demo user (password: demo123)
-- BCrypt hash for 'demo123' with strength 12
INSERT INTO users (username, email, password_hash, first_name, last_name, role) 
VALUES (
    'demo', 
    'demo@apigateway.com', 
    '$2a$12$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 
    'Demo', 
    'User', 
    'USER'
) ON CONFLICT (username) DO NOTHING;

-- Verify the schema
SELECT 'Users table created successfully' as status;
SELECT COUNT(*) as user_count FROM users;