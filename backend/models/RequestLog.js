const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RequestLog = sequelize.define('RequestLog', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  api_key_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'api_keys',
      key: 'id'
    },
    onUpdate: 'CASCADE',
    onDelete: 'SET NULL'
  },
  method: {
    type: DataTypes.STRING(10),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'HTTP method cannot be empty'
      },
      isIn: {
        args: [['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']],
        msg: 'Invalid HTTP method'
      }
    }
  },
  endpoint: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Endpoint cannot be empty'
      },
      len: {
        args: [1, 500],
        msg: 'Endpoint must be between 1 and 500 characters'
      }
    }
  },
  status: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: {
        msg: 'Status must be an integer'
      },
      min: {
        args: [100],
        msg: 'Status must be a valid HTTP status code (100-599)'
      },
      max: {
        args: [599],
        msg: 'Status must be a valid HTTP status code (100-599)'
      }
    }
  },
  latency_ms: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: {
        msg: 'Latency must be an integer'
      },
      min: {
        args: [0],
        msg: 'Latency cannot be negative'
      }
    }
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  request_body: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  response_body: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'request_logs',
  timestamps: false,
  indexes: [
    {
      fields: ['timestamp']
    },
    {
      fields: ['endpoint']
    },
    {
      fields: ['status']
    },
    {
      fields: ['api_key_id']
    }
  ]
});

module.exports = RequestLog;