/**
 * LocationSearch - Advanced location search with suggestions
 * 
 * This component provides a more advanced location search interface
 * with recent searches, popular locations, and manual geocoding.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import LocationInput from './LocationInput';
import { useGeocoding } from '@/hooks/useGeocoding';
import { LocationData } from '@/types/location';
import { 
  MapPin, 
  Clock, 
  Star, 
  Search,
  Loader2
} from 'lucide-react';

interface LocationSearchProps {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect: (location: LocationData) => void;
  error?: string;
  disabled?: boolean;
  className?: string;
}

// Popular locations in India for quick selection
const POPULAR_LOCATIONS = [
  { name: 'India Gate, New Delhi', coordinates: { lat: 28.6129, lng: 77.2295 } },
  { name: 'Gateway of India, Mumbai', coordinates: { lat: 18.9220, lng: 72.8347 } },
  { name: 'Bangalore Palace, Bengaluru', coordinates: { lat: 12.9988, lng: 77.5928 } },
  { name: 'Marina Beach, Chennai', coordinates: { lat: 13.0487, lng: 80.2785 } },
  { name: 'Charminar, Hyderabad', coordinates: { lat: 17.3616, lng: 78.4747 } },
];

const LocationSearch: React.FC<LocationSearchProps> = ({
  value,
  onChange,
  onLocationSelect,
  error,
  disabled,
  className,
}) => {
  const { geocodeAddress, isLoading } = useGeocoding();
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recent-location-searches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading recent searches:', error);
      }
    }
  }, []);

  // Save recent search
  const saveRecentSearch = (address: string) => {
    const updated = [address, ...recentSearches.filter(s => s !== address)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recent-location-searches', JSON.stringify(updated));
  };

  // Handle location selection
  const handleLocationSelect = (location: LocationData) => {
    saveRecentSearch(location.address);
    onLocationSelect(location);
    setShowSuggestions(false);
  };

  // Handle popular location selection
  const handlePopularLocationSelect = async (location: typeof POPULAR_LOCATIONS[0]) => {
    onChange(location.name);
    
    // Try to get full address via reverse geocoding
    const locationData: LocationData = {
      address: location.name,
      latitude: location.coordinates.lat,
      longitude: location.coordinates.lng,
    };
    
    handleLocationSelect(locationData);
  };

  // Handle recent search selection
  const handleRecentSearchSelect = async (address: string) => {
    onChange(address);
    
    // Try to geocode the recent search
    const locationData = await geocodeAddress(address);
    if (locationData) {
      handleLocationSelect(locationData);
    }
  };

  // Handle manual geocoding
  const handleManualGeocode = async () => {
    if (value.trim()) {
      const locationData = await geocodeAddress(value.trim());
      if (locationData) {
        handleLocationSelect(locationData);
      }
    }
  };

  return (
    <div className={className}>
      <LocationInput
        value={value}
        onChange={onChange}
        onLocationSelect={handleLocationSelect}
        error={error}
        disabled={disabled}
        placeholder="Search for a location..."
      />

      {/* Show suggestions when input is focused and has some content */}
      {showSuggestions && !disabled && (
        <Card className="mt-2 border shadow-lg">
          <CardContent className="p-4 space-y-4">
            {/* Manual geocoding option */}
            {value.trim() && (
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleManualGeocode}
                  disabled={isLoading}
                  className="w-full justify-start"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  Search for "{value.trim()}"
                </Button>
                <Separator className="mt-3" />
              </div>
            )}

            {/* Recent searches */}
            {recentSearches.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Recent</span>
                </div>
                <div className="space-y-1">
                  {recentSearches.map((search, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRecentSearchSelect(search)}
                      className="w-full justify-start text-left h-auto p-2"
                    >
                      <MapPin className="h-3 w-3 mr-2 flex-shrink-0 text-muted-foreground" />
                      <span className="truncate">{search}</span>
                    </Button>
                  ))}
                </div>
                <Separator className="mt-3" />
              </div>
            )}

            {/* Popular locations */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">Popular</span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {POPULAR_LOCATIONS.map((location, index) => (
                  <Button
                    key={index}
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePopularLocationSelect(location)}
                    className="w-full justify-start text-left h-auto p-2"
                  >
                    <MapPin className="h-3 w-3 mr-2 flex-shrink-0 text-muted-foreground" />
                    <span className="truncate">{location.name}</span>
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Toggle suggestions visibility */}
      <div className="mt-2 flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowSuggestions(!showSuggestions)}
          className="text-xs text-muted-foreground"
        >
          {showSuggestions ? 'Hide suggestions' : 'Show suggestions'}
        </Button>
      </div>
    </div>
  );
};

export default LocationSearch;