'use client';

interface PlaceCardProps {
  name: string;
  address?: string | null;
  category?: string;
  rating?: number | null;
  photoUrl?: string | null;
  onClick?: () => void;
}

export default function PlaceCard({ name, address, category, rating, photoUrl, onClick }: PlaceCardProps) {
  return (
    <div className="place-card" onClick={onClick} role="button" tabIndex={0} id={`place-card-${name.toLowerCase().replace(/\s+/g, '-')}`}>
      {photoUrl ? (
        <img className="place-card-image" src={photoUrl} alt={name} loading="lazy" />
      ) : (
        <div className="place-card-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
          🍽️
        </div>
      )}
      <div className="place-card-info">
        <span className="place-card-name">{name}</span>
        {address && <span className="place-card-address">{address}</span>}
        <div className="place-card-meta">
          {rating && (
            <span className="place-card-rating">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              {rating.toFixed(1)}
            </span>
          )}
          {category && <span className="place-card-category">{category}</span>}
        </div>
      </div>
    </div>
  );
}
