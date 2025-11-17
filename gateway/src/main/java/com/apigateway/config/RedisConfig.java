package com.apigateway.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.ReactiveRedisConnectionFactory;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

@Configuration
public class RedisConfig {

    @Bean
    public ReactiveRedisTemplate<String, String> reactiveRedisTemplate(
            ReactiveRedisConnectionFactory connectionFactory) {
        
        RedisSerializationContext<String, String> serializationContext = 
            RedisSerializationContext.<String, String>newSerializationContext()
                .key(StringRedisSerializer.UTF_8)
                .value(StringRedisSerializer.UTF_8)
                .build();
        
        return new ReactiveRedisTemplate<>(connectionFactory, serializationContext);
    }

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }

    @Bean
    public DefaultRedisScript<Long> rateLimitScript() {
        DefaultRedisScript<Long> script = new DefaultRedisScript<>();
        script.setScriptText(getRateLimitLuaScript());
        script.setResultType(Long.class);
        return script;
    }

    private String getRateLimitLuaScript() {
        return """
            -- Token bucket rate limiting with Redis
            -- KEYS[1]: rate limit key (e.g., "rate:user:123" or "rate:ip:192.168.1.1")
            -- ARGV[1]: capacity (max tokens)
            -- ARGV[2]: refill_rate_per_second
            -- ARGV[3]: current_time_ms
            -- ARGV[4]: requested_tokens (usually 1)
            
            local key = KEYS[1]
            local capacity = tonumber(ARGV[1])
            local refill_rate = tonumber(ARGV[2])
            local current_time = tonumber(ARGV[3])
            local requested = tonumber(ARGV[4])
            
            -- Get current bucket state
            local bucket = redis.call('HMGET', key, 'tokens', 'last_refill_ts')
            local tokens = tonumber(bucket[1])
            local last_refill_ts = tonumber(bucket[2])
            
            -- Initialize bucket if it doesn't exist
            if tokens == nil then
                tokens = capacity
                last_refill_ts = current_time
            end
            
            -- Calculate tokens to add based on time elapsed
            local time_elapsed_sec = (current_time - last_refill_ts) / 1000.0
            local tokens_to_add = math.floor(time_elapsed_sec * refill_rate)
            
            -- Add tokens but don't exceed capacity
            tokens = math.min(capacity, tokens + tokens_to_add)
            
            -- Check if we have enough tokens
            if tokens >= requested then
                -- Consume tokens
                tokens = tokens - requested
                
                -- Update bucket state
                redis.call('HMSET', key, 
                    'tokens', tokens,
                    'last_refill_ts', current_time,
                    'capacity', capacity,
                    'refill_rate_per_sec', refill_rate)
                
                -- Set expiration (2x the time to fill bucket completely)
                local expire_seconds = math.ceil((capacity / refill_rate) * 2)
                redis.call('EXPIRE', key, expire_seconds)
                
                -- Return remaining tokens (success)
                return tokens
            else
                -- Update timestamp even if request is denied
                redis.call('HMSET', key,
                    'tokens', tokens,
                    'last_refill_ts', current_time,
                    'capacity', capacity,
                    'refill_rate_per_sec', refill_rate)
                
                -- Set expiration
                local expire_seconds = math.ceil((capacity / refill_rate) * 2)
                redis.call('EXPIRE', key, expire_seconds)
                
                -- Return -1 to indicate rate limit exceeded
                return -1
            end
            """;
    }
}