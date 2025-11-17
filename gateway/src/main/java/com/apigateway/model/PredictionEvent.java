package com.apigateway.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public class PredictionEvent {
    
    @JsonProperty("window_start")
    private String windowStart;
    
    @JsonProperty("window_end")
    private String windowEnd;
    
    private String service;
    
    @JsonProperty("predicted_rps")
    private double predictedRps;
    
    private double confidence;
    
    @JsonProperty("scale_flag")
    private boolean scaleFlag;
    
    @JsonProperty("new_rate_limit")
    private Integer newRateLimit;

    // Default constructor
    public PredictionEvent() {}

    // Getters and Setters
    public String getWindowStart() {
        return windowStart;
    }

    public void setWindowStart(String windowStart) {
        this.windowStart = windowStart;
    }

    public String getWindowEnd() {
        return windowEnd;
    }

    public void setWindowEnd(String windowEnd) {
        this.windowEnd = windowEnd;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public double getPredictedRps() {
        return predictedRps;
    }

    public void setPredictedRps(double predictedRps) {
        this.predictedRps = predictedRps;
    }

    public double getConfidence() {
        return confidence;
    }

    public void setConfidence(double confidence) {
        this.confidence = confidence;
    }

    public boolean isScaleFlag() {
        return scaleFlag;
    }

    public void setScaleFlag(boolean scaleFlag) {
        this.scaleFlag = scaleFlag;
    }

    public Integer getNewRateLimit() {
        return newRateLimit;
    }

    public void setNewRateLimit(Integer newRateLimit) {
        this.newRateLimit = newRateLimit;
    }

    @Override
    public String toString() {
        return "PredictionEvent{" +
                "windowStart='" + windowStart + '\'' +
                ", windowEnd='" + windowEnd + '\'' +
                ", service='" + service + '\'' +
                ", predictedRps=" + predictedRps +
                ", confidence=" + confidence +
                ", scaleFlag=" + scaleFlag +
                ", newRateLimit=" + newRateLimit +
                '}';
    }
}
//</content>