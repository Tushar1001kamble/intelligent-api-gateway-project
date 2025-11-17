# API Manager Backend

This is the backend API server for the Intelligent API Manager Dashboard, built with Express.js and MySQL.

## Features

- Express.js server with comprehensive middleware stack
- MySQL database integration using Sequelize ORM
- Structured error handling with detailed error responses
- Request logging with correlation IDs
- Health check endpoint for monitoring
- Security middleware (Helmet, CORS)
- Environment-based configuration
- Comprehensive test suite

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run setup script:**
   ```bash
   npm run setup
   ```
   This creates the logs directory and copies .env.example to .env

3. **Configure environment variables:**
   Edit the `.env` file with your database credentials:
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=api_manager_db
   DB_USER=your_username
   DB_PASSWORD=your_password
   ```

4. **Start the server:**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

## API Endpoints

### Health Check
- **GET** `/health` - Returns server health status and database connection status

### Error Handling
- All API routes return structured error responses
- Errors are logged with correlation IDs for debugging
- Different error types are handled appropriately (validation, database, HTTP errors)

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Project Structure

```
backend/
├── config/
│   └── database.js          # Database configuration
├── middleware/
│   ├── errorHandler.js      # Global error handling
│   └── requestLogger.js     # Request logging
├── scripts/
│   └── setup.js            # Environment setup
├── tests/
│   ├── setup.js            # Test configuration
│   └── server.test.js      # Server tests
├── logs/                   # Log files (created by setup)
├── server.js              # Main server file
└── package.json           # Dependencies and scripts
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment mode | development |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 3306 |
| `DB_NAME` | Database name | api_manager_db |
| `DB_USER` | Database username | root |
| `DB_PASSWORD` | Database password | (empty) |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `LOG_LEVEL` | Logging level | info |

## Next Steps

This foundation is ready for:
1. Database model definitions (Task 3)
2. API endpoint implementation (Task 4+)
3. Rate limiting system (Task 5)
4. Service health monitoring (Task 7)
5. API key management (Task 8)