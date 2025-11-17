-- Insert default admin user (password: admin123)
-- BCrypt hash for 'admin123' with strength 12
INSERT INTO users (username, email, password_hash, first_name, last_name, role, created_at, updated_at) 
VALUES (
    'admin', 
    'admin@gmail.com', 
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfBPd.LhqeqUBIu', 
    'Admin', 
    'User', 
    'ADMIN',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Insert demo user (password: demo123)
-- BCrypt hash for 'demo123' with strength 12
INSERT INTO users (username, email, password_hash, first_name, last_name, role, created_at, updated_at) 
VALUES (
    'demo', 
    'demo@apigateway.com', 
    '$2a$12$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 
    'Demo', 
    'User', 
    'USER',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);