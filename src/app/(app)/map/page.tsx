'use client';

import { useState, useEffect, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker } from '@vis.gl/react-google-maps';
import BottomSheet from '@/components/BottomSheet';
import StarRating from '@/components/StarRating';

interface PlacePin {
  id: number;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  category: string;
  google_rating: number | null;
  photo_url: string | null;
  type: 'wishlist' | 'recommended';
}

const DEFAULT_CENTER = { lat: 19.4326, lng: -99.1332 }; // CDMX
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || '';

export default function MapPage() {
  const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
  const [pins, setPins] = useState<PlacePin[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlacePin | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addingToList, setAddingToList] = useState(false);

  // Get user location
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          console.log('Geolocation denied, using default');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  // Load wishlist pins
  const loadPins = useCallback(async () => {
    try {
      const res = await fetch('/api/user-places?list_type=wishlist');
      if (res.ok) {
        const data = await res.json();
        const wishlistPins: PlacePin[] = (data.places || []).map((p: Record<string, unknown>) => ({
          id: p.id,
          name: p.name,
          address: p.address,
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
          category: p.category,
          google_rating: p.google_rating ? Number(p.google_rating) : null,
          photo_url: p.photo_url,
          type: 'wishlist' as const,
        }));
        setPins(wishlistPins);
      }
    } catch (err) {
      console.error('Error loading pins:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPins();
  }, [loadPins]);

  const handleMarkerClick = (place: PlacePin) => {
    setSelectedPlace(place);
    setSheetOpen(true);
  };

  const handleAddToList = async (listType: 'wishlist' | 'visited') => {
    if (!selectedPlace) return;
    setAddingToList(true);
    try {
      await fetch('/api/user-places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_id: selectedPlace.id,
          list_type: listType,
        }),
      });
      loadPins();
    } catch (err) {
      console.error('Error adding to list:', err);
    } finally {
      setAddingToList(false);
    }
  };

  const handleRecenter = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        }
      );
    }
  };

  // Fallback if no API key
  if (!API_KEY) {
    return (
      <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', background: 'var(--bg-secondary)' }}>
        <div style={{ fontSize: '4rem' }}>🗺️</div>
        <h2>Configura tu API Key</h2>
        <p className="text-secondary text-sm" style={{ textAlign: 'center', maxWidth: '300px' }}>
          Agrega tu Google Maps API Key en el archivo <code>.env.local</code> para activar el mapa.
        </p>
        <code className="text-xs text-muted" style={{ background: 'var(--bg-card)', padding: '8px 16px', borderRadius: '8px' }}>
          NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...
        </code>
      </div>
    );
  }

  return (
    <>
      <div className="map-container">
        <APIProvider apiKey={API_KEY}>
          <Map
            defaultCenter={userLocation}
            defaultZoom={14}
            mapId={MAP_ID}
            gestureHandling="greedy"
            disableDefaultUI={true}
            reuseMaps={true}
            style={{ width: '100%', height: '100%' }}
          >
            {/* User Location */}
            <AdvancedMarker position={userLocation}>
              <div className="user-location-dot" />
            </AdvancedMarker>

            {/* Place Pins */}
            {pins.map((pin) => (
              <AdvancedMarker
                key={`${pin.type}-${pin.id}`}
                position={{ lat: pin.latitude, lng: pin.longitude }}
                onClick={() => handleMarkerClick(pin)}
              >
                <div className={`marker-pin ${pin.type}`}>
                  <span className="marker-icon">
                    {pin.type === 'wishlist' ? '♥' : '★'}
                  </span>
                </div>
              </AdvancedMarker>
            ))}
          </Map>
        </APIProvider>
      </div>

      {/* Recenter FAB */}
      <button className="map-fab" onClick={handleRecenter} aria-label="Recentrar mapa" id="map-recenter">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
      </button>

      {/* Place Detail Sheet */}
      <BottomSheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)}>
        {selectedPlace && (
          <div className="flex-col gap-16">
            {selectedPlace.photo_url && (
              <img
                src={selectedPlace.photo_url}
                alt={selectedPlace.name}
                style={{
                  width: '100%',
                  height: '180px',
                  objectFit: 'cover',
                  borderRadius: 'var(--radius-lg)',
                }}
              />
            )}
            <div>
              <h2>{selectedPlace.name}</h2>
              {selectedPlace.address && (
                <p className="text-secondary text-sm" style={{ marginTop: '4px' }}>
                  {selectedPlace.address}
                </p>
              )}
              <div className="flex items-center gap-8" style={{ marginTop: '8px' }}>
                <span className="place-card-category">{selectedPlace.category}</span>
                {selectedPlace.google_rating && (
                  <span className="place-card-rating">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    {Number(selectedPlace.google_rating).toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-8">
              <button
                className="btn btn-terracota"
                style={{ flex: 1 }}
                onClick={() => handleAddToList('wishlist')}
                disabled={addingToList}
                id="sheet-add-wishlist"
              >
                ♥ Wishlist
              </button>
              <button
                className="btn btn-matcha"
                style={{ flex: 1 }}
                onClick={() => handleAddToList('visited')}
                disabled={addingToList}
                id="sheet-mark-visited"
              >
                ✓ Visitado
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
