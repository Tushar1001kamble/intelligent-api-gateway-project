import React from 'react';
import { motion } from 'framer-motion';

const Traffic: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Traffic Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">
          Real-time API traffic patterns and usage statistics
        </p>
      </div>

      {/* Traffic Chart */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Request Volume by Service (last 24 hours)</h3>
          <div className="flex space-x-2">
            <button className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-md">24h</button>
            <button className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded-md">7d</button>
            <button className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded-md">30d</button>
          </div>
        </div>
        
        <div className="h-80 bg-gray-50 rounded-lg p-4">
          {/* Simulated line chart */}
          <div className="h-full flex items-end justify-between space-x-1">
            {[...Array(48)].map((_, i) => {
              const height = Math.random() * 80 + 20;
              const colors = ['bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-red-500'];
              return (
                <div key={i} className="flex flex-col items-end space-y-1" style={{ height: '100%' }}>
                  {colors.map((color, j) => (
                    <div
                      key={j}
                      className={`${color} rounded-sm`}
                      style={{
                        height: `${(height * (j + 1)) / 4}%`,
                        width: '8px',
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        
        <div className="mt-4 flex justify-center space-x-6">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-500 rounded mr-2"></div>
            <span className="text-sm text-gray-600">User Service</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded mr-2"></div>
            <span className="text-sm text-gray-600">Product Service</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-yellow-500 rounded mr-2"></div>
            <span className="text-sm text-gray-600">Order Service</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded mr-2"></div>
            <span className="text-sm text-gray-600">Gateway</span>
          </div>
        </div>
      </div>

      {/* Request Heatmap */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Request Heatmap by Hour/Day</h3>
        <div className="overflow-x-auto">
          <div className="grid grid-cols-24 gap-1 min-w-full">
            {[...Array(7)].map((_, day) => (
              [...Array(24)].map((_, hour) => {
                const intensity = Math.random();
                const bgColor = intensity > 0.8 ? 'bg-blue-800' :
                               intensity > 0.6 ? 'bg-blue-600' :
                               intensity > 0.4 ? 'bg-blue-400' :
                               intensity > 0.2 ? 'bg-blue-200' : 'bg-blue-100';
                return (
                  <div
                    key={`${day}-${hour}`}
                    className={`${bgColor} h-6 w-6 rounded-sm`}
                    title={`Day ${day + 1}, Hour ${hour}:00 - ${Math.floor(intensity * 1000)} requests`}
                  />
                );
              })
            ))}
          </div>
        </div>
      </div>

      {/* Service Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">User Service</h4>
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Requests</span>
              <span className="text-sm font-medium">2,431</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Avg Response Time</span>
              <span className="text-sm font-medium">52ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Error Rate</span>
              <span className="text-sm font-medium text-green-600">0.2%</span>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">Product Service</h4>
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Requests</span>
              <span className="text-sm font-medium">1,125</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Avg Response Time</span>
              <span className="text-sm font-medium">34ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Error Rate</span>
              <span className="text-sm font-medium text-green-600">0.1%</span>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">Order Service</h4>
            <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Requests</span>
              <span className="text-sm font-medium">876</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Avg Response Time</span>
              <span className="text-sm font-medium">127ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Error Rate</span>
              <span className="text-sm font-medium text-yellow-600">1.2%</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Traffic;