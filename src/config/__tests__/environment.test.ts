import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getEnvironmentConfig, validateEnvironmentConfig, getSafeEnvironmentConfig } from '../environment';

// Mock import.meta.env
const mockEnv = {
  VITE_SUPABASE_URL: 'https://test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test.jwt.token',
  VITE_SITE_URL: 'http://localhost:8080',
  DEV: true,
  PROD: false
};

vi.stubGlobal('import', {
  meta: {
    env: mockEnv
  }
});

describe('Environment Configuration', () => {
  beforeEach(() => {
    // Reset mock environment
    Object.assign(mockEnv, {
      VITE_SUPABASE_URL: 'https://test.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'test.jwt.token',
      VITE_SITE_URL: 'http://localhost:8080',
      DEV: true,
      PROD: false
    });
  });

  describe('getEnvironmentConfig', () => {
    it('should return valid configuration when all variables are set', () => {
      const config = getEnvironmentConfig();
      
      expect(config).toEqual({
        supabaseUrl: 'https://test.supabase.co',
        supabaseAnonKey: 'test.jwt.token',
        siteUrl: 'http://localhost:8080',
        isDevelopment: true,
        isProduction: false
      });
    });

    it('should throw error when SUPABASE_URL is missing', () => {
      mockEnv.VITE_SUPABASE_URL = '';
      
      expect(() => getEnvironmentConfig()).toThrow('Missing required environment variables: VITE_SUPABASE_URL');
    });

    it('should throw error when SUPABASE_ANON_KEY is missing', () => {
      mockEnv.VITE_SUPABASE_ANON_KEY = '';
      
      expect(() => getEnvironmentConfig()).toThrow('Missing required environment variables: VITE_SUPABASE_ANON_KEY');
    });

    it('should throw error for invalid SUPABASE_URL format', () => {
      mockEnv.VITE_SUPABASE_URL = 'http://invalid-url';
      
      expect(() => getEnvironmentConfig()).toThrow('VITE_SUPABASE_URL must be a valid HTTPS URL');
    });

    it('should use default site URL when not provided', () => {
      mockEnv.VITE_SITE_URL = '';
      
      const config = getEnvironmentConfig();
      expect(config.siteUrl).toBe('http://localhost:8080');
    });
  });

  describe('validateEnvironmentConfig', () => {
    it('should return valid result when configuration is correct', () => {
      const result = validateEnvironmentConfig();
      
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should return invalid result with error details when configuration is incorrect', () => {
      mockEnv.VITE_SUPABASE_URL = '';
      
      const result = validateEnvironmentConfig();
      
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Missing required environment variables');
    });
  });

  describe('getSafeEnvironmentConfig', () => {
    it('should return configuration when valid', () => {
      const config = getSafeEnvironmentConfig();
      
      expect(config).not.toBeNull();
      expect(config?.supabaseUrl).toBe('https://test.supabase.co');
    });

    it('should return null when configuration is invalid', () => {
      mockEnv.VITE_SUPABASE_URL = '';
      
      const config = getSafeEnvironmentConfig();
      
      expect(config).toBeNull();
    });
  });
});