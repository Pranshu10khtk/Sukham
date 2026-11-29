import { describe, it, expect } from 'vitest';
import { getApiBaseUrl } from '../../services/apiConfig';

describe('Unit Test: apiConfig (getApiBaseUrl)', () => {
  const originalEnv = import.meta.env.VITE_API_URL;

  afterEach(() => {
    import.meta.env.VITE_API_URL = originalEnv;
  });

  it('appends /api when VITE_API_URL is a root domain without /api (e.g. Render URL)', () => {
    import.meta.env.VITE_API_URL = 'https://sukham-1.onrender.com';
    expect(getApiBaseUrl()).toBe('https://sukham-1.onrender.com/api');
  });

  it('appends /api when VITE_API_URL is localhost root without /api', () => {
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    expect(getApiBaseUrl()).toBe('http://localhost:5000/api');
  });

  it('preserves existing /api suffix without duplication', () => {
    import.meta.env.VITE_API_URL = 'https://sukham-1.onrender.com/api';
    expect(getApiBaseUrl()).toBe('https://sukham-1.onrender.com/api');
  });

  it('handles trailing slashes gracefully', () => {
    import.meta.env.VITE_API_URL = 'https://sukham-1.onrender.com/';
    expect(getApiBaseUrl()).toBe('https://sukham-1.onrender.com/api');
  });

  it('returns /api when VITE_API_URL is omitted or empty', () => {
    import.meta.env.VITE_API_URL = '';
    expect(getApiBaseUrl()).toBe('/api');
  });

  it('preserves relative /api when provided', () => {
    import.meta.env.VITE_API_URL = '/api';
    expect(getApiBaseUrl()).toBe('/api');
  });
});
