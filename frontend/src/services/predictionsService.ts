import { PredictionData } from '../types'

export interface PredictionMetrics {
  bufferSize: number
  predictionsCount: number
  kafkaConnected: boolean
  mlEnabled: boolean
  servicesTracked: string[]
  timestamp: string
}

export interface ModelStatus {
  [service: string]: {
    service: string
    lstm_trained: boolean
    prophet_trained: boolean
    last_training: string | null
    training_status: Record<string, any>
  }
}

export interface ServicePrediction {
  service: string
  prediction: PredictionData
  timestamp: string
}

export interface PredictionHistory {
  service: string
  predictions: Array<{
    timestamp: string
    predicted_rps: number
    confidence: number
    actual_rps?: number
    accuracy?: number
  }>
}

export interface RateLimitAdjustmentHistory {
  service: string
  adjustments: Array<{
    timestamp: string
    old_limit: number
    new_limit: number
    predicted_rps: number
    confidence: number
    effectiveness?: number
  }>
}

class PredictionsService {
  private baseUrl = 'http://localhost:8000'

  async getLatestPredictions(): Promise<{ predictions: Record<string, PredictionData>; timestamp: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/predictions/latest`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch latest predictions: ${response.statusText}`)
      }

      const data = await response.json()
      
      // Convert snake_case to camelCase for frontend consistency
      const predictions: Record<string, PredictionData> = {}
      for (const [service, prediction] of Object.entries(data.predictions)) {
        const pred = prediction as any
        predictions[service] = {
          windowStart: pred.window_start,
          windowEnd: pred.window_end,
          service: pred.service,
          predictedRps: pred.predicted_rps,
          confidence: pred.confidence,
          scaleFlag: pred.scale_flag,
          newRateLimit: pred.new_rate_limit
        }
      }

      return {
        predictions,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error fetching latest predictions:', error)
      throw error
    }
  }

  async getServicePrediction(service: string): Promise<ServicePrediction> {
    try {
      const response = await fetch(`${this.baseUrl}/predictions/${service}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch prediction for ${service}: ${response.statusText}`)
      }

      const data = await response.json()
      const pred = data.prediction
      
      return {
        service: data.service,
        prediction: {
          windowStart: pred.window_start,
          windowEnd: pred.window_end,
          service: pred.service,
          predictedRps: pred.predicted_rps,
          confidence: pred.confidence,
          scaleFlag: pred.scale_flag,
          newRateLimit: pred.new_rate_limit
        },
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error(`Error fetching prediction for ${service}:`, error)
      throw error
    }
  }

  async getPredictionMetrics(): Promise<PredictionMetrics> {
    try {
      const response = await fetch(`${this.baseUrl}/metrics`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch prediction metrics: ${response.statusText}`)
      }

      const data = await response.json()
      
      return {
        bufferSize: data.buffer_size,
        predictionsCount: data.predictions_count,
        kafkaConnected: data.kafka_connected,
        mlEnabled: data.ml_enabled,
        servicesTracked: data.services_tracked,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error fetching prediction metrics:', error)
      throw error
    }
  }

  async getModelStatus(): Promise<{ modelStatus: ModelStatus; timestamp: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/models/status`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch model status: ${response.statusText}`)
      }

      const data = await response.json()
      
      return {
        modelStatus: data.model_status,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error fetching model status:', error)
      throw error
    }
  }

  async trainModelsForService(service: string): Promise<{ message: string; timestamp: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/models/train/${service}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to train models for ${service}: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error(`Error training models for ${service}:`, error)
      throw error
    }
  }

  async retrainAllModels(): Promise<{ message: string; servicesWithData: string[]; timestamp: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/predictions/retrain`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to retrain models: ${response.statusText}`)
      }

      const data = await response.json()
      
      return {
        message: data.message,
        servicesWithData: data.services_with_data,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error retraining models:', error)
      throw error
    }
  }

  async configureMl(enabled: boolean): Promise<{ mlEnabled: boolean; message: string; timestamp: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/config/ml?enabled=${enabled}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to configure ML: ${response.statusText}`)
      }

      const data = await response.json()
      
      return {
        mlEnabled: data.ml_enabled,
        message: data.message,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error configuring ML:', error)
      throw error
    }
  }

  // Mock methods for rate limit adjustment history (would need backend implementation)
  async getRateLimitAdjustmentHistory(): Promise<RateLimitAdjustmentHistory[]> {
    // This would typically come from the gateway service
    // For now, return mock data based on current predictions
    try {
      const { predictions } = await this.getLatestPredictions()
      
      return Object.keys(predictions).map(service => ({
        service,
        adjustments: [
          {
            timestamp: new Date(Date.now() - 300000).toISOString(),
            old_limit: 120,
            new_limit: predictions[service].newRateLimit || 150,
            predicted_rps: predictions[service].predictedRps,
            confidence: predictions[service].confidence,
            effectiveness: 0.85
          },
          {
            timestamp: new Date(Date.now() - 600000).toISOString(),
            old_limit: 100,
            new_limit: 120,
            predicted_rps: predictions[service].predictedRps * 0.8,
            confidence: predictions[service].confidence * 0.9,
            effectiveness: 0.92
          }
        ]
      }))
    } catch (error) {
      console.error('Error fetching rate limit adjustment history:', error)
      return []
    }
  }

  // Mock method for prediction accuracy history
  async getPredictionHistory(): Promise<PredictionHistory[]> {
    try {
      const { predictions } = await this.getLatestPredictions()
      
      return Object.keys(predictions).map(service => ({
        service,
        predictions: Array.from({ length: 10 }, (_, i) => ({
          timestamp: new Date(Date.now() - (i * 300000)).toISOString(),
          predicted_rps: predictions[service].predictedRps * (0.8 + Math.random() * 0.4),
          confidence: predictions[service].confidence * (0.9 + Math.random() * 0.2),
          actual_rps: predictions[service].predictedRps * (0.85 + Math.random() * 0.3),
          accuracy: 0.75 + Math.random() * 0.2
        })).reverse()
      }))
    } catch (error) {
      console.error('Error fetching prediction history:', error)
      return []
    }
  }
}

export const predictionsService = new PredictionsService()
export default predictionsService