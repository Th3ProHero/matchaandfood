import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

// Proxy to Google Places API (New) - Text Search
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('query');
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');
  const type = searchParams.get('type');

  if (!query) {
    return NextResponse.json({ error: 'Query es requerido' }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    // Return mock data if no API key
    return NextResponse.json({
      places: getMockResults(query),
    });
  }

  try {
    const includedTypes = type && type !== 'all'
      ? [type]
      : ['restaurant', 'cafe', 'bakery'];

    const body: Record<string, unknown> = {
      textQuery: query,
      includedType: includedTypes.length === 1 ? includedTypes[0] : undefined,
      languageCode: 'es',
      maxResultCount: 20,
    };

    if (lat && lng) {
      body.locationBias = {
        circle: {
          center: { latitude: parseFloat(lat), longitude: parseFloat(lng) },
          radius: 5000,
        },
      };
    }

    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.primaryType,places.photos',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.error('Google Places API error:', await response.text());
      return NextResponse.json({ places: getMockResults(query) });
    }

    const data = await response.json();

    const places = (data.places || [])
      .filter((p: Record<string, unknown>) => {
        const primaryType = p.primaryType as string;
        if (type && type !== 'all') {
          return primaryType === type;
        }
        return ['restaurant', 'cafe', 'bakery'].includes(primaryType || '');
      })
      .map((p: Record<string, unknown>) => {
        const displayName = p.displayName as { text: string };
        const location = p.location as { latitude: number; longitude: number };
        const photos = p.photos as Array<{ name: string }> | undefined;

        let photoUrl = null;
        if (photos && photos.length > 0 && apiKey) {
          photoUrl = `https://places.googleapis.com/v1/${photos[0].name}/media?maxHeightPx=400&maxWidthPx=400&key=${apiKey}`;
        }

        return {
          google_place_id: p.id as string,
          name: displayName?.text || 'Sin nombre',
          address: (p.formattedAddress as string) || '',
          latitude: location?.latitude || 0,
          longitude: location?.longitude || 0,
          category: (p.primaryType as string) || 'restaurant',
          rating: (p.rating as number) || null,
          photo_url: photoUrl,
        };
      });

    return NextResponse.json({ places });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ places: getMockResults(query) });
  }
}

function getMockResults(query: string) {
  const mockPlaces = [
    {
      google_place_id: 'mock_1',
      name: `Café Matcha ${query}`,
      address: 'Av. Reforma 222, CDMX',
      latitude: 19.4284,
      longitude: -99.1676,
      category: 'cafe',
      rating: 4.6,
      photo_url: null,
    },
    {
      google_place_id: 'mock_2',
      name: `Restaurante ${query}`,
      address: 'Col. Roma Norte, CDMX',
      latitude: 19.4195,
      longitude: -99.1615,
      category: 'restaurant',
      rating: 4.3,
      photo_url: null,
    },
    {
      google_place_id: 'mock_3',
      name: `Panadería ${query}`,
      address: 'Col. Condesa, CDMX',
      latitude: 19.4133,
      longitude: -99.1733,
      category: 'bakery',
      rating: 4.8,
      photo_url: null,
    },
  ];
  return mockPlaces;
}
