/**
 * Location-related TypeScript interfaces and types
 * 
 * This file defines all the data structures used for location handling
 * in the Google Maps integration.
 */

// Core location data structure
export interface LocationData {
  address: string;
  latitude: number;
  longitude: number;
  placeId?: string;
  formattedAddress?: string;
}

// Location state for form management
export interface LocationState {
  address: string;
  latitude: number | null;
  longitude: number | null;
  placeId?: string;
  isCurrentLocation: boolean;
  isValid: boolean;
  locationType: LocationType;
}

// Types of location selection methods
export type LocationType = 'autocomplete' | 'map_click' | 'current_location' | 'manual';

// Coordinates interface
export interface Coordinates {
  lat: number;
  lng: number;
}

// Google Places autocomplete prediction
export interface PlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

// Geocoding result from Google Maps API
export interface GeocodingResult {
  formatted_address: string;
  geometry: {
    location: {
      lat(): number;
      lng(): number;
    };
  };
  place_id: string;
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
}

// Validation result for location data
export interface LocationValidationResult {
  isValid: boolean;
  error?: string;
}

// Props for Google Map component
export interface GoogleMapComponentProps {
  latitude?: number;
  longitude?: number;
  onLocationSelect: (location: LocationData) => void;
  onMapClick?: (coordinates: Coordinates) => void;
  currentLocation?: Coordinates;
  height?: string;
  zoom?: number;
  className?: string;
}

// Props for Location Input component
export interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect: (location: LocationData) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
}

// Props for Location Controls component
export interface LocationControlsProps {
  onUseCurrentLocation: () => void;
  onClearLocation: () => void;
  isLoadingLocation?: boolean;
  hasLocation?: boolean;
  disabled?: boolean;
}

// Geolocation options
export interface GeolocationOptions {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
}

// Default geolocation options
export const DEFAULT_GEOLOCATION_OPTIONS: GeolocationOptions = {
  enableHighAccuracy: true,
  timeout: 10000, // 10 seconds
  maximumAge: 300000, // 5 minutes
};

// Location bounds for validation (India region)
export const LOCATION_BOUNDS = {
  LATITUDE: {
    MIN: 6.0, // Southern tip of India
    MAX: 37.0, // Northern border of India
  },
  LONGITUDE: {
    MIN: 68.0, // Western border of India
    MAX: 97.0, // Eastern border of India
  },
} as const;