import React from 'react';
import { motion } from 'framer-motion';

const RateLimiting: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Rate Limiting</h1>
        <p className="mt-1 text-sm text-gray-500">
          Configure and monitor API rate limits and security policies
        </p>
      </div>

      {/* Rate Limit Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Global Rate Limit */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Global Rate Limit</h3>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-sm text-gray-600">Active</span>
            </div>
          </div>
          
          <div className="flex items-center justify-center mb-6">
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="2"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  strokeDasharray="84, 100"
                  strokeDashoffset="0"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">840</span>
                <span className="text-xs text-gray-500">Requests/Minute</span>
              </div>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-gray-600">Current Usage</p>
            <p className="text-lg font-semibold text-gray-900">840 / 1000</p>
          </div>
        </div>

        {/* Per User Rate Limit */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Per User Rate Limit</h3>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-sm text-gray-600">Active</span>
            </div>
          </div>
          
          <div className="flex items-center justify-center mb-6">
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="2"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeDasharray="42, 100"
                  strokeDashoffset="0"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">42</span>
                <span className="text-xs text-gray-500">Avg/User/Min</span>
              </div>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-gray-600">Average Usage</p>
            <p className="text-lg font-semibold text-gray-900">42 / 100</p>
          </div>
        </div>
      </div>

      {/* Rate Limiting Configuration */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Rate Limiting Configuration</h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Global Rate Limit</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value="1000"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-500">req/min</span>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Per User Limit</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value="100"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-500">req/min</span>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Burst Limit</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value="50"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-500">req/sec</span>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end">
            <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
              Update Limits
            </button>
          </div>
        </div>
      </div>

      {/* Throttled Requests Over Time */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Throttled Requests Over Time</h3>
        <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <div className="w-full h-48 bg-gradient-to-r from-blue-100 to-blue-200 rounded-lg mb-4 flex items-end justify-around p-4">
              {[...Array(24)].map((_, i) => (
                <div
                  key={i}
                  className="bg-blue-500 rounded-t"
                  style={{
                    height: `${Math.random() * 80 + 20}%`,
                    width: '3%',
                  }}
                />
              ))}
            </div>
            <p className="text-sm text-gray-500">Last 24 hours</p>
          </div>
        </div>
      </div>

      {/* Rate Limiting Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white shadow rounded-lg p-6 text-center">
          <div className="text-2xl font-bold text-blue-600">98.5%</div>
          <div className="text-sm text-gray-600">Success Rate</div>
        </div>
        
        <div className="bg-white shadow rounded-lg p-6 text-center">
          <div className="text-2xl font-bold text-red-600">1.5%</div>
          <div className="text-sm text-gray-600">Throttled Rate</div>
        </div>
        
        <div className="bg-white shadow rounded-lg p-6 text-center">
          <div className="text-2xl font-bold text-green-600">125ms</div>
          <div className="text-sm text-gray-600">Avg Response Time</div>
        </div>
        
        <div className="bg-white shadow rounded-lg p-6 text-center">
          <div className="text-2xl font-bold text-purple-600">2,441</div>
          <div className="text-sm text-gray-600">Total Requests</div>
        </div>
      </div>
    </motion.div>
  );
};

export default RateLimiting;