'use client';

import { ArrowLeft, ArrowRight, ExternalLink, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublishedReview } from '@/lib/reviews/types';

function Stars({ value }: { value: number }) {
  return <span className="review-stars" aria-label={`${value.toFixed(1)} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < Math.round(value) ? 'currentColor' : 'none'} aria-hidden="true" />)}</span>;
}

function ReviewCard({ review }: { review: PublishedReview }) {
  const initials = review.authorName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const date = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(review.publishedAt));
  return <article className="review-card" aria-label={`Review by ${review.authorName}`} role="listitem"><span className="review-quote-mark" aria-hidden="true">“</span><div className="review-card-top"><Stars value={review.rating.value} /></div><p className="review-card-text">{review.text || 'This customer left a star rating without a written comment.'}</p><div className="review-card-footer"><div className="review-author"><span className="review-avatar review-avatar-fallback" aria-hidden="true">{initials}</span><div><strong>{review.authorName}</strong><time dateTime={review.publishedAt}>{date}</time></div></div><span className="review-attribution">{review.attribution.label}{review.sourceUrl && <a href={review.sourceUrl} target="_blank" rel="noreferrer" aria-label={`View original ${review.attribution.label} review`}><ExternalLink size={12} aria-hidden="true" /></a>}</span></div></article>;
}

export default function ReviewCarousel({ reviews }: { reviews: PublishedReview[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; scrollLeft: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [columns, setColumns] = useState(3);
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const positions = Math.max(1, reviews.length - columns + 1);

  useEffect(() => {
    function updateColumns() { setColumns(window.innerWidth < 760 ? 1 : window.innerWidth < 1000 ? 2 : 3); }
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const stepSize = useCallback(() => {
    const viewport = viewportRef.current;
    const card = viewport?.querySelector<HTMLElement>('.review-card-slide');
    if (!viewport || !card) return 0;
    const gap = Number.parseFloat(window.getComputedStyle(viewport.querySelector('.review-carousel-track') as Element).columnGap || '0');
    return card.offsetWidth + gap;
  }, []);

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const viewport = viewportRef.current;
    const step = stepSize();
    if (!viewport || !step) return;
    const next = Math.max(0, Math.min(index, Math.max(0, reviews.length - columns)));
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : behavior;
    viewport.scrollTo({ left: next * step, behavior: motion });
    setActiveIndex(next);
  }, [columns, reviews.length, stepSize]);

  function syncActiveIndex() {
    const step = stepSize();
    if (!step || !viewportRef.current) return;
    setActiveIndex(Math.max(0, Math.min(Math.round(viewportRef.current.scrollLeft / step), Math.max(0, reviews.length - columns))));
  }

  useEffect(() => {
    if (reviews.length <= columns || paused || dragging) return;
    const timer = window.setInterval(() => {
      const next = activeIndex >= reviews.length - columns ? 0 : activeIndex + 1;
      scrollToIndex(next);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [activeIndex, columns, dragging, paused, reviews.length, scrollToIndex]);

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = { startX: event.clientX, scrollLeft: event.currentTarget.scrollLeft };
    setDragging(true);
    setPaused(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current) event.currentTarget.scrollLeft = dragRef.current.scrollLeft - (event.clientX - dragRef.current.startX);
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    const step = stepSize();
    const index = step ? Math.round(event.currentTarget.scrollLeft / step) : activeIndex;
    scrollToIndex(index);
    setPaused(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function leaveFocus(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
  }

  const maxIndex = Math.max(0, reviews.length - columns);
  const currentIndex = Math.min(activeIndex, maxIndex);
  const showControls = reviews.length > columns;
  return <div className={`review-carousel${dragging ? ' is-dragging' : ''}`} role="region" aria-roledescription="carousel" aria-label="Customer reviews" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlur={leaveFocus}><div ref={viewportRef} className="review-carousel-viewport" tabIndex={0} role="list" aria-label="Published customer reviews" onScroll={syncActiveIndex} onKeyDown={(event) => { if (event.key === 'ArrowLeft') { event.preventDefault(); scrollToIndex(currentIndex - 1); } if (event.key === 'ArrowRight') { event.preventDefault(); scrollToIndex(currentIndex + 1); } }} onPointerDown={startDrag} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag}><div className="review-carousel-track">{reviews.map((review) => <div className="review-card-slide" key={review.id}><ReviewCard review={review} /></div>)}</div></div>{showControls && <div className="review-carousel-controls"><button type="button" className="review-control" onClick={() => scrollToIndex(currentIndex - 1)} aria-label="Previous reviews"><ArrowLeft size={16} /></button><div className="review-pagination" aria-label="Review pages">{Array.from({ length: positions }, (_, index) => <button type="button" key={index} className={index === currentIndex ? 'active' : ''} onClick={() => scrollToIndex(index)} aria-label={`Show review group ${index + 1}`} aria-current={index === currentIndex ? 'true' : undefined} />)}</div><button type="button" className="review-control" onClick={() => scrollToIndex(currentIndex + 1)} aria-label="Next reviews"><ArrowRight size={16} /></button></div>}</div>;
}
