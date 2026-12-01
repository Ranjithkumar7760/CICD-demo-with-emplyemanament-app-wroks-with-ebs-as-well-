import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import employeeRoutes from './routes/employeeRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middleware/auth.js';
import { config } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { query } from './db/database.js';

export const app = express();
let lastReadinessError;

app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use(express.json({ limit: '100kb' }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/ready', async (req, res) => {
	try {
		await query('SELECT 1');
		lastReadinessError = undefined;
		res.json({ status: 'ready' });
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message !== lastReadinessError) {
			console.error('Database readiness check failed:', message);
			lastReadinessError = message;
		}
		res.status(503).json({ status: 'unavailable' });
	}
});
app.use('/api/auth', authRoutes);
app.use('/api/employees', requireAuth, employeeRoutes);
app.use(notFoundHandler);
app.use(errorHandler);
