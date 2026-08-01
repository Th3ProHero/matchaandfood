'use client';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md';
}

export default function StarRating({ value, onChange, readonly = false, size = 'md' }: StarRatingProps) {
  const starSize = size === 'sm' ? 16 : 28;
  const containerStyle = size === 'sm' ? { gap: '2px' } : {};
  const starStyle = size === 'sm' ? { width: '28px', height: '28px' } : {};

  return (
    <div className="star-rating" style={containerStyle}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star ${star <= value ? 'filled' : 'empty'}`}
          style={starStyle}
          onClick={() => !readonly && onChange?.(star)}
          disabled={readonly}
          aria-label={`${star} estrella${star > 1 ? 's' : ''}`}
        >
          <svg
            width={starSize}
            height={starSize}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      ))}
    </div>
  );
}
