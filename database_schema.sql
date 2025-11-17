-- =====================================================
-- API Manager Dashboard - MySQL Database Schema
-- =====================================================
-- This SQL file creates the complete database structure
-- for the API Manager Dashboard application using MySQL
-- =====================================================

-- Set character set and collation
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS api_manager_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE api_manager_db;

-- Drop existing tables if they exist (in correct order to handle foreign keys)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS external_api_logs;
DROP TABLE IF EXISTS external_apis;
DROP TABLE IF EXISTS request_logs;
DROP TABLE IF EXISTS api_keys;
DROP TABLE IF EXISTS rate_limit_rules;
DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS service_health;
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- Table: api_keys
-- Purpose: Store API keys for client authentication and rate limiting
-- =====================================================
CREATE TABLE api_keys (
    id INT AUTO_INCREMENT PRIMARY KEY,
    api_key VARCHAR(255) NOT NULL UNIQUE,
    client_name VARCHAR(255) NOT NULL,
    rate_limit INT NOT NULL DEFAULT 1000,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_api_key_length CHECK (CHAR_LENGTH(api_key) >= 32 AND CHAR_LENGTH(api_key) <= 255),
    CONSTRAINT chk_client_name_length CHECK (CHAR_LENGTH(client_name) >= 1 AND CHAR_LENGTH(client_name) <= 255),
    CONSTRAINT chk_rate_limit_range CHECK (rate_limit >= 1 AND rate_limit <= 1000000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for api_keys
CREATE UNIQUE INDEX idx_api_keys_api_key ON api_keys(api_key);
CREATE INDEX idx_api_keys_client_name ON api_keys(client_name);
CREATE INDEX idx_api_keys_created_at ON api_keys(created_at);

-- =====================================================
-- Table: request_logs
-- Purpose: Log all API requests for monitoring and analytics
-- =====================================================
CREATE TABLE request_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    api_key_id INT,
    method VARCHAR(10) NOT NULL,
    endpoint VARCHAR(500) NOT NULL,
    status INT NOT NULL,
    latency_ms INT NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    request_body LONGTEXT,
    response_body LONGTEXT,
    
    -- Foreign key constraint
    CONSTRAINT fk_request_logs_api_key FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE SET NULL ON UPDATE CASCADE,
    
    -- Constraints
    CONSTRAINT chk_method CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS')),
    CONSTRAINT chk_endpoint_length CHECK (CHAR_LENGTH(endpoint) >= 1 AND CHAR_LENGTH(endpoint) <= 500),
    CONSTRAINT chk_status_range CHECK (status >= 100 AND status <= 599),
    CONSTRAINT chk_latency_positive CHECK (latency_ms >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for request_logs
CREATE INDEX idx_request_logs_api_key_id ON request_logs(api_key_id);
CREATE INDEX idx_request_logs_timestamp ON request_logs(timestamp);
CREATE INDEX idx_request_logs_endpoint ON request_logs(endpoint);
CREATE INDEX idx_request_logs_status ON request_logs(status);
CREATE INDEX idx_request_logs_method ON request_logs(method);

-- =====================================================
-- Table: rate_limit_rules
-- Purpose: Define rate limiting rules for different API endpoints
-- =====================================================
CREATE TABLE rate_limit_rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    path VARCHAR(500) NOT NULL,
    limit_per_second INT NOT NULL,
    burst_capacity INT NOT NULL,
    per_user BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_path_length CHECK (CHAR_LENGTH(path) >= 1 AND CHAR_LENGTH(path) <= 500),
    CONSTRAINT chk_limit_range CHECK (limit_per_second >= 1 AND limit_per_second <= 10000),
    CONSTRAINT chk_burst_range CHECK (burst_capacity >= 1 AND burst_capacity <= 100000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for rate_limit_rules
CREATE INDEX idx_rate_limit_rules_path ON rate_limit_rules(path);
CREATE INDEX idx_rate_limit_rules_active ON rate_limit_rules(active);
CREATE INDEX idx_rate_limit_rules_per_user ON rate_limit_rules(per_user);

-- =====================================================
-- Table: alerts
-- Purpose: Store system alerts and notifications
-- =====================================================
CREATE TABLE alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('error_rate', 'latency_spike', 'traffic_spike', 'service_down') NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Constraints
    CONSTRAINT chk_message_length CHECK (CHAR_LENGTH(message) >= 1 AND CHAR_LENGTH(message) <= 1000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for alerts
CREATE INDEX idx_alerts_created_at ON alerts(created_at);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
CREATE INDEX idx_alerts_type ON alerts(type);

-- =====================================================
-- Table: service_health
-- Purpose: Monitor health status of various services
-- =====================================================
CREATE TABLE service_health (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(255) NOT NULL,
    status ENUM('up', 'down', 'warning') NOT NULL,
    uptime DECIMAL(5,2) NOT NULL,
    latency_avg INT NOT NULL,
    last_checked TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_service_name_length CHECK (CHAR_LENGTH(service_name) >= 1 AND CHAR_LENGTH(service_name) <= 255),
    CONSTRAINT chk_uptime_range CHECK (uptime >= 0.00 AND uptime <= 100.00),
    CONSTRAINT chk_latency_positive CHECK (latency_avg >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for service_health
CREATE INDEX idx_service_health_service_name ON service_health(service_name);
CREATE INDEX idx_service_health_last_checked ON service_health(last_checked);
CREATE INDEX idx_service_health_status ON service_health(status);

-- =====================================================
-- Table: external_apis
-- Purpose: Store configuration for external APIs being monitored
-- =====================================================
CREATE TABLE external_apis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    description TEXT,
    auth_type ENUM('none', 'api_key', 'bearer_token', 'basic_auth') NOT NULL DEFAULT 'none',
    auth_config JSON DEFAULT NULL,
    headers JSON DEFAULT NULL,
    timeout INT NOT NULL DEFAULT 10000,
    rate_limit INT NOT NULL DEFAULT 60,
    status ENUM('active', 'inactive', 'error', 'unknown') NOT NULL DEFAULT 'unknown',
    last_error TEXT,
    last_checked TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_name_length CHECK (CHAR_LENGTH(name) >= 1 AND CHAR_LENGTH(name) <= 255),
    CONSTRAINT chk_base_url_length CHECK (CHAR_LENGTH(base_url) >= 1 AND CHAR_LENGTH(base_url) <= 500),
    CONSTRAINT chk_timeout_range CHECK (timeout >= 1000 AND timeout <= 60000),
    CONSTRAINT chk_rate_limit_range CHECK (rate_limit >= 1 AND rate_limit <= 10000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for external_apis
CREATE INDEX idx_external_apis_name ON external_apis(name);
CREATE INDEX idx_external_apis_status ON external_apis(status);
CREATE INDEX idx_external_apis_created_at ON external_apis(created_at);
CREATE INDEX idx_external_apis_last_checked ON external_apis(last_checked);

-- =====================================================
-- Table: external_api_logs
-- Purpose: Log monitoring data for external APIs
-- =====================================================
CREATE TABLE external_api_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    external_api_id INT NOT NULL,
    method ENUM('GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS') NOT NULL DEFAULT 'GET',
    endpoint VARCHAR(500) NOT NULL,
    status_code INT,
    response_time INT NOT NULL DEFAULT 0,
    success BOOLEAN NOT NULL DEFAULT FALSE,
    error_message TEXT,
    request_headers JSON,
    response_headers JSON,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    CONSTRAINT fk_external_api_logs_external_api FOREIGN KEY (external_api_id) REFERENCES external_apis(id) ON DELETE CASCADE,
    
    -- Constraints
    CONSTRAINT chk_endpoint_length CHECK (CHAR_LENGTH(endpoint) >= 1 AND CHAR_LENGTH(endpoint) <= 500),
    CONSTRAINT chk_status_code_range CHECK (status_code IS NULL OR (status_code >= 100 AND status_code <= 599)),
    CONSTRAINT chk_response_time_positive CHECK (response_time >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for external_api_logs
CREATE INDEX idx_external_api_logs_external_api_id ON external_api_logs(external_api_id);
CREATE INDEX idx_external_api_logs_timestamp ON external_api_logs(timestamp);
CREATE INDEX idx_external_api_logs_success ON external_api_logs(success);
CREATE INDEX idx_external_api_logs_status_code ON external_api_logs(status_code);
CREATE INDEX idx_external_api_logs_created_at ON external_api_logs(created_at);

-- =====================================================
-- Triggers for automatic timestamp updates
-- =====================================================
-- Note: MySQL 5.6+ supports ON UPDATE CURRENT_TIMESTAMP in column definition
-- The external_apis table already has this defined, so no trigger needed

-- =====================================================
-- Sample Data (Optional - for testing)
-- =====================================================

-- Insert sample API keys
INSERT INTO api_keys (api_key, client_name, rate_limit) VALUES
('demo_key_12345678901234567890123456789012', 'Demo Client', 1000),
('test_key_98765432109876543210987654321098', 'Test Application', 500);

-- Insert sample rate limit rules
INSERT INTO rate_limit_rules (path, limit_per_second, burst_capacity, per_user, active) VALUES
('/api/*', 10, 50, 1, 1),
('/health', 100, 200, 0, 1),
('/metrics/*', 5, 25, 1, 1);

-- Insert sample external APIs
INSERT INTO external_apis (name, base_url, description, auth_type, timeout, rate_limit, status) VALUES
('JSONPlaceholder API', 'https://jsonplaceholder.typicode.com', 'Free fake REST API for testing and prototyping', 'none', 10000, 100, 'active'),
('HTTPBin Testing API', 'https://httpbin.org', 'HTTP request & response service for testing', 'none', 15000, 60, 'active'),
('GitHub API (Public)', 'https://api.github.com', 'GitHub REST API for public repositories', 'none', 10000, 60, 'active');

-- Insert sample service health records
INSERT INTO service_health (service_name, status, uptime, latency_avg, last_checked) VALUES
('API Gateway', 'up', 99.95, 45, CURRENT_TIMESTAMP),
('Database', 'up', 99.99, 12, CURRENT_TIMESTAMP),
('Cache Service', 'up', 99.87, 8, CURRENT_TIMESTAMP),
('External Monitor', 'up', 98.76, 156, CURRENT_TIMESTAMP);

-- =====================================================
-- Views for common queries
-- =====================================================

-- View: API performance summary
CREATE VIEW api_performance_summary AS
SELECT 
    ea.id,
    ea.name,
    ea.base_url,
    ea.status,
    COUNT(eal.id) as total_requests,
    ROUND(AVG(eal.response_time), 2) as avg_response_time,
    SUM(CASE WHEN eal.success = TRUE THEN 1 ELSE 0 END) as successful_requests,
    ROUND(
        (SUM(CASE WHEN eal.success = TRUE THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(eal.id), 0)), 2
    ) as success_rate,
    MAX(eal.timestamp) as last_request
FROM external_apis ea
LEFT JOIN external_api_logs eal ON ea.id = eal.external_api_id
GROUP BY ea.id, ea.name, ea.base_url, ea.status;

-- View: Recent API activity (last 24 hours)
CREATE VIEW recent_api_activity AS
SELECT 
    ea.name as api_name,
    eal.method,
    eal.endpoint,
    eal.status_code,
    eal.response_time,
    eal.success,
    eal.timestamp
FROM external_api_logs eal
JOIN external_apis ea ON eal.external_api_id = ea.id
WHERE eal.timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY eal.timestamp DESC;

-- View: System alerts summary
CREATE VIEW active_alerts AS
SELECT 
    type,
    COUNT(*) as alert_count,
    MAX(created_at) as latest_alert
FROM alerts 
WHERE resolved = FALSE
GROUP BY type
ORDER BY alert_count DESC;

-- =====================================================
-- Stored Procedures for maintenance
-- =====================================================

DELIMITER //

-- Procedure to clean old logs (older than 30 days)
CREATE PROCEDURE CleanOldLogs()
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    START TRANSACTION;
    
    DELETE FROM request_logs WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);
    DELETE FROM external_api_logs WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);
    
    COMMIT;
END //

-- Procedure to get API statistics
CREATE PROCEDURE GetApiStatistics(IN api_id INT)
BEGIN
    SELECT 
        ea.name,
        ea.base_url,
        ea.status,
        COUNT(eal.id) as total_requests,
        ROUND(AVG(eal.response_time), 2) as avg_response_time,
        SUM(CASE WHEN eal.success = TRUE THEN 1 ELSE 0 END) as successful_requests,
        ROUND((SUM(CASE WHEN eal.success = TRUE THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(eal.id), 0)), 2) as success_rate,
        MIN(eal.timestamp) as first_request,
        MAX(eal.timestamp) as last_request
    FROM external_apis ea
    LEFT JOIN external_api_logs eal ON ea.id = eal.external_api_id
    WHERE ea.id = api_id
    GROUP BY ea.id, ea.name, ea.base_url, ea.status;
END //

DELIMITER ;

-- =====================================================
-- Database optimization
-- =====================================================

-- Optimize tables for better performance
OPTIMIZE TABLE api_keys, request_logs, rate_limit_rules, alerts, service_health, external_apis, external_api_logs;

-- Analyze tables for query optimization
ANALYZE TABLE api_keys, request_logs, rate_limit_rules, alerts, service_health, external_apis, external_api_logs;

-- =====================================================
-- End of Schema
-- =====================================================

-- To verify the schema was created successfully, run:
-- SHOW TABLES;
-- 
-- To check table structures, run:
-- DESCRIBE table_name;
--
-- To run maintenance procedure:
-- CALL CleanOldLogs();
--
-- To get API statistics:
-- CALL GetApiStatistics(1);