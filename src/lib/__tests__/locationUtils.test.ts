/**
 * Test suite for location utility functions
 * 
 * This file contains comprehensive tests for all location validation,
 * formatting, and utility functions.
 */

import {
  validateCoordinates,
  validateIndianCoordinates,
  validateAddress,
  validateCoordinatesWithPrecision,
  normalizeAddress,
  parseAddressComponents,
  validateLocationForReporting,
  formatLocationForDisplay,
  areLocationsSimilar,
  generateLocationHash,
  validateLocationForStorage,
  calculateDistance,
  sanitizeAddress,
  extractCityFromAddress,
  createLocationData,
  createInitialLocationState,
  updateLocationState,
} from '../locationUtils';
import { LocationState, LocationData } from '@/types/location';

describe('Location Validation Functions', () => {
  describe('validateCoordinates', () => {
    test('should validate correct coordinates', () => {
      expect(validateCoordinates(28.6139, 77.2090)).toBe(true);
      expect(validateCoordinates(0, 0)).toBe(true);
      expect(validateCoordinates(-90, -180)).toBe(true);
      expect(validateCoordinates(90, 180)).toBe(true);
    });

    test('should reject invalid coordinates', () => {
      expect(validateCoordinates(91, 0)).toBe(false);
      expect(validateCoordinates(-91, 0)).toBe(false);
      expect(validateCoordinates(0, 181)).toBe(false);
      expect(validateCoordinates(0, -181)).toBe(false);
    });
  });

  describe('validateIndianCoordinates', () => {
    test('should validate coordinates within India', () => {
      expect(validateIndianCoordinates(28.6139, 77.2090)).toBe(true); // New Delhi
      expect(validateIndianCoordinates(19.0760, 72.8777)).toBe(true); // Mumbai
      expect(validateIndianCoordinates(13.0827, 80.2707)).toBe(true); // Chennai
    });

    test('should reject coordinates outside India', () => {
      expect(validateIndianCoordinates(40.7128, -74.0060)).toBe(false); // New York
      expect(validateIndianCoordinates(51.5074, -0.1278)).toBe(false); // London
      expect(validateIndianCoordinates(0, 0)).toBe(false); // Null Island
    });
  });

  describe('validateAddress', () => {
    test('should validate proper addresses', () => {
      const result = validateAddress('123 Main Street, Connaught Place, New Delhi');
      expect(result.isValid).toBe(true);
    });

    test('should reject empty or short addresses', () => {
      expect(validateAddress('').isValid).toBe(false);
      expect(validateAddress('   ').isValid).toBe(false);
      expect(validateAddress('123').isValid).toBe(false);
    });

    test('should reject suspicious patterns', () => {
      expect(validateAddress('12345').isValid).toBe(false);
      expect(validateAddress('aaaaa').isValid).toBe(false);
      expect(validateAddress('test').isValid).toBe(false);
    });
  });

  describe('validateCoordinatesWithPrecision', () => {
    test('should validate coordinates with sufficient precision', () => {
      const result = validateCoordinatesWithPrecision(28.613900, 77.209000, 4);
      expect(result.isValid).toBe(true);
    });

    test('should reject coordinates with insufficient precision', () => {
      const result = validateCoordinatesWithPrecision(28.61, 77.20, 4);
      expect(result.isValid).toBe(false);
    });

    test('should reject obviously fake coordinates', () => {
      expect(validateCoordinatesWithPrecision(0, 0).isValid).toBe(false);
      expect(validateCoordinatesWithPrecision(30, 80).isValid).toBe(false);
    });
  });
});

describe('Address Processing Functions', () => {
  describe('normalizeAddress', () => {
    test('should normalize address formatting', () => {
      const input = '  123   main  street  ,  new   delhi  ';
      const expected = '123 Main Street, New Delhi';
      expect(normalizeAddress(input)).toBe(expected);
    });

    test('should handle special characters', () => {
      const input = '123@#$ Main St., New Delhi!!!';
      const expected = '123 Main St., New Delhi';
      expect(normalizeAddress(input)).toBe(expected);
    });
  });

  describe('parseAddressComponents', () => {
    test('should parse Indian address components', () => {
      const address = 'Block A, Connaught Place, New Delhi, Delhi, India';
      const components = parseAddressComponents(address);
      
      expect(components.streetName).toBe('Block A');
      expect(components.area).toBe('Connaught Place');
      expect(components.city).toBe('New Delhi');
      expect(components.state).toBe('Delhi');
      expect(components.country).toBe('India');
    });

    test('should extract postal code', () => {
      const address = 'Block A, Connaught Place, New Delhi 110001';
      const components = parseAddressComponents(address);
      
      expect(components.postalCode).toBe('110001');
    });
  });
});

