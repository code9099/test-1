/**
 * SimpleLocationManager - Free location management without Google Maps
 * 
 * This component provides location selection using OpenStreetMap and Nominatim API
 * (completely free, no API keys required).
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  LocationData, 
  LocationState, 
  Coordinates 
} from '@/types/location';
import { 
  createInitialLocationState, 
  updateLocationState, 
  validateLocation 
} from '@/lib/locationUtils';
import { 
  MapPin, 
  Search, 
  Navigation, 
  Loader2,
  ExternalLink,
  X,
  CheckCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimpleLocationManagerProps {
  onLocationChange?: (location: LocationState) => void;
  initialLocation?: Partial<LocationState>;
  showMap?: boolean;
  mapHeight?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

// Nominatim API for geocoding (free OpenStreetMap service)
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

const SimpleLocationManager: React.FC<SimpleLocationManagerProps> = ({
  onLocationChange,
  initialLocation,
  showMap = true,
  mapHeight = '300px',
  disabled = false,
  required = true,
  className,
}) => {
  const { toast } = useToast();
  
  // Initialize location state
  const [locationState, setLocationState] = useState<LocationState>(() => ({
    ...createInitialLocationState(),
    ...initialLocation,
  }));
  
  const [searchQuery, setSearchQuery] = useState(initialLocation?.address || '');
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Update parent component when location changes
  const updateLocation = useCallback((newState: LocationState) => {
    setLocationState(newState);
    onLocationChange?.(newState);
  }, [onLocationChange]);

  // Search for locations using Nominatim
  const searchLocation = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `${NOMINATIM_BASE_URL}/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5&addressdetails=1`
      );
      
      if (!response.ok) throw new Error('Search failed');
      
      const results = await response.json();
      setSearchResults(results);
      
      if (results.length === 0) {
        toast({
          title: "No Results Found",
          description: "Try a different search term or be more specific.",
        });
      }
    } catch (error) {
      console.error('Nominatim search error:', error);
      toast({
        title: "Search Error",
        description: "Unable to search locations. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  }, [toast]);

  // Handle location selection from search results
  const handleLocationSelect = useCallback((result: any) => {
    const coordinates: Coordinates = {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    };
    
    const locationData: LocationData = {
      address: result.display_name,
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      placeId: result.place_id?.toString(),
      formattedAddress: result.display_name,
    };
    
    const newState = updateLocationState(locationState, locationData, 'autocomplete');
    updateLocation(newState);
    
    setSearchQuery(result.display_name);
    setSearchResults([]);
    
    toast({
      title: "Location Selected",
      description: "Location has been set successfully.",
    });
  }, [locationState, updateLocation, toast]);

  // Get current location using browser geolocation
  const getCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation Not Supported",
        description: "Your browser doesn't support location detection.",
        variant: "destructive",
      });
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coordinates: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        
        // Reverse geocode to get address
        try {
          const response = await fetch(
            `${NOMINATIM_BASE_URL}/reverse?format=json&lat=${coordinates.lat}&lon=${coordinates.lng}&addressdetails=1`
          );
          
          let address = `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`;
          let placeId: string | undefined;
          
          if (response.ok) {
            const result = await response.json();
            address = result.display_name;
            placeId = result.place_id?.toString();
          }
          
          const locationData: LocationData = {
            address,
            latitude: coordinates.lat,
            longitude: coordinates.lng,
            placeId,
            formattedAddress: address,
          };
          
          const newState = updateLocationState(locationState, locationData, 'current_location');
          updateLocation(newState);
          setSearchQuery(address);
          
          toast({
            title: "Current Location Found",
            description: "Your location has been detected successfully.",
          });
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          toast({
            title: "Location Error",
            description: "Unable to get address for your location.",
            variant: "destructive",
          });
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        setIsGettingLocation(false);
        toast({
          title: "Location Error",
          description: "Unable to get your current location. Please search manually.",
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }, [locationState, updateLocation, toast]);

  // Clear location
  const clearLocation = useCallback(() => {
    const newState = createInitialLocationState();
    updateLocation(newState);
    setSearchQuery('');
    setSearchResults([]);
  }, [updateLocation]);

  // Handle manual input change
  const handleInputChange = (value: string) => {
    setSearchQuery(value);
    // Update location state with just the address (no coordinates yet)
    const newState = { ...locationState, address: value };
    updateLocation(newState);
  };

  // Get validation error
  const getValidationError = (): string | undefined => {
    if (!required) return undefined;
    
    const validation = validateLocation(locationState);
    return validation.isValid ? undefined : validation.error;
  };

  const validationError = getValidationError();
  const hasLocation = Boolean(locationState.latitude && locationState.longitude);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Location Input Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            Location {required && <span className="text-destructive">*</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Input */}
          <div className="space-y-2">
            <Label htmlFor="location-search">Search Location</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="location-search"
                  placeholder="Enter the location where the issue occurred..."
                  value={searchQuery}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchLocation(searchQuery)}
                  className="pl-10 pr-10"
                  disabled={disabled}
                />
                {searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                    onClick={() => {
                      setSearchQuery('');
                      clearLocation();
                    }}
                    disabled={disabled}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <Button
                onClick={() => searchLocation(searchQuery)}
                disabled={isSearching || !searchQuery.trim() || disabled}
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
            
            {validationError && (
              <p className="text-sm text-destructive">{validationError}</p>
            )}
          </div>

          {/* Location Controls */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={getCurrentLocation}
              disabled={disabled || isGettingLocation}
              className="flex-1"
            >
              {isGettingLocation ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4 mr-2" />
              )}
              {isGettingLocation ? 'Getting Location...' : 'Use Current Location'}
            </Button>
            
            {hasLocation && (
              <Button
                variant="outline"
                onClick={clearLocation}
                disabled={disabled}
              >
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            )}
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
              <CardContent className="p-4">
                <h4 className="font-medium mb-3 text-blue-800 dark:text-blue-200">
                  Search Results:
                </h4>
                <div className="space-y-2">
                  {searchResults.map((result, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      className="w-full justify-start text-left h-auto p-3 hover:bg-blue-100 dark:hover:bg-blue-900"
                      onClick={() => handleLocationSelect(result)}
                    >
                      <MapPin className="h-4 w-4 mr-2 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                      <div className="text-sm">
                        <div className="font-medium text-blue-800 dark:text-blue-200">
                          {result.display_name}
                        </div>
                        <div className="text-blue-600 dark:text-blue-400 text-xs">
                          {result.lat}, {result.lon}
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Location Details */}
          {hasLocation && (
            <div className="p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium text-green-800 dark:text-green-200">
                    Location Selected
                  </span>
                </div>
                <span className="text-xs text-green-600 dark:text-green-400 capitalize">
                  {locationState.locationType.replace('_', ' ')}
                  {locationState.isCurrentLocation && ' (Current)'}
                </span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-green-700 dark:text-green-300">
                  {locationState.address}
                </div>
                <div className="text-xs text-green-600 dark:text-green-400 font-mono">
                  📍 {locationState.latitude?.toFixed(6)}, {locationState.longitude?.toFixed(6)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map Section */}
      {showMap && (
        <Card>
          <CardContent className="p-0">
            <div className="h-full bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950 dark:to-green-950 flex items-center justify-center relative overflow-hidden" style={{ height: mapHeight }}>
              {/* Background pattern */}
              <div className="absolute inset-0 opacity-10">
                <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
              </div>

              {/* Location display */}
              <div className="text-center z-10 p-6 max-w-md">
                {hasLocation ? (
                  <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md border">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <MapPin className="h-6 w-6 text-red-500" />
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        Selected Location
                      </span>
                    </div>
                    
                    <p className="text-xs text-gray-500 dark:text-gray-500 font-mono mb-3">
                      {locationState.latitude?.toFixed(6)}, {locationState.longitude?.toFixed(6)}
                    </p>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const url = `https://www.openstreetmap.org/?mlat=${locationState.latitude}&mlon=${locationState.longitude}&zoom=16`;
                        window.open(url, '_blank');
                      }}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      View on Map
                    </Button>
                  </div>
                ) : (
                  <div className="p-6 text-gray-500 dark:text-gray-400">
                    <MapPin className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium mb-2">No Location Selected</p>
                    <p className="text-sm">
                      Search for a location or use current location to get started
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <div className="text-sm text-muted-foreground space-y-1">
        <p><strong>How to select location:</strong></p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>Type in the search box for location suggestions</li>
          <li>Click "Use Current Location" to detect your position automatically</li>
          <li>Select from search results to set precise coordinates</li>
          <li>Ensure the location is accurate before submitting your report</li>
        </ul>
      </div>
    </div>
  );
};

export default SimpleLocationManager;