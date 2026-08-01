'use client';

import { useState, useEffect, useCallback } from 'react';
import SwipeableItem from '@/components/SwipeableItem';
import PlaceCard from '@/components/PlaceCard';
import StarRating from '@/components/StarRating';
import CameraInput from '@/components/CameraInput';

interface ListPlace {
  id: number;
  place_id: number;
  name: string;
  address: string | null;
  category: string;
  google_rating: number | null;
  photo_url: string | null;
  list_type: string;
}

export default function ListsPage() {
  const [activeTab, setActiveTab] = useState<'wishlist' | 'visited'>('wishlist');
  const [places, setPlaces] = useState<ListPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [visitModal, setVisitModal] = useState<ListPlace | null>(null);
  const [visitRating, setVisitRating] = useState(0);
  const [visitNotes, setVisitNotes] = useState('');
  const [dishName, setDishName] = useState('');
  const [dishRating, setDishRating] = useState(0);
  const [dishPhoto, setDishPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPlaces = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/user-places?list_type=${activeTab}`);
      if (res.ok) {
        const data = await res.json();
        setPlaces(data.places || []);
      }
    } catch (err) {
      console.error('Error loading places:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const handleDelete = async (userPlaceId: number) => {
    try {
      await fetch(`/api/user-places?id=${userPlaceId}`, { method: 'DELETE' });
      setPlaces(prev => prev.filter(p => p.id !== userPlaceId));
    } catch (err) {
      console.error('Error deleting:', err);
    }
  };

  const handleMarkVisited = (place: ListPlace) => {
    setVisitModal(place);
    setVisitRating(0);
    setVisitNotes('');
    setDishName('');
    setDishRating(0);
    setDishPhoto(null);
  };

  const handleSaveVisit = async () => {
    if (!visitModal || visitRating === 0) return;
    setSaving(true);

    try {
      // Upload photo if exists
      let photoPath = null;
      if (dishPhoto) {
        const formData = new FormData();
        formData.append('file', dishPhoto);
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          photoPath = uploadData.path;
        }
      }

      // Create visit
      const visitRes = await fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_id: visitModal.place_id,
          rating: visitRating,
          notes: visitNotes || null,
          dishes: dishName ? [{
            name: dishName,
            rating: dishRating || null,
            photo_path: photoPath,
          }] : [],
        }),
      });

      if (visitRes.ok) {
        // Move from wishlist to visited
        await fetch(`/api/user-places?id=${visitModal.id}`, { method: 'DELETE' });
        await fetch('/api/user-places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            place_id: visitModal.place_id,
            list_type: 'visited',
          }),
        });

        setVisitModal(null);
        loadPlaces();
      }
    } catch (err) {
      console.error('Error saving visit:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lists-page">
      <div className="lists-header">
        <h1>Mis Listas</h1>
      </div>

      <div className="tabs" style={{ marginBottom: '16px' }}>
        <button
          className={`tab ${activeTab === 'wishlist' ? 'active' : ''}`}
          onClick={() => setActiveTab('wishlist')}
          id="tab-wishlist"
        >
          ♥ Wishlist
        </button>
        <button
          className={`tab ${activeTab === 'visited' ? 'active' : ''}`}
          onClick={() => setActiveTab('visited')}
          id="tab-visited"
        >
          ✓ Visitados
        </button>
      </div>

      {loading && (
        <div className="spinner-center">
          <div className="spinner" />
        </div>
      )}

      {!loading && places.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            {activeTab === 'wishlist' ? '📋' : '🎉'}
          </div>
          <h3 className="empty-state-title">
            {activeTab === 'wishlist' ? 'Tu wishlist está vacía' : 'Aún no tienes visitados'}
          </h3>
          <p className="empty-state-text">
            {activeTab === 'wishlist'
              ? 'Busca lugares y agrégalos a tu wishlist para no olvidarlos.'
              : 'Marca lugares como visitados después de probarlos.'}
          </p>
        </div>
      )}

      <div className="lists-content">
        {places.map((place) => (
          <SwipeableItem
            key={place.id}
            onDelete={() => handleDelete(place.id)}
            onVisit={activeTab === 'wishlist' ? () => handleMarkVisited(place) : undefined}
            showVisitAction={activeTab === 'wishlist'}
          >
            <PlaceCard
              name={place.name}
              address={place.address}
              category={place.category}
              rating={place.google_rating}
              photoUrl={place.photo_url}
            />
          </SwipeableItem>
        ))}
      </div>

      {/* Visit Registration Modal */}
      {visitModal && (
        <div className="modal-overlay" onClick={() => setVisitModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Registrar visita</h2>
              <button
                className="btn btn-icon btn-ghost"
                onClick={() => setVisitModal(null)}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <div className="flex-col gap-16">
              <p className="text-secondary">{visitModal.name}</p>

              <div className="form-group">
                <label className="text-sm text-secondary">Calificación general *</label>
                <StarRating value={visitRating} onChange={setVisitRating} />
              </div>

              <div className="form-group">
                <label className="text-sm text-secondary" htmlFor="visit-notes">Notas</label>
                <textarea
                  id="visit-notes"
                  className="input"
                  rows={3}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  placeholder="¿Qué te pareció?"
                  style={{ resize: 'none' }}
                />
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
                <h4 style={{ marginBottom: '12px' }}>Platillo destacado (opcional)</h4>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <input
                    className="input"
                    type="text"
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                    placeholder="Nombre del platillo"
                    id="dish-name"
                  />
                </div>

                {dishName && (
                  <>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="text-sm text-secondary">Calificación del platillo</label>
                      <StarRating value={dishRating} onChange={setDishRating} size="sm" />
                    </div>
                    <CameraInput
                      onCapture={(file) => setDishPhoto(file)}
                      onRemove={() => setDishPhoto(null)}
                    />
                  </>
                )}
              </div>

              <button
                className="btn btn-matcha btn-full"
                onClick={handleSaveVisit}
                disabled={visitRating === 0 || saving}
                id="save-visit"
              >
                {saving ? 'Guardando...' : 'Guardar visita'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
