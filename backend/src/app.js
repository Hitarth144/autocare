import { createHash } from 'node:crypto';
import { hostname } from 'node:os';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import vehicleRoutes from './routes/vehicleRoutes.js';
import inspectionRoutes from './routes/inspectionRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import predictionRoutes from './routes/predictionRoutes.js';
import customerRoutes from './routes/customerRoutes.js';

const app = express();
const instanceId = createHash('sha256')
  .update(`autocare:${hostname()}:${process.env.PORT || 5000}`)
  .digest('hex');

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiter for security
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests from this IP, please try again later.' },
});
app.use('/api', limiter);

// Mount API routes
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/predict', predictionRoutes);
app.use('/api/customers', customerRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    system: 'Auto Care Intelligence API',
    instanceId,
    scoringEngine: 'v1.0.2',
    timestamp: new Date().toISOString(),
  });
});

export default app;
