const express = require('express');
const ingestRoutes = require('./ingest');
const requestsRoutes = require('./requests');
const metricsRoutes = require('./metrics');
const errorsRoutes = require('./errors');
const rateLimitsRoutes = require('./rateLimits');
const trafficRoutes = require('./traffic');
const logsRoutes = require('./logs');
const serviceHealthRoutes = require('./serviceHealth');
const alertsRoutes = require('./alerts');
const keysRoutes = require('./keys');
const monitoringRoutes = require('./monitoring');
const endpointsRoutes = require('./endpoints');
const externalApisRoutes = require('./externalApis');

const router = express.Router();

// Mount route modules
router.use('/ingest', ingestRoutes);
router.use('/requests', requestsRoutes);
router.use('/metrics', metricsRoutes);
router.use('/errors', errorsRoutes);
router.use('/rate-limits', rateLimitsRoutes);
router.use('/traffic', trafficRoutes);
router.use('/logs', logsRoutes);
router.use('/service-health', serviceHealthRoutes);
router.use('/alerts', alertsRoutes);
router.use('/keys', keysRoutes);
router.use('/monitoring', monitoringRoutes);
router.use('/endpoints', endpointsRoutes);
router.use('/external-apis', externalApisRoutes);

module.exports = router;