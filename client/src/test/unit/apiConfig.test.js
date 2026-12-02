import { describe, it, expect, afterEach } from 'vitest';
import {
  getApiBaseUrl,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  getAuthHeaders,
} from '../../services/apiConfig';

describe('Unit Test: apiConfig (getApiBaseUrl)', () => {
  const originalEnv = import.meta.env.VITE_API_URL;
  const originalLocation = window.location;

  afterEach(() => {
    import.meta.env.VITE_API_URL = originalEnv;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
    clearAuthToken();
  });

  it('appends /api when VITE_API_URL is a root domain without /api (e.g. Render URL)', () => {
    import.meta.env.VITE_API_URL = 'https://sukham-1.onrender.com';
    expect(getApiBaseUrl()).toBe('https://sukham-1.onrender.com/api');
  });

  it('appends /api when VITE_API_URL is localhost root without /api', () => {
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    expect(getApiBaseUrl()).toBe('http://localhost:5000/api');
  });

  it('uses relative /api Vite proxy on LAN hosts when VITE_API_URL points to localhost', () => {
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, hostname: '192.168.1.42' },
    });
    expect(getApiBaseUrl()).toBe('/api');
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

  it('stores, reads, attaches, and clears Bearer auth token for mobile session persistence', () => {
    expect(getAuthToken()).toBeNull();
    expect(getAuthHeaders({ Accept: 'application/json' })).toEqual({ Accept: 'application/json' });

    setAuthToken('sample-jwt-token');
    expect(getAuthToken()).toBe('sample-jwt-token');
    expect(getAuthHeaders({ Accept: 'application/json' })).toEqual({
      Accept: 'application/json',
      Authorization: 'Bearer sample-jwt-token',
    });

    clearAuthToken();
    expect(getAuthToken()).toBeNull();
  });
});
