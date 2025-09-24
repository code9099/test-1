/**
 * MapWrapper - Smart wrapper that chooses between Google Maps and fallback
 * 
 * This component automatically determines whether to show the interactive
 * Google Maps component or the fallback static component based on availability.
 */

import React from 'react';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import GoogleMapComponent from './GoogleMapComponent';
import FallbackMapComponent from './FallbackMapComponent';
import OpenStreetMapComponent from './OpenStreetMapComponent';
import { GoogleMapComponentProps } from '@/types/location';

interface MapWrapperProps extends GoogleMapComponentProps {
  address?: string;
  showFallbackAlert?: boolean;
  useOpenStreetMap?: boolean;
}

const MapWrapper: React.FC<MapWrapperProps> = ({
  address,
  showFallbackAlert = true,
  useOpenStreetMap = true,
  ...mapProps
}) => {
  const { isLoaded, isAvailable, loadError } = useGoogleMaps();

  // Show Google Maps if available and loaded
  if (isAvailable && isLoaded && !loadError) {
    return <GoogleMapComponent {...mapProps} />;
  }

  // Show OpenStreetMap as interactive fallback if enabled
  if (useOpenStreetMap && (loadError || !isAvailable)) {
    return (
      <OpenStreetMapComponent
        latitude={mapProps.latitude}
        longitude={mapProps.longitude}
        onLocationSelect={mapProps.onLocationSelect}
        height={mapProps.height}
        className={mapProps.className}
      />
    );
  }

  // Show static fallback component
  return (
    <FallbackMapComponent
      latitude={mapProps.latitude}
      longitude={mapProps.longitude}
      currentLocation={mapProps.currentLocation}
      height={mapProps.height}
      className={mapProps.className}
      address={address}
      showAlert={showFallbackAlert}
    />
  );
};

export default MapWrapper;