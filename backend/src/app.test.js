import request from 'supertest';
import { app } from './app.js';
import { normalizeCorsOrigins, normalizeDbSsl } from './config/env.js';

describe('API foundation', () => {
  it('returns a healthy status', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('protects employee routes from unauthenticated access', async () => {
    const response = await request(app).post('/api/employees').send({ email: 'bad-email' });
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Authentication required');
  });
});

describe('Environment configuration', () => {
  it('accepts the local Vite frontend and the Docker frontend origins', () => {
    expect(normalizeCorsOrigins('http://localhost:5173, http://localhost:3000')).toEqual([
      'http://localhost:5173',
      'http://localhost:3000'
    ]);
  });

  it('defaults to TLS for RDS connections unless SSL is explicitly disabled', () => {
    expect(normalizeDbSsl(undefined)).toBe(true);
    expect(normalizeDbSsl('true')).toBe(true);
    expect(normalizeDbSsl('false')).toBe(false);
  });
});
