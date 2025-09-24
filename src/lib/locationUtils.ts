/**
 * Location utility functions
 * 
 * This file contains helper functions for location validation,
 * formatting, and coordinate manipulation.
 */

import { 
  LocationData, 
  LocationState, 
  LocationValidationResult, 
  Coordinates,
  LOCATION_BOUNDS 
} from '@/types/location';

/**
 * Validates location coordinates
 */
export const validateCoordinates = (lat: number, lng: number): boolean => {
  return (
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  );
};

/**
 * Validates if coordinates are within India bounds
 */
export const validateIndianCoordinates = (lat: number, lng: number): boolean => {
  return (
    lat >= LOCATION_BOUNDS.LATITUDE.MIN &&
    lat <= LOCATION_BOUNDS.LATITUDE.MAX &&
    lng >= LOCATION_BOUNDS.LONGITUDE.MIN &&
    lng <= LOCATION_BOUNDS.LONGITUDE.MAX
  );
};

/**
 * Validates location state
 */
export const validateLocation = (location: LocationState): LocationValidationResult => {
  if (!location.address.trim()) {
    return { isValid: false, error: 'Location is required' };
  }
  
  if (location.latitude === null || location.longitude === null) {
    return { isValid: false, error: 'Please select a valid location from suggestions' };
  }
  
  if (!validateCoordinates(location.latitude, location.longitude)) {
    return { isValid: false, error: 'Invalid coordinates' };
  }
  
  // Optional: Validate if coordinates are within India
  if (!validateIndianCoordinates(location.latitude, location.longitude)) {
    return { 
      isValid: false, 
      error: 'Location must be within India' 
    };
  }
  
  return { isValid: true };
};

/**
 * Formats coordinates for display
 */
export const formatCoordinates = (lat: number, lng: number): string => {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
};

/**
 * Creates a LocationData object from coordinates and address
 */
export const createLocationData = (
  coordinates: Coordinates,
  address: string,
  placeId?: string
): LocationData => {
  return {
    latitude: coordinates.lat,
    longitude: coordinates.lng,
    address,
    placeId,
    formattedAddress: address,
  };
};

/**
 * Creates initial location state
 */
export const createInitialLocationState = (): LocationState => {
  return {
    address: '',
    latitude: null,
    longitude: null,
    placeId: undefined,
    isCurrentLocation: false,
    isValid: false,
    locationType: 'manual',
  };
};

/**
 * Updates location state with new data
 */
export const updateLocationState = (
  currentState: LocationState,
  locationData: LocationData,
  locationType: LocationState['locationType'] = 'autocomplete'
): LocationState => {
  const newState: LocationState = {
    ...currentState,
    address: locationData.address,
    latitude: locationData.latitude,
    longitude: locationData.longitude,
    placeId: locationData.placeId,
    locationType,
    isCurrentLocation: locationType === 'current_location',
  };
  
  const validation = validateLocation(newState);
  newState.isValid = validation.isValid;
  
  return newState;
};

/**
 * Calculates distance between two coordinates (in kilometers)
 */
export const calculateDistance = (
  coord1: Coordinates,
  coord2: Coordinates
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(coord2.lat - coord1.lat);
  const dLng = toRadians(coord2.lng - coord1.lng);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.lat)) * Math.cos(toRadians(coord2.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Converts degrees to radians
 */
const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

/**
 * Sanitizes address string
 */
export const sanitizeAddress = (address: string): string => {
  return address.trim().replace(/\s+/g, ' ');
};

/**
 * Extracts city from formatted address
 */
export const extractCityFromAddress = (address: string): string => {
  const parts = address.split(',');
  // Typically the city is the second or third part in Indian addresses
  if (parts.length >= 2) {
    return parts[parts.length - 3]?.trim() || parts[1]?.trim() || '';
  }
  return '';
};

/**
 * Checks if browser supports geolocation
 */
export const isGeolocationSupported = (): boolean => {
  return 'geolocation' in navigator;
};

/**
 * Advanced address validation
 */
export const validateAddress = (address: string): LocationValidationResult => {
  const trimmedAddress = address.trim();
  
  if (!trimmedAddress) {
    return { isValid: false, error: 'Address is required' };
  }
  
  if (trimmedAddress.length < 5) {
    return { isValid: false, error: 'Address is too short (minimum 5 characters)' };
  }
  
  if (trimmedAddress.length > 200) {
    return { isValid: false, error: 'Address is too long (maximum 200 characters)' };
  }
  
  // Check for suspicious patterns
  const suspiciousPatterns = [
    /^[0-9.,\s-]+$/, // Only numbers and punctuation
    /^[a-zA-Z\s]+$/, // Only letters (too generic)
    /(.)\1{4,}/, // Repeated characters (aaaaa)
  ];
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(trimmedAddress)) {
      return { isValid: false, error: 'Please enter a more specific address' };
    }
  }
  
  return { isValid: true };
};

/**
 * Validates coordinates with precision checks
 */
export const validateCoordinatesWithPrecision = (
  lat: number, 
  lng: number, 
  minPrecision: number = 4
): LocationValidationResult => {
  // Basic coordinate validation
  if (!validateCoordinates(lat, lng)) {
    return { isValid: false, error: 'Coordinates are out of valid range' };
  }
  
  // Check precision (decimal places)
  const latPrecision = (lat.toString().split('.')[1] || '').length;
  const lngPrecision = (lng.toString().split('.')[1] || '').length;
  
  if (latPrecision < minPrecision || lngPrecision < minPrecision) {
    return { 
      isValid: false, 
      error: `Coordinates need at least ${minPrecision} decimal places for accuracy` 
    };
  }
  
  // Check for obviously fake coordinates (0,0 or very round numbers)
  if ((lat === 0 && lng === 0) || 
      (lat % 1 === 0 && lng % 1 === 0 && lat !== 0 && lng !== 0)) {
    return { isValid: false, error: 'Coordinates appear to be invalid or too generic' };
  }
  
  return { isValid: true };
};

/**
 * Sanitizes and normalizes address input
 */
export const normalizeAddress = (address: string): string => {
  return address
    .trim()
    .replace(/\s+/g, ' ') // Multiple spaces to single space
    .replace(/[^\w\s,.-]/g, '') // Remove special characters except common punctuation
    .replace(/,+/g, ',') // Multiple commas to single comma
    .replace(/\.+/g, '.') // Multiple dots to single dot
    .replace(/-+/g, '-') // Multiple dashes to single dash
    .replace(/\s*,\s*/g, ', ') // Normalize comma spacing
    .replace(/\s*\.\s*/g, '. ') // Normalize period spacing
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)) // Title case
    .join(' ');
};

/**
 * Extracts address components from formatted address
 */
export interface AddressComponents {
  streetNumber?: string;
  streetName?: string;
  area?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export const parseAddressComponents = (address: string): AddressComponents => {
  const parts = address.split(',').map(part => part.trim());
  const components: AddressComponents = {};
  
  // Basic parsing for Indian addresses
  if (parts.length >= 1) components.streetName = parts[0];
  if (parts.length >= 2) components.area = parts[1];
  if (parts.length >= 3) components.city = parts[2];
  if (parts.length >= 4) components.state = parts[3];
  if (parts.length >= 5) components.country = parts[4];
  
  // Extract postal code (6 digits in India)
  const postalCodeMatch = address.match(/\b\d{6}\b/);
  if (postalCodeMatch) {
    components.postalCode = postalCodeMatch[0];
  }
  
  return components;
};

/**
 * Validates if location is suitable for issue reporting
 */
export const validateLocationForReporting = (location: LocationState): LocationValidationResult => {
  // Basic location validation
  const basicValidation = validateLocation(location);
  if (!basicValidation.isValid) {
    return basicValidation;
  }
  
  // Address validation
  const addressValidation = validateAddress(location.address);
  if (!addressValidation.isValid) {
    return addressValidation;
  }
  
  // Coordinate precision validation
  if (location.latitude && location.longitude) {
    const precisionValidation = validateCoordinatesWithPrecision(
      location.latitude, 
      location.longitude, 
      4
    );
    if (!precisionValidation.isValid) {
      return precisionValidation;
    }
  }
  
  // Check if address has enough detail for issue reporting
  const addressComponents = parseAddressComponents(location.address);
  if (!addressComponents.area && !addressComponents.city) {
    return { 
      isValid: false, 
      error: 'Please provide a more specific location with area or landmark details' 
    };
  }
  
  return { isValid: true };
};

/**
 * Formats location for display in different contexts
 */
export const formatLocationForDisplay = (
  location: LocationState, 
  format: 'short' | 'medium' | 'full' = 'medium'
): string => {
  if (!location.address) return 'No location selected';
  
  const components = parseAddressComponents(location.address);
  
  switch (format) {
    case 'short':
      return components.area || components.city || location.address.split(',')[0];
    
    case 'full':
      return location.address;
    
    case 'medium':
    default:
      const parts = [components.streetName, components.area, components.city]
        .filter(Boolean)
        .slice(0, 2);
      return parts.join(', ') || location.address.split(',').slice(0, 2).join(', ');
  }
};

/**
 * Checks if two locations are approximately the same
 */
export const areLocationsSimilar = (
  location1: LocationState, 
  location2: LocationState, 
  distanceThreshold: number = 0.1 // km
): boolean => {
  if (!location1.latitude || !location1.longitude || 
      !location2.latitude || !location2.longitude) {
    return false;
  }
  
  const distance = calculateDistance(
    { lat: location1.latitude, lng: location1.longitude },
    { lat: location2.latitude, lng: location2.longitude }
  );
  
  return distance <= distanceThreshold;
};

/**
 * Generates a location hash for caching/comparison
 */
export const generateLocationHash = (location: LocationState): string => {
  if (!location.latitude || !location.longitude) {
    return location.address.toLowerCase().replace(/\s+/g, '');
  }
  
  return `${location.latitude.toFixed(6)}_${location.longitude.toFixed(6)}`;
};

/**
 * Validates location data for database storage
 */
export const validateLocationForStorage = (location: LocationState): LocationValidationResult => {
  const reportingValidation = validateLocationForReporting(location);
  if (!reportingValidation.isValid) {
    return reportingValidation;
  }
  
  // Additional checks for database storage
  if (location.address.length > 500) {
    return { isValid: false, error: 'Address is too long for storage' };
  }
  
  if (location.placeId && location.placeId.length > 100) {
    return { isValid: false, error: 'Place ID is invalid' };
  }
  
  return { isValid: true };
};