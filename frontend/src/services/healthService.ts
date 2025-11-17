import { ServiceHealthStatus } from '../types'

interface HealthCheckResponse {
  status: 'UP' | 'DOWN' | 'OUT_OF_SERVICE';
  components?: {
    [key: string]: {
      status: 'UP' | 'DOWN';
      details?: any;
    };
  };
  details?: any;
}

interface ServiceConfig {
  name: string;
  url: string;
  expectedInstances: number;
}

class HealthService {
  private services: ServiceConfig[] = [
    { name: 'API Gateway', url: 'http://localhost:8080/actuator/health', expectedInstances: 1 },
    { name: 'User Service', url: 'http://localhost:8081/actuator/health', expectedInstances: 1 },
    { name: 'Product Service', url: 'http://localhost:8082/actuator/health', expectedInstances: 1 },
    { name: 'Order Service', url: 'http://localhost:8083/actuator/health', expectedInstances: 1 },
    { name: 'AI Prediction Service', url: 'http://localhost:8000/health', expectedInstances: 1 },
    { name: 'Redis Cache', url: 'http://localhost:8080/actuator/health', expectedInstances: 1 },
    { name: 'Kafka Message Queue', url: 'http://localhost:8080/actuator/health', expectedInstances: 1 },
  ]

  private healthHistory: Map<string, Array<{ timestamp: Date; isHealthy: boolean; responseTime: number }>> = new Map()
  private uptimeStartTimes: Map<string, Date> = new Map()

  constructor() {
    // Initialize uptime tracking
    this.services.forEach(service => {
      this.healthHistory.set(service.name, [])
      this.uptimeStartTimes.set(service.name, new Date())
    })
  }

  async checkServiceHealth(service: ServiceConfig): Promise<ServiceHealthStatus> {
    const startTime = Date.now()
    let status: 'healthy' | 'warning' | 'critical' = 'critical'
    let responseTime = 0

    try {
      const response = await fetch(service.url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(5000), // 5 second timeout
      })

      responseTime = Date.now() - startTime

      if (response.ok) {
        const healthData: HealthCheckResponse = await response.json()
        
        if (healthData.status === 'UP') {
          status = 'healthy'
        } else if (healthData.status === 'OUT_OF_SERVICE') {
          status = 'warning'
        } else {
          status = 'critical'
        }
      } else {
        status = 'critical'
        responseTime = Date.now() - startTime
      }
    } catch (error) {
      status = 'critical'
      responseTime = Date.now() - startTime
    }

    // Update health history
    const history = this.healthHistory.get(service.name) || []
    history.push({
      timestamp: new Date(),
      isHealthy: status === 'healthy',
      responseTime
    })

    // Keep only last 100 entries
    if (history.length > 100) {
      history.shift()
    }
    this.healthHistory.set(service.name, history)

    // Calculate uptime
    const uptime = this.calculateUptime(service.name)

    return {
      name: service.name,
      status,
      uptime,
      responseTime,
      instances: service.expectedInstances,
      lastChecked: new Date().toISOString()
    }
  }

  async checkAllServices(): Promise<ServiceHealthStatus[]> {
    try {
      // Use the consolidated health endpoint from the mock server
      const response = await fetch('http://localhost:8080/api/health/services', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(5000),
      })

      if (response.ok) {
        const data = await response.json()
        return data.services.map((service: any) => ({
          name: service.name,
          status: service.status === 'healthy' ? 'healthy' : 
                 service.status === 'warning' ? 'warning' : 'critical',
          uptime: service.uptime || 0,
          responseTime: service.responseTime || 0,
          instances: service.instances || 1,
          lastChecked: new Date().toISOString()
        }))
      }
    } catch (error) {
      console.error('Failed to fetch health services:', error)
    }

    // Fallback to individual service checks if consolidated endpoint fails
    const healthPromises = this.services.map(service => 
      this.checkServiceHealth(service).catch(error => {
        console.error(`Failed to check health for ${service.name}:`, error)
        return {
          name: service.name,
          status: 'critical' as const,
          uptime: 0,
          responseTime: 5000,
          instances: 0,
          lastChecked: new Date().toISOString()
        }
      })
    )

    return Promise.all(healthPromises)
  }

  private calculateUptime(serviceName: string): number {
    const history = this.healthHistory.get(serviceName) || []
    
    if (history.length === 0) return 0

    // Calculate uptime based on last 24 hours or available history
    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    
    const recentHistory = history.filter(entry => entry.timestamp >= oneDayAgo)
    
    if (recentHistory.length === 0) return 0

    const healthyCount = recentHistory.filter(entry => entry.isHealthy).length
    return (healthyCount / recentHistory.length) * 100
  }

  // Special handling for Redis and Kafka health checks through Gateway
  async checkRedisHealth(): Promise<ServiceHealthStatus> {
    try {
      const response = await fetch('http://localhost:8080/actuator/health', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(5000),
      })

      const startTime = Date.now()
      let status: 'healthy' | 'warning' | 'critical' = 'critical'
      let responseTime = 0

      if (response.ok) {
        const healthData: HealthCheckResponse = await response.json()
        responseTime = Date.now() - startTime

        // Check if Redis component is present and healthy
        const redisComponent = healthData.components?.redis
        if (redisComponent && redisComponent.status === 'UP') {
          status = 'healthy'
        } else if (redisComponent && redisComponent.status === 'DOWN') {
          status = 'critical'
        } else {
          status = 'warning' // Redis component not found
        }
      }

      return {
        name: 'Redis Cache',
        status,
        uptime: this.calculateUptime('Redis Cache'),
        responseTime,
        instances: 1,
        lastChecked: new Date().toISOString()
      }
    } catch (error) {
      return {
        name: 'Redis Cache',
        status: 'critical',
        uptime: 0,
        responseTime: 5000,
        instances: 0,
        lastChecked: new Date().toISOString()
      }
    }
  }

  async checkKafkaHealth(): Promise<ServiceHealthStatus> {
    try {
      const response = await fetch('http://localhost:8080/actuator/health', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(5000),
      })

      const startTime = Date.now()
      let status: 'healthy' | 'warning' | 'critical' = 'critical'
      let responseTime = 0

      if (response.ok) {
        const healthData: HealthCheckResponse = await response.json()
        responseTime = Date.now() - startTime

        // Check if Kafka component is present and healthy
        const kafkaComponent = healthData.components?.kafka
        if (kafkaComponent && kafkaComponent.status === 'UP') {
          status = 'healthy'
        } else if (kafkaComponent && kafkaComponent.status === 'DOWN') {
          status = 'critical'
        } else {
          status = 'warning' // Kafka component not found
        }
      }

      return {
        name: 'Kafka Message Queue',
        status,
        uptime: this.calculateUptime('Kafka Message Queue'),
        responseTime,
        instances: 1,
        lastChecked: new Date().toISOString()
      }
    } catch (error) {
      return {
        name: 'Kafka Message Queue',
        status: 'critical',
        uptime: 0,
        responseTime: 5000,
        instances: 0,
        lastChecked: new Date().toISOString()
      }
    }
  }
}

export const healthService = new HealthService()
export default healthService