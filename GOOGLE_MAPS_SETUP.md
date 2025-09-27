# Google Maps API Setup Instructions

## Step 1: Get Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - Maps JavaScript API
   - Places API
   - Directions API
   - Street View Static API

## Step 2: Create API Key

1. Go to "Credentials" in the Google Cloud Console
2. Click "Create Credentials" → "API Key"
3. Copy your API key

## Step 3: Configure the Application

Replace `YOUR_API_KEY` in BOTH files with your actual API key:

1) In `public/location-viewer.html`:

```html
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_ACTUAL_API_KEY&libraries=places,directions&callback=initMap" async defer></script>
```

2) In `public/index.html`:

```html
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_ACTUAL_API_KEY&libraries=places&callback=initGoogleMaps" async defer></script>
```

## Step 4: Set API Restrictions (Recommended)

1. In Google Cloud Console, click on your API key
2. Under "Application restrictions", select "HTTP referrers"
3. Add your domain(s):
   - `http://localhost:3000/*` (local development)
   - Your production domain, e.g., `https://yourdomain.com/*`
4. Under "API restrictions", select "Restrict key"
5. Choose the APIs you enabled

## Features Available with Google Maps Integration:

- **🗺️ Google Map**: Interactive map with custom markers
- **🧭 Directions**: Get driving directions to any location
- **👁️ Street View**: See street-level view of locations
- **📍 Precise Location**: High-accuracy GPS coordinates
- **🎯 Map Controls**: Center map and fit all locations

## Cost Information:

- Google Maps API has a free tier with generous limits
- Most small applications will stay within free limits
- Check [Google Maps Pricing](https://cloud.google.com/maps-platform/pricing) for details
