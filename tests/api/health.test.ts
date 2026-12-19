import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ErrorResponseSchema, HealthResponseSchema } from '@stockroom/shared';
import { createTestApp } from '../helpers/fixtures.ts';

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/health').expect(200).expect('Content-Type', /json/);
    expect(HealthResponseSchema.parse(response.body).status).toBe('ok');
  });

  it('does not advertise the framework', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('error handling', () => {
  it('returns a NOT_FOUND error envelope for unknown routes', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/nope').expect(404);
    const body = ErrorResponseSchema.parse(response.body);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.message).toContain('/api/nope');
  });

  it('returns VALIDATION_ERROR for malformed JSON', async () => {
    const { app } = createTestApp();
    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name": ')
      .expect(400);
    expect(ErrorResponseSchema.parse(response.body).error.code).toBe('VALIDATION_ERROR');
  });
});
