import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, AlertTriangle, XCircle, Clock } from 'lucide-react';

const ServiceHealth: React.FC = () => {
  const services = [
    {
      name: 'API Gateway',
      status: 'Healthy',
      uptime: '99.8%',
      responseTime: '21ms',
      lastCheck: '2 minutes ago',
      instances: 4,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'User Service',
      status: 'Healthy',
      uptime: '99.5%',
      responseTime: '40ms',
      lastCheck: '2 minutes ago',
      instances: 2,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Product Service',
      status: 'Healthy',
      uptime: '99.9%',
      responseTime: '21ms',
      lastCheck: '4 minutes ago',
      instances: 4,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Order Service',
      status: 'Healthy',
      uptime: '98.7%',
      responseTime: '26ms',
      lastCheck: '2 minutes ago',
      instances: 2,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'ML Prediction Service',
      status: 'Healthy',
      uptime: '99.2%',
      responseTime: '65ms',
      lastCheck: '1 instance ago',
      instances: 1,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Redis Cache',
      status: 'Healthy',
      uptime: '99.95%',
      responseTime: '3ms',
      lastCheck: '1 instance ago',
      instances: 1,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Kafka Message Queue',
      status: 'Healthy',
      uptime: '99.7%',
      responseTime: '7ms',
      lastCheck: '3 instances ago',
      instances: 3,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
    },
  ];

  const healthStats = [
    { label: 'Healthy Services', value: '7', color: 'text-green-600' },
    { label: 'Warning', value: '0', color: 'text-yellow-600' },
    { label: 'Critical', value: '0', color: 'text-red-600' },
    { label: 'Avg Uptime', value: '99.5%', color: 'text-blue-600' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Service Health</h1>
        <p className="mt-1 text-sm text-gray-500">
          Monitor the health and performance of all microservices
        </p>
      </div>

      {/* Health Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {healthStats.map((stat, index) => (
          <div key={index} className="bg-white shadow rounded-lg p-6 text-center">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-sm text-gray-600">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service, index) => (
          <motion.div
            key={service.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`${service.bgColor} border border-gray-200 rounded-lg p-6`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <service.icon className={`h-6 w-6 ${service.color} mr-2`} />
                <h3 className="text-lg font-medium text-gray-900">{service.name}</h3>
              </div>
              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                service.status === 'Healthy' ? 'bg-green-100 text-green-800' :
                service.status === 'Warning' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {service.status}
              </span>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <span className={`text-sm font-medium ${service.color}`}>{service.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Uptime</span>
                <span className="text-sm font-medium text-gray-900">{service.uptime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Response</span>
                <span className="text-sm font-medium text-gray-900">{service.responseTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Instances</span>
                <span className="text-sm font-medium text-gray-900">{service.instances}</span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center text-xs text-gray-500">
                <Clock className="h-3 w-3 mr-1" />
                Last checked {service.lastCheck}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* System Overview */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">System Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">✓</div>
            <div className="text-sm text-gray-600">All Systems Operational</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">24/7</div>
            <div className="text-sm text-gray-600">Continuous Monitoring</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">∞</div>
            <div className="text-sm text-gray-600">Auto-scaling Enabled</div>
          </div>
        </div>
      </div>

      {/* Recent Health Events */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Health Events</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {[
              { time: '5 minutes ago', event: 'All services health check completed', type: 'success', service: 'System' },
              { time: '1 hour ago', event: 'Redis Cache instance restarted successfully', type: 'info', service: 'Redis Cache' },
              { time: '3 hours ago', event: 'Product Service scaled up to 4 instances', type: 'info', service: 'Product Service' },
              { time: '6 hours ago', event: 'Scheduled maintenance completed', type: 'success', service: 'System' },
            ].map((event, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  event.type === 'success' ? 'bg-green-500' :
                  event.type === 'info' ? 'bg-blue-500' :
                  event.type === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{event.event}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <p className="text-xs text-gray-500">{event.time}</p>
                    <span className="text-xs text-gray-400">•</span>
                    <p className="text-xs text-gray-500">{event.service}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ServiceHealth;