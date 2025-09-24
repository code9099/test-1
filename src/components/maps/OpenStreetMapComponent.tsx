/**
 * OpenStreetMapComponent - Free alternative to Google Maps
 * 
 * This component uses OpenStreetMap and Nominatim API (completely free)
 * as a fallback when Google Maps is not available.
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LocationData, Coordinates } from '@/types/location';
import { createLocationData } from '@/lib/locationUtils';
import { useToast } from '@/hooks/use-toast';
import { 
  MapPin, 
  Search, 
  Navigation, 
  Loader2,
  ExternalLink 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface OpenStreetMapComponentProps {
  latitude?: number;
  longitude?: number;
  onLocationSelect: (location: LocationData) => void;
  height?: string;
  className?: string;
}

// Nominatim API for geocoding (free OpenStreetMap service)
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

const OpenStreetMapComponent: React.FC<OpenStreetMapComponentProps> = ({
  latitude,
  longitude,
  onLocationSelect,
  height = '400px',
  className,
}) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(
    latitude && longitude ? { lat: latitude, lng: longitude } : null
  );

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
    
    setSelectedLocation(coordinates);
    setSearchResults([]);
    setSearchQuery(result.display_name);
    
    const locationData = createLocationData(
      coordinates,
      result.display_name,
      result.place_id?.toString()
    );
    
    onLocationSelect(locationData);
    
    toast({
      title: "Location Selected",
      description: "Location has been set successfully.",
    });
  }, [onLocationSelect, toast]);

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

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coordinates: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        
        setSelectedLocation(coordinates);
        
        // Reverse geocode to get address
        try {
          const response = await fetch(
            `${NOMINATIM_BASE_URL}/reverse?format=json&lat=${coordinates.lat}&lon=${coordinates.lng}&addressdetails=1`
          );
          
          if (response.ok) {
            const result = await response.json();
            setSearchQuery(result.display_name);
            
            const locationData = createLocationData(
              coordinates,
              result.display_name,
              result.place_id?.toString()
            );
            
            onLocationSelect(locationData);
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          // Fallback to coordinates
          const locationData = createLocationData(
            coordinates,
            `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
          );
          onLocationSelect(locationData);
        }
        
        toast({
          title: "Current Location Found",
          description: "Your location has been detected successfully.",
        });
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast({
          title: "Location Error",
          description: "Unable to get your current location.",
          variant: "destructive",
        });
      }
    );
  }, [onLocationSelect, toast]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Search Input */}
      <div className="space-y-2">
        <Label htmlFor="location-search">Search Location</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="location-search"
              placeholder="Search for a location in India..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchLocation(searchQuery)}
              className="pl-10"
            />
          </div>
          <Button
            onClick={() => searchLocation(searchQuery)}
            disabled={isSearching || !searchQuery.trim()}
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Current Location Button */}
      <Button
        variant="outline"
        onClick={getCurrentLocation}
        className="w-full"
      >
        <Navigation className="h-4 w-4 mr-2" />
        Use Current Location
      </Button>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium mb-3">Search Results:</h4>
            <div className="space-y-2">
              {searchResults.map((result, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  className="w-full justify-start text-left h-auto p-3"
                  onClick={() => handleLocationSelect(result)}
                >
                  <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                  <div className="text-sm">
                    <div className="font-medium">{result.display_name}</div>
                    <div className="text-muted-foreground text-xs">
                      {result.lat}, {result.lon}
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Map Placeholder */}
      <Card style={{ height }}>
        <CardContent className="p-0 h-full">
          <div className="h-full bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950 dark:to-green-950 flex items-center justify-center relative overflow-hidden">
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

            {/* Selected location display */}
            <div className="text-center z-10 p-6 max-w-md">
              {selectedLocation ? (
                <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md border">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <MapPin className="h-6 w-6 text-red-500" />
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      Selected Location
                    </span>
                  </div>
                  
                  <p className="text-xs text-gray-500 dark:text-gray-500 font-mono mb-3">
                    {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                  </p>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const url = `https://www.openstreetmap.org/?mlat=${selectedLocation.lat}&mlon=${selectedLocation.lng}&zoom=16`;
                      window.open(url, '_blank');
                    }}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    View on OpenStreetMap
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

      {/* Info Alert */}
      <Alert>
        <MapPin className="h-4 w-4" />
        <AlertDescription>
          Using OpenStreetMap (free alternative to Google Maps). 
          Search results are powered by Nominatim geocoding service.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default OpenStreetMapComponent;