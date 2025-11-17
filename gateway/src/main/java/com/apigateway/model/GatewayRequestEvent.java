package com.apigateway.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public class GatewayRequestEvent {
    
    private String timestamp;
    
    @JsonProperty("request_id")
    private String requestId;
    
    private String ip;
    
    @JsonProperty("user_id")
    private String userId;
    
    private String route;
    
    private String method;
    
    private int status;
    
    @JsonProperty("latency_ms")
    private long latencyMs;
    
    @JsonProperty("user_agent")
    private String userAgent;

    // Default constructor
    public GatewayRequestEvent() {}

    // Getters and Setters
    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public String getRequestId() {
        return requestId;
    }

    public void setRequestId(String requestId) {
        this.requestId = requestId;
    }

    public String getIp() {
        return ip;
    }

    public void setIp(String ip) {
        this.ip = ip;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getRoute() {
        return route;
    }

    public void setRoute(String route) {
        this.route = route;
    }

    public String getMethod() {
        return method;
    }

    public void setMethod(String method) {
        this.method = method;
    }

    public int getStatus() {
        return status;
    }

    public void setStatus(int status) {
        this.status = status;
    }

    public long getLatencyMs() {
        return latencyMs;
    }

    public void setLatencyMs(long latencyMs) {
        this.latencyMs = latencyMs;
    }

    public String getUserAgent() {
        return userAgent;
    }

    public void setUserAgent(String userAgent) {
        this.userAgent = userAgent;
    }

    @Override
    public String toString() {
        return "GatewayRequestEvent{" +
                "timestamp='" + timestamp + '\'' +
                ", requestId='" + requestId + '\'' +
                ", ip='" + ip + '\'' +
                ", userId='" + userId + '\'' +
                ", route='" + route + '\'' +
                ", method='" + method + '\'' +
                ", status=" + status +
                ", latencyMs=" + latencyMs +
                ", userAgent='" + userAgent + '\'' +
                '}';
    }
}