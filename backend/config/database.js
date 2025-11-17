const { Sequelize } = require('sequelize');
const winston = require('winston');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Database configuration
let sequelize;

if (process.env.NODE_ENV === 'test') {
  // Use SQLite for testing only
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    define: {
      timestamps: true,
      underscored: false,
      freezeTableName: true
    }
  });
} else if (process.env.NODE_ENV === 'development' && !process.env.DB_PASSWORD) {
  // Use SQLite for development if no MySQL password is set
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './database.sqlite',
    logging: (msg) => {
      if (global.logger) {
        global.logger.debug(msg);
      }
    },
    define: {
      timestamps: true,
      underscored: false,
      freezeTableName: true
    }
  });
} else {
  // Use MySQL for development and production
  const sequelizeConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: (msg) => {
      if (global.logger) {
        global.logger.debug(msg);
      } else {
        console.log(msg);
      }
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      timestamps: true,
      underscored: false,
      freezeTableName: true
    },
    timezone: '+00:00'
  };

  sequelize = new Sequelize(
    process.env.DB_NAME || 'api_manager_db',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    sequelizeConfig
  );
}

// Test database connection
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    return true;
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    return false;
  }
}

module.exports = {
  sequelize,
  testConnection
};