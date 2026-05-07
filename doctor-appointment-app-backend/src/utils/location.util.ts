import axios from 'axios';
import serverConfig from '../config/server.config';

interface GoogleGeocodeResponse {
  results: [
    {
      formatted_address: string;
      geometry: {
        location: {
          lat: number;
          lng: number;
        };
      };
      place_id: string;
    },
  ];
  status: string;
}

interface GoogleReverseGeocodeResponse {
  plus_code?: {
    compound_code: string;
    global_code: string;
  };
  results: {
    address_components: {
      long_name: string;
      short_name: string;
      types: string[];
    }[];
    formatted_address: string;
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
      location_type: string;
      viewport: {
        northeast: {
          lat: number;
          lng: number;
        };
        southwest: {
          lat: number;
          lng: number;
        };
      };
    };
    place_id: string;
    plus_code?: {
      compound_code: string;
      global_code: string;
    };
    types: string[];
  }[];
  status: string;
  error_message?: string;
}

class LocationUtil {
  constructor(private googleMapApiKey?: string) {
    if (!this.googleMapApiKey) throw new Error('Google map api key required');
  }

  async geocode(address: string): Promise<GoogleGeocodeResponse> {
    const apiUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${
      this.googleMapApiKey
    }`;

    const response = await axios.get<GoogleGeocodeResponse>(apiUrl);
    return response.data;
  }

  async reverseGeocode(
    lat: number,
    lng: number,
  ): Promise<GoogleReverseGeocodeResponse> {
    const apiUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${this.googleMapApiKey}`;

    const response = await axios.get<GoogleReverseGeocodeResponse>(apiUrl);
    return response.data;
  }

  async getLocationDetails(lat: number, lng: number) {
    const { results, status } = await this.reverseGeocode(lat, lng);
    if (status === 'OK') {
      let country: string, city: string, region: string;

      results[0].address_components.forEach((component) => {
        if (component.types.includes('country')) {
          country = component.long_name;
        }
        if (component.types.includes('locality')) {
          city = component.long_name;
        }
        if (component.types.includes('administrative_area_level_1')) {
          region = component.long_name;
        }
      });

      return { city, country, region };
    }
  }
}

export default new LocationUtil(serverConfig.google.mapKey);
