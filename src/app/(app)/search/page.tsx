'use client';

import { useState, useCallback } from 'react';
import SearchBar from '@/components/SearchBar';
import PlaceCard from '@/components/PlaceCard';

interface SearchResult {
  google_place_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  rating: number | null;
  photo_url: string | null;
}

const FILTER_TYPES = [
  { label: 'Todos', value: 'all' },
  { label: '🍽️ Restaurant', value: 'restaurant' },
  { label: '☕ Café', value: 'cafe' },
  { label: '🧁 Bakery', value: 'bakery' },
];

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);

    try {
      // Get user location for bias
      let lat = 19.4326, lng = -99.1332;
      if ('geolocation' in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
          );
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch {
          // Use default
        }
      }

      const params = new URLSearchParams({
        query: query.trim(),
        lat: String(lat),
        lng: String(lng),
        ...(filter !== 'all' ? { type: filter } : {}),
      });

      const res = await fetch(`/api/places/search?${params}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.places || []);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, [query, filter]);

  const handleAddToWishlist = async (place: SearchResult) => {
    setAddingId(place.google_place_id);
    try {
      // First, save the place
      const placeRes = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          google_place_id: place.google_place_id,
          name: place.name,
          address: place.address,
          latitude: place.latitude,
          longitude: place.longitude,
          category: place.category,
          google_rating: place.rating,
          photo_url: place.photo_url,
        }),
      });

      if (placeRes.ok) {
        const placeData = await placeRes.json();
        // Then add to user's wishlist
        await fetch('/api/user-places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            place_id: placeData.place.id,
            list_type: 'wishlist',
          }),
        });
      }
    } catch (err) {
      console.error('Error adding to wishlist:', err);
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="search-page">
      <div className="search-header">
        <h1 style={{ marginBottom: '12px' }}>Buscar</h1>
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={handleSearch}
          placeholder="matcha, postres, tacos..."
        />
        <div className="search-filters">
          {FILTER_TYPES.map((f) => (
            <button
              key={f.value}
              className={`filter-chip ${filter === f.value ? 'active' : ''}`}
              onClick={() => {
                setFilter(f.value);
                if (searched) handleSearch();
              }}
              id={`filter-${f.value}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="spinner-center">
          <div className="spinner" />
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <h3 className="empty-state-title">Sin resultados</h3>
          <p className="empty-state-text">
            No encontramos lugares con esa búsqueda. Intenta con otros términos.
          </p>
        </div>
      )}

      <div className="search-results">
        {results.map((place) => (
          <div key={place.google_place_id} style={{ position: 'relative' }}>
            <PlaceCard
              name={place.name}
              address={place.address}
              category={place.category}
              rating={place.rating}
              photoUrl={place.photo_url}
            />
            <button
              className="btn btn-terracota btn-sm"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                minHeight: '32px',
                padding: '6px 12px',
              }}
              onClick={() => handleAddToWishlist(place)}
              disabled={addingId === place.google_place_id}
              id={`add-wishlist-${place.google_place_id}`}
            >
              {addingId === place.google_place_id ? '...' : '+ Wishlist'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