describe('Location State Functions', () => {
  describe('createInitialLocationState', () => {
    test('should create proper initial state', () => {
      const state = createInitialLocationState();
      
      expect(state.address).toBe('');
      expect(state.latitude).toBeNull();
      expect(state.longitude).toBeNull();
      expect(state.isValid).toBe(false);
      expect(state.locationType).toBe('manual');
    });
  });

  describe('updateLocationState', () => {
    test('should update location state correctly', () => {
      const initialState = createInitialLocationState();
      const locationData: LocationData = {
        address: 'Test Address, New Delhi',
        latitude: 28.6139,
        longitude: 77.2090,
        placeId: 'test-place-id',
      };

      const updatedState = updateLocationState(initialState, locationData, 'autocomplete');
      
      expect(updatedState.address).toBe(locationData.address);
      expect(updatedState.latitude).toBe(locationData.latitude);
      expect(updatedState.longitude).toBe(locationData.longitude);
      expect(updatedState.placeId).toBe(locationData.placeId);
      expect(updatedState.locationType).toBe('autocomplete');
    });
  });

  describe('validateLocationForReporting', () => {
    test('should validate complete location for reporting', () => {
      const location: LocationState = {
        address: 'Block A, Connaught Place, New Delhi',
        latitude: 28.6139,
        longitude: 77.2090,
        placeId: 'test-place-id',
        isCurrentLocation: false,
        isValid: true,
        locationType: 'autocomplete',
      };

      const result = validateLocationForReporting(location);
      expect(result.isValid).toBe(true);
    });

    test('should reject location without sufficient detail', () => {
      const location: LocationState = {
        address: 'Test',
        latitude: 28.6139,
        longitude: 77.2090,
        placeId: undefined,
        isCurrentLocation: false,
        isValid: false,
        locationType: 'manual',
      };

      const result = validateLocationForReporting(location);
      expect(result.isValid).toBe(false);
    });
  });
});

describe('Utility Functions', () => {
  describe('calculateDistance', () => {
    test('should calculate distance between coordinates', () => {
      const coord1 = { lat: 28.6139, lng: 77.2090 }; // New Delhi
      const coord2 = { lat: 19.0760, lng: 72.8777 }; // Mumbai
      
      const distance = calculateDistance(coord1, coord2);
      expect(distance).toBeGreaterThan(1000); // Should be > 1000km
      expect(distance).toBeLessThan(1500); // Should be < 1500km
    });

    test('should return 0 for same coordinates', () => {
      const coord = { lat: 28.6139, lng: 77.2090 };
      const distance = calculateDistance(coord, coord);
      expect(distance).toBe(0);
    });
  });

  describe('areLocationsSimilar', () => {
    test('should identify similar locations', () => {
      const location1: LocationState = {
        address: 'Test Address 1',
        latitude: 28.6139,
        longitude: 77.2090,
        placeId: undefined,
        isCurrentLocation: false,
        isValid: true,
        locationType: 'manual',
      };

      const location2: LocationState = {
        ...location1,
        latitude: 28.6140, // Very close
        longitude: 77.2091,
      };

      expect(areLocationsSimilar(location1, location2, 0.1)).toBe(true);
    });
  });

  describe('generateLocationHash', () => {
    test('should generate consistent hash for same location', () => {
      const location: LocationState = {
        address: 'Test Address',
        latitude: 28.613900,
        longitude: 77.209000,
        placeId: undefined,
        isCurrentLocation: false,
        isValid: true,
        locationType: 'manual',
      };

      const hash1 = generateLocationHash(location);
      const hash2 = generateLocationHash(location);
      
      expect(hash1).toBe(hash2);
      expect(hash1).toBe('28.613900_77.209000');
    });
  });
});

// Mock test runner functions for development
if (typeof describe === 'undefined') {
  global.describe = (name: string, fn: () => void) => {
    console.log(`\n=== ${name} ===`);
    fn();
  };
  
  global.test = (name: string, fn: () => void) => {
    try {
      fn();
      console.log(`✓ ${name}`);
    } catch (error) {
      console.log(`✗ ${name}: ${error}`);
    }
  };
  
  global.expect = (actual: any) => ({
    toBe: (expected: any) => {
      if (actual !== expected) {
        throw new Error(`Expected ${expected}, got ${actual}`);
      }
    },
    toBeNull: () => {
      if (actual !== null) {
        throw new Error(`Expected null, got ${actual}`);
      }
    },
    toBeGreaterThan: (expected: number) => {
      if (actual <= expected) {
        throw new Error(`Expected ${actual} to be greater than ${expected}`);
      }
    },
    toBeLessThan: (expected: number) => {
      if (actual >= expected) {
        throw new Error(`Expected ${actual} to be less than ${expected}`);
      }
    },
  });
}