/**
 * Google Maps configuration and utilities
 */

// Google Maps API configuration
export const googleMapsConfig = {
  apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  libraries: ['places', 'geometry'] as const,
  version: 'weekly' as const,
};

// Default map settings
export const DEFAULT_MAP_CENTER = { lat: 40.7128, lng: -74.0060 }; // New York City
export const DEFAULT_ZOOM = 13;
export const MAP_OPTIONS: google.maps.MapOptions = {
  zoomControl: true,
  mapTypeControl: true,
  scaleControl: true,
  streetViewControl: true,
  rotateControl: true,
  fullscreenControl: true,
  disableDefaultUi: false,
};

/**
 * Check if Google Maps is available (has API key)
 */
export const isGoogleMapsAvailable = (): boolean => {
  return !!googleMapsConfig.apiKey;
};

/**
 * Get Google Maps API key
 */
export const getGoogleMapsApiKey = (): string => {
  return googleMapsConfig.apiKey;
};

/**
 * Get Google Maps libraries
 */
export const getGoogleMapsLibraries = () => {
  return googleMapsConfig.libraries;
};
