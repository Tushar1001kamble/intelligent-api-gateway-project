import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import AdminLayout from './AdminLayout';
import Overview from './Overview';
import RateLimiting from './RateLimiting';
import Traffic from './Traffic';
import RequestsLog from './RequestsLog';
import ServiceHealth from './ServiceHealth';

const AdminDashboard: React.FC = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="rate-limiting" element={<RateLimiting />} />
        <Route path="traffic" element={<Traffic />} />
        <Route path="requests-log" element={<RequestsLog />} />
        <Route path="service-health" element={<ServiceHealth />} />
      </Routes>
    </AdminLayout>
  );
};

export default AdminDashboard;