'use client';

import { useRef, useState, useCallback } from 'react';

interface SwipeableItemProps {
  children: React.ReactNode;
  onDelete?: () => void;
  onVisit?: () => void;
  showVisitAction?: boolean;
}

export default function SwipeableItem({
  children,
  onDelete,
  onVisit,
  showVisitAction = false,
}: SwipeableItemProps) {
  const itemRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const currentX = useRef(0);
  const [swiping, setSwiping] = useState(false);

  const THRESHOLD = 80;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    currentX.current = 0;
    setSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!swiping || !itemRef.current) return;
    const diff = e.touches[0].clientX - startX.current;
    currentX.current = diff;

    // Only allow left swipe (negative diff)
    if (diff < 0) {
      const clamped = Math.max(diff, -160);
      itemRef.current.style.transform = `translateX(${clamped}px)`;
      itemRef.current.style.transition = 'none';
    }
  }, [swiping]);

  const handleTouchEnd = useCallback(() => {
    setSwiping(false);
    if (!itemRef.current) return;

    itemRef.current.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)';

    if (currentX.current < -THRESHOLD) {
      // Keep it open to show action
      itemRef.current.style.transform = `translateX(-${THRESHOLD}px)`;
    } else {
      itemRef.current.style.transform = 'translateX(0)';
    }
  }, []);

  const resetSwipe = useCallback(() => {
    if (itemRef.current) {
      itemRef.current.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)';
      itemRef.current.style.transform = 'translateX(0)';
    }
  }, []);

  const handleDelete = useCallback(() => {
    resetSwipe();
    setTimeout(() => onDelete?.(), 250);
  }, [onDelete, resetSwipe]);

  const handleVisit = useCallback(() => {
    resetSwipe();
    setTimeout(() => onVisit?.(), 250);
  }, [onVisit, resetSwipe]);

  return (
    <div className="swipeable-container">
      <div className="swipeable-actions">
        {showVisitAction && (
          <button
            className="swipeable-action-visit"
            onClick={handleVisit}
            aria-label="Marcar como visitado"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>
        )}
        <button
          className="swipeable-action-delete"
          onClick={handleDelete}
          aria-label="Eliminar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
      <div
        ref={itemRef}
        className="swipeable-item"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  );
}
