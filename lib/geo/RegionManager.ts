/**
 * RegionManager
 * Handles dynamic Reverse-Geocoding via the Google Maps Geocoder instance.
 */

export class RegionManager {
  private geocoder: google.maps.Geocoder | null = null;

  constructor() {
    if (typeof window !== 'undefined' && window.google && window.google.maps) {
      this.geocoder = new window.google.maps.Geocoder();
    }
  }

  /**
   * Translates Lat/Lng directly into a focused City Name (e.g. Bangalore, Paris).
   */
  async getCityFromCoordinates(lat: number, lng: number): Promise<string | null> {
    if (!this.geocoder) {
      if (typeof window !== 'undefined' && window.google && window.google.maps) {
        this.geocoder = new window.google.maps.Geocoder();
      } else {
        console.warn('Geocoding blocked: Google Maps SDK uninitialized.');
        return null;
      }
    }

    try {
      const response = await this.geocoder.geocode({ location: { lat, lng } });

      if (response.results && response.results.length > 0) {
        // Find locality (city) or administrative_area_level_2
        for (const result of response.results) {
          const locality = result.address_components.find(
            (c) => c.types.includes('locality') || c.types.includes('administrative_area_level_2')
          );
          if (locality) return locality.long_name;
        }
        
        // Secondary fallback to first standard formatted address grouping if specific blocks fail
        return response.results[0].formatted_address.split(',')[0];
      }
      return null;
    } catch (err) {
      console.warn("Geocoding failed relative to bounds shifting:", err);
      return null;
    }
  }
}

// Export singleton instance
export const regionManager = new RegionManager();
