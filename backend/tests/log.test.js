import request from 'supertest';
import app from '../server.js';

describe('Log API Tests', () => {
  let createdLogId;

  test('POST /api/logs - Create log', async () => {
    const response = await request(app)
      .post('/api/logs')
      .send({
        level: 'error',
        message: 'Test error message',
        source: 'test-suite',
        user_id: 'test-user-123',
        metadata: { test: true }
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('id');
    
    createdLogId = response.body.data.id;
  });

  test('GET /api/logs - Get all logs', async () => {
    const response = await request(app).get('/api/logs');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test('GET /api/logs/:id - Get specific log', async () => {
    const response = await request(app).get(`/api/logs/${createdLogId}`);
   expect(response.status).toBe(200);
   expect(response.body.data.id).toBe(createdLogId);
  });
  test('GET /api/logs?level=error - Filter logs', async () => {
    const response = await request(app)
      .get('/api/logs')
      .query({ level: 'error', limit: 10 });

    expect(response.status).toBe(200);
    expect(response.body.data.every(log => log.level === 'error')).toBe(true);
  });

  test('PUT /api/logs/:id - Update log', async () => {
    const response = await request(app)
      .put(`/api/logs/${createdLogId}`)
      .send({
        message: 'Updated error message'
      });

    expect(response.status).toBe(200);
    expect(response.body.data.message).toBe('Updated error message');
  });

  test('DELETE /api/logs/:id - Delete log', async () => {
    const response = await request(app).delete(`/api/logs/${createdLogId}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('GET /api/logs/stats - Get statistics', async () => {
    const response = await request(app).get('/api/logs/stats');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveProperty('total_logs');
    expect(response.body.data).toHaveProperty('error_count');
  });
});
