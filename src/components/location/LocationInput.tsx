/**
 * LocationInput - Enhanced input with Google Places Autocomplete
 * 
 * This component provides location autocomplete functionality using Google Places API,
 * with fallback to regular text input when the API is unavailable.
 */

import React, { useCallback, useRef, useState, useEffect } from 'react';
// Temporarily comment out Google Maps imports to prevent server errors
// import { Autocomplete } from '@react-google-maps/api';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import { LocationInputProps, LocationData } from '@/types/location';
import { createLocationData, sanitizeAddress } from '@/lib/locationUtils';
import { cn } from '@/lib/utils';
import { 
  MapPin, 
  Search, 
  X, 
  AlertCircle, 
  Loader2,
  Navigation
} from 'lucide-react';

const LocationInput: React.FC<LocationInputProps> = ({
  value,
  onChange,
  onLocationSelect,
  placeholder = "Enter your location...",
  disabled = false,
  error,
  className,
}) => {
  const { isLoaded, isAvailable } = useGoogleMaps();
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState(false);
  const [showClearButton, setShowClearButton] = useState(false);

  // Update clear button visibility
  useEffect(() => {
    setShowClearButton(value.trim().length > 0);
  }, [value]);

  // Handle autocomplete place selection
  const onPlaceChanged = useCallback(() => {
    if (autocompleteRef.current) {
      const place = autocompleteRef.current.getPlace();
      
      if (place.geometry && place.geometry.location) {
        const locationData: LocationData = {
          address: sanitizeAddress(place.formatted_address || place.name || ''),
          latitude: place.geometry.location.lat(),
          longitude: place.geometry.location.lng(),
          placeId: place.place_id,
          formattedAddress: place.formatted_address,
        };
        
        onChange(locationData.address);
        onLocationSelect(locationData);
        setIsLoadingPredictions(false);
      } else {
        // Handle case where place has no geometry (e.g., just a search term)
        console.warn('Selected place has no geometry:', place);
      }
    }
  }, [onChange, onLocationSelect]);

  // Handle autocomplete load
  const onAutocompleteLoad = useCallback((autocomplete: google.maps.places.Autocomplete) => {
    autocompleteRef.current = autocomplete;
    
    // Configure autocomplete options
    autocomplete.setOptions({
      types: ['establishment', 'geocode'],
      componentRestrictions: { country: 'in' }, // Restrict to India
      fields: [
        'formatted_address',
        'geometry.location',
        'name',
        'place_id',
        'address_components'
      ],
    });
  }, []);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    // Show loading state when user is typing (for autocomplete)
    if (isLoaded && isAvailable && newValue.length >= 3) {
      setIsLoadingPredictions(true);
      // Reset loading after a delay (autocomplete will handle the actual loading)
      setTimeout(() => setIsLoadingPredictions(false), 1000);
    }
  };

  // Handle clear button click
  const handleClear = () => {
    onChange('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Handle manual location entry (when autocomplete is not available)
  const handleManualEntry = () => {
    if (value.trim()) {
      // For manual entry, we don't have coordinates, so we'll need geocoding
      // This will be handled by the parent component or geocoding service
      const locationData: LocationData = {
        address: sanitizeAddress(value),
        latitude: 0, // Will be geocoded later
        longitude: 0, // Will be geocoded later
      };
      onLocationSelect(locationData);
    }
  };

  // Temporarily always use fallback input until Google Maps is properly configured
  // if (isLoaded && isAvailable) { ... }

  // Render fallback input when Google Maps is not available
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor="location-input-fallback">Location *</Label>
      
      {!isAvailable && (
        <Alert className="mb-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Location autocomplete is currently unavailable. Please enter your address manually.
          </AlertDescription>
        </Alert>
      )}
      
      <div className="relative">
        <Input
          ref={inputRef}
          id="location-input-fallback"
          type="text"
          value={value}
          onChange={handleInputChange}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "pl-10 pr-20",
            error && "border-destructive focus-visible:ring-destructive"
          )}
        />
        
        {/* Map pin icon */}
        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        
        {/* Manual entry button */}
        {value.trim() && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-8 top-1/2 transform -translate-y-1/2 h-6 px-2 text-xs"
            onClick={handleManualEntry}
            disabled={disabled}
          >
            Use
          </Button>
        )}
        
        {/* Clear button */}
        {showClearButton && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-muted"
            onClick={handleClear}
            disabled={disabled}
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
      
      {error && (
        <p className="text-sm text-destructive flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
      
      <p className="text-xs text-muted-foreground">
        Enter your complete address including area, city, and state.
      </p>
    </div>
  );
};

export default LocationInput;