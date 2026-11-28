const request = require('supertest');
const app = require('../../app');

describe('Backend Integration Tests (Jest & Supertest)', () => {
  describe('Health API', () => {
    it('GET /api/health responds with 200 and service metadata', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('uptime');
      expect(res.body).toHaveProperty('database');
    });
  });

  describe('Authentication Routes Validation', () => {
    it('POST /api/auth/signup rejects empty submission with 400', async () => {
      const res = await request(app).post('/api/auth/signup').send({});
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/name|email|password/i);
    });

    it('POST /api/auth/signup rejects short passwords (< 6 chars) with 400', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        name: 'Test Traveler',
        email: 'traveler@sukham.local',
        password: '123',
      });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/auth/login rejects empty body with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/email|password/i);
    });

    it('GET /api/auth/me rejects unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Two-Factor Authentication Routes Guard', () => {
    it('POST /api/security/totp/setup rejects unauthenticated user with 401', async () => {
      const res = await request(app).post('/api/security/totp/setup');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/security/totp/verify-setup rejects unauthenticated user with 401', async () => {
      const res = await request(app).post('/api/security/totp/verify-setup').send({ code: '123456' });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/security/totp/verify-login rejects request missing tempToken with 400', async () => {
      const res = await request(app).post('/api/security/totp/verify-login').send({ code: '123456' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/challenge token|missing/i);
    });
  });

  describe('Task Routes Guard & Validation', () => {
    it('GET /api/tasks rejects unauthenticated access with 401', async () => {
      const res = await request(app).get('/api/tasks');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/tasks rejects unauthenticated access with 401', async () => {
      const res = await request(app).post('/api/tasks').send({
        title: 'Task without auth',
        priority: 'low',
      });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/tasks/:id rejects unauthenticated access with 401', async () => {
      const res = await request(app).get('/api/tasks/not-a-valid-id');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
