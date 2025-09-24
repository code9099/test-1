/**
 * GoogleMapComponent - Interactive Google Maps component with marker support
 * 
 * This component renders a Google Map with the ability to display markers,
 * handle click events, and show current location.
 */

import React, { useCallback, useState, useEffect } from 'react';
// Temporarily comment out Google Maps imports to prevent server errors
// import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import { 
  GoogleMapComponentProps, 
  LocationData, 
  Coordinates 
} from '@/types/location';
import { 
  DEFAULT_MAP_CENTER, 
  DEFAULT_ZOOM, 
  MAP_OPTIONS 
} from '@/config/googleMaps';
import { createLocationData } from '@/lib/locationUtils';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin, Navigation, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const GoogleMapComponent: React.FC<GoogleMapComponentProps> = ({
  latitude,
  longitude,
  onLocationSelect,
  onMapClick,
  currentLocation,
  height = '400px',
  zoom = DEFAULT_ZOOM,
  className,
}) => {
  const { isLoaded, loadError, isAvailable } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<Coordinates | null>(null);
  const [showInfoWindow, setShowInfoWindow] = useState(false);

  // Determine map center based on props
  const mapCenter = React.useMemo(() => {
    if (latitude && longitude) {
      return { lat: latitude, lng: longitude };
    }
    if (currentLocation) {
      return currentLocation;
    }
    return DEFAULT_MAP_CENTER;
  }, [latitude, longitude, currentLocation]);

  // Handle map click events
  const handleMapClick = useCallback((event: google.maps.MapMouseEvent) => {
    if (!event.latLng) return;
    
    const clickedCoords = {
      lat: event.latLng.lat(),
      lng: event.latLng.lng(),
    };
    
    setSelectedMarker(clickedCoords);
    setShowInfoWindow(true);
    
    if (onMapClick) {
      onMapClick(clickedCoords);
    }
    
    // Reverse geocode the clicked location
    if (map) {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode(
        { location: clickedCoords },
        (results, status) => {
          if (status === 'OK' && results && results[0]) {
            const locationData = createLocationData(
              clickedCoords,
              results[0].formatted_address,
              results[0].place_id
            );
            onLocationSelect(locationData);
          } else {
            // Fallback to coordinates if geocoding fails
            const locationData = createLocationData(
              clickedCoords,
              `${clickedCoords.lat.toFixed(6)}, ${clickedCoords.lng.toFixed(6)}`
            );
            onLocationSelect(locationData);
          }
        }
      );
    }
  }, [map, onMapClick, onLocationSelect]);

  // Handle map load
  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  // Handle map unmount
  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  // Update map center when coordinates change
  useEffect(() => {
    if (map && latitude && longitude) {
      const newCenter = { lat: latitude, lng: longitude };
      map.panTo(newCenter);
      setSelectedMarker(newCenter);
    }
  }, [map, latitude, longitude]);

  // Temporarily always show fallback until Google Maps is properly configured
  return (
    <Card className={cn("p-6 text-center", className)} style={{ height }}>
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Google Maps is temporarily disabled. Using fallback map component.
        </AlertDescription>
      </Alert>
    </Card>
  );
};

export default GoogleMapComponent;