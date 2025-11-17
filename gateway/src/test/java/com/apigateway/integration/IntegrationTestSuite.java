package com.apigateway.integration;

import org.junit.platform.suite.api.SelectClasses;
import org.junit.platform.suite.api.Suite;
import org.junit.platform.suite.api.SuiteDisplayName;

/**
 * Test suite for running all integration tests
 */
@Suite
@SuiteDisplayName("Comprehensive Integration Test Suite")
@SelectClasses({
    ComprehensiveIntegrationTest.class,
    LoadTestingIntegrationTest.class,
    PredictionIntegrationTest.class
})
public class IntegrationTestSuite {
    // This class serves as a test suite runner
    // Individual test classes are specified in @SelectClasses
}