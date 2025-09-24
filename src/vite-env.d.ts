/// <reference types="vite/client" />
/// <reference types="@types/google.maps" />

// Declare global Google Maps types
declare global {
  interface Window {
    google: typeof google;
  }
}
