import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '5s', target: 5 },  // Ramp up to 5 virtual users
    { duration: '10s', target: 5 }, // Steady load
    { duration: '3s', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.05'],   // Error rate under 5%
  },
};

const BASE_API_URL = __ENV.API_URL || 'http://localhost:5000';
const OTP_API_URL = __ENV.OTP_URL || 'http://localhost:8081';

export default function () {
  // 1. Health check benchmark
  const healthRes = http.get(`${BASE_API_URL}/api/health`);
  check(healthRes, {
    'Express health status 200': (r) => r.status === 200,
  });

  // 2. Go OTP health check
  const otpHealthRes = http.get(`${OTP_API_URL}/health`);
  check(otpHealthRes, {
    'Go OTP health status 200': (r) => r.status === 200,
  });

  // 3. Login endpoint response under validation check
  const loginRes = http.post(
    `${BASE_API_URL}/api/auth/login`,
    JSON.stringify({ email: 'bench@sukham.local', password: 'password123' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(loginRes, {
    'Login endpoint returns expected response status': (r) => r.status === 200 || r.status === 400 || r.status === 401,
  });

  sleep(0.1);
}
