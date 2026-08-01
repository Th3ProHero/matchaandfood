'use client';

import { useRef, useState } from 'react';

interface CameraInputProps {
  onCapture: (file: File) => void;
  preview?: string | null;
  onRemove?: () => void;
}

export default function CameraInput({ onCapture, preview, onRemove }: CameraInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const displayPreview = preview || localPreview;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onCapture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemove = () => {
    setLocalPreview(null);
    if (inputRef.current) inputRef.current.value = '';
    onRemove?.();
  };

  return (
    <div className="camera-input">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleChange}
        style={{ display: 'none' }}
        id="camera-input"
      />
      {displayPreview ? (
        <div className="camera-input-preview">
          <img src={displayPreview} alt="Foto del platillo" />
          <button
            className="remove-btn"
            onClick={handleRemove}
            type="button"
            aria-label="Eliminar foto"
          >
            ✕
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="camera-input-trigger"
          onClick={() => inputRef.current?.click()}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <span>Tomar foto</span>
        </button>
      )}
    </div>
  );
}
