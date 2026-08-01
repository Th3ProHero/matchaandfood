'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import StarRating from '@/components/StarRating';

interface ProfileData {
  username: string;
  display_name: string;
  stats: {
    wishlist_count: number;
    visited_count: number;
    total_visits: number;
    avg_rating: number | null;
    photos_count: number;
  };
  recent_visits: Array<{
    id: number;
    place_name: string;
    visit_date: string;
    rating: number;
    dishes: Array<{
      name: string;
      rating: number | null;
      photo_path: string | null;
    }>;
  }>;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="spinner-center">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="empty-state">
          <div className="empty-state-icon">😵</div>
          <h3 className="empty-state-title">Error al cargar perfil</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="avatar avatar-lg">
          {profile.display_name.charAt(0).toUpperCase()}
        </div>
        <h1>{profile.display_name}</h1>
        <span className="badge badge-terracota">@{profile.username}</span>
      </div>

      <div className="profile-stats">
        <div className="stat-card">
          <div className="stat-value">{profile.stats.wishlist_count}</div>
          <div className="stat-label">Wishlist</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{profile.stats.visited_count}</div>
          <div className="stat-label">Visitados</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {profile.stats.avg_rating ? Number(profile.stats.avg_rating).toFixed(1) : '—'}
          </div>
          <div className="stat-label">Promedio ★</div>
        </div>
      </div>

      <div className="profile-section">
        <h3 className="profile-section-title">Visitas Recientes</h3>

        {profile.recent_visits.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px' }}>
            <p className="text-muted text-sm">Aún no registras visitas</p>
          </div>
        ) : (
          <div className="flex-col gap-12">
            {profile.recent_visits.map((visit) => (
              <div key={visit.id} className="card">
                <div className="flex justify-between items-center" style={{ marginBottom: '8px' }}>
                  <h4>{visit.place_name}</h4>
                  <span className="text-xs text-muted">
                    {new Date(visit.visit_date).toLocaleDateString('es-MX', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <StarRating value={visit.rating} readonly size="sm" />

                {visit.dishes.length > 0 && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {visit.dishes.map((dish, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-8"
                        style={{ paddingLeft: '8px', borderLeft: '2px solid var(--matcha-500)' }}
                      >
                        {dish.photo_path && (
                          <img
                            src={dish.photo_path}
                            alt={dish.name}
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: 'var(--radius-sm)',
                              objectFit: 'cover',
                            }}
                          />
                        )}
                        <div>
                          <span className="text-sm">{dish.name}</span>
                          {dish.rating && (
                            <span className="text-xs text-muted" style={{ marginLeft: '8px' }}>
                              {'★'.repeat(dish.rating)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ padding: '16px 0' }}>
        <button
          className="btn btn-ghost btn-full"
          onClick={handleLogout}
          id="logout-btn"
          style={{ color: 'var(--color-danger)' }}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
