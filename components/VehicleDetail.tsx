'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CarFront, Check, ChevronLeft, ChevronRight, CircleGauge, Cog, Fuel, Gauge, Images, Info, Maximize2, Minus, Palette, Phone, Plus, Settings2, Share2, SlidersHorizontal, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import InquiryForm from './InquiryForm';
import VehicleCard from './VehicleCard';
import { Vehicle, money, miles } from '@/lib/data';
import { fetchPublicVehicles } from '@/lib/client-vehicles';
import { dealership } from '@/lib/dealership';

type VehicleDetailProps = { initialVehicle: Vehicle; relatedVehicles?: Vehicle[] };
type Spec = { label: string; value: string; icon: LucideIcon };

const fallbackImage = '/Glossy Singh Motors Badge Logo.png';

function clamp(value: number, minimum: number, maximum: number) { return Math.min(maximum, Math.max(minimum, value)); }

function displayValue(value: unknown) {
  return value === 0 ? '0' : typeof value === 'string' ? value.trim() : value == null ? '' : String(value);
}

function friendlyValue(value: unknown, replacements: Record<string, string> = {}) {
  const text = displayValue(value);
  return replacements[text.toLowerCase()] || text;
}

export default function VehicleDetail({ initialVehicle, relatedVehicles = [] }: VehicleDetailProps) {
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());
  const [shareMessage, setShareMessage] = useState('');
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);
  const galleryTriggerRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null);

  useEffect(() => {
    const update = () => fetchPublicVehicles().then((list) => { setVehicle(list.find((item) => item.id === initialVehicle.id || item.slug === initialVehicle.slug) || initialVehicle); setActiveIndex(0); }).catch(() => undefined);
    window.addEventListener('singh-vehicles-updated', update);
    update();
    return () => window.removeEventListener('singh-vehicles-updated', update);
  }, [initialVehicle]);

  const images = useMemo(() => { const list = Array.from(new Set([vehicle.image, ...vehicle.images].filter(Boolean))); return list.length ? list : [fallbackImage]; }, [vehicle.image, vehicle.images]);
  const activeImage = images[activeIndex] || fallbackImage;
  const price = vehicle.deal?.discountedPrice ?? vehicle.price;
  const primarySpecs = useMemo<Spec[]>(() => [
    { label: 'Mileage', value: displayValue(miles(vehicle.mileage)), icon: Gauge },
    { label: 'Engine', value: displayValue(vehicle.engine), icon: Cog },
    { label: 'Transmission', value: friendlyValue(vehicle.transmission, { auto: 'Automatic' }), icon: Settings2 },
    { label: 'Fuel type', value: friendlyValue(vehicle.fuelType, { gas: 'Gasoline' }), icon: Fuel },
    { label: 'Body style', value: displayValue(vehicle.body), icon: CarFront },
    { label: 'Exterior color', value: displayValue(vehicle.color), icon: Palette },
  ].filter((spec) => Boolean(spec.value)), [vehicle]);
  const additionalSpecs = useMemo<Spec[]>(() => [
    { label: 'Year', value: displayValue(vehicle.year), icon: CalendarDays },
    { label: 'Make', value: displayValue(vehicle.make), icon: CircleGauge },
    { label: 'Model', value: displayValue(vehicle.model), icon: CarFront },
    { label: 'Trim', value: displayValue(vehicle.trim), icon: SlidersHorizontal },
    { label: 'Drivetrain', value: friendlyValue(vehicle.drivetrain, { fwd: 'Front-wheel drive', rwd: 'Rear-wheel drive', awd: 'All-wheel drive', '4wd': 'Four-wheel drive' }), icon: Settings2 },
    { label: 'Fuel economy', value: vehicle.mpgCity || vehicle.mpgHighway ? `${vehicle.mpgCity ? `${vehicle.mpgCity} city` : ''}${vehicle.mpgCity && vehicle.mpgHighway ? ' / ' : ''}${vehicle.mpgHighway ? `${vehicle.mpgHighway} highway` : ''} MPG` : '', icon: Fuel },
    { label: 'Stock number', value: displayValue(vehicle.stock), icon: Images },
    { label: 'Availability', value: friendlyValue(vehicle.status), icon: Check },
  ].filter((spec) => Boolean(spec.value)), [vehicle]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lightboxCloseRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowLeft') setActiveIndex((index) => (index - 1 + images.length) % images.length);
      if (event.key === 'ArrowRight') setActiveIndex((index) => (index + 1) % images.length);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); previousFocus?.focus(); };
  }, [lightboxOpen, images.length]);

  function changeImage(nextIndex: number) {
    setActiveIndex((nextIndex + images.length) % images.length);
    setZoom(1);
  }

  function markBroken(source: string) { setBrokenImages((current) => new Set(current).add(source)); }

  function imageSource(source: string) { return brokenImages.has(source) ? fallbackImage : source; }

  async function shareVehicle() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${vehicle.year} ${vehicle.make} ${vehicle.model}`, url });
      else { await navigator.clipboard.writeText(url); setShareMessage('Link copied'); }
    } catch { setShareMessage(''); }
    window.setTimeout(() => setShareMessage(''), 2200);
  }

  function touchDistance(touches: React.TouchList) {
    const first = touches[0]; const second = touches[1];
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
  }

  function onGalleryTouchStart(event: React.TouchEvent) {
    if (event.touches.length === 2) pinchStart.current = { distance: touchDistance(event.touches), zoom };
    else touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function onGalleryTouchMove(event: React.TouchEvent) {
    if (event.touches.length === 2 && pinchStart.current) {
      event.preventDefault();
      setZoom(clamp(pinchStart.current.zoom * touchDistance(event.touches) / pinchStart.current.distance, 1, 3));
    }
  }

  function onGalleryTouchEnd(event: React.TouchEvent) {
    if (pinchStart.current) { pinchStart.current = null; return; }
    const start = touchStartX.current; const end = event.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (start != null && end != null && Math.abs(end - start) > 45) changeImage(activeIndex + (end < start ? 1 : -1));
  }

  return <main className="vehicle-detail-page"><div className="shell"><nav className="vehicle-breadcrumbs" aria-label="Breadcrumb"><Link href="/inventory"><ArrowLeft size={15} /> Back to inventory</Link><span aria-hidden="true">/</span><span>{vehicle.year} {vehicle.make} {vehicle.model}</span></nav><section className="vehicle-detail-hero"><VehicleGallery triggerRef={galleryTriggerRef} images={images} activeIndex={activeIndex} activeImage={activeImage} onChange={changeImage} onOpen={() => { setLightboxOpen(true); setZoom(1); }} onBroken={markBroken} imageSource={imageSource} onTouchStart={onGalleryTouchStart} onTouchMove={onGalleryTouchMove} onTouchEnd={onGalleryTouchEnd} /><VehicleSummary vehicle={vehicle} price={price} onShare={shareVehicle} shareMessage={shareMessage} /></section><section className="vehicle-overview-section" aria-labelledby="vehicle-overview-title"><div className="vehicle-section-heading"><div><p className="eyebrow">Know your vehicle</p><h2 id="vehicle-overview-title">Vehicle overview</h2><p className="vehicle-overview-subtitle">{vehicle.year} {vehicle.make} {vehicle.model}{vehicle.stock ? ` · Stock #${vehicle.stock}` : ''}</p></div><span className={`vehicle-overview-status ${vehicle.status.toLowerCase()}`}><i aria-hidden="true" /> {vehicle.status}</span></div><div className="vehicle-spec-panel"><div className="vehicle-primary-spec-grid">{primarySpecs.map(({ label, value, icon: Icon }) => <div className="vehicle-primary-spec" key={label}><span className="vehicle-spec-icon"><Icon size={18} aria-hidden="true" /></span><span><small>{label}</small><strong>{value}</strong></span></div>)}</div>{additionalSpecs.length > 0 && <><div className="vehicle-spec-divider" /><h3 className="vehicle-additional-title">Additional specifications</h3><div className="vehicle-additional-grid">{additionalSpecs.map(({ label, value }) => <div className="vehicle-additional-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></>}</div><p className="vehicle-spec-note"><Info size={15} aria-hidden="true" /> Contact our dealership for additional vehicle information.</p></section>{(vehicle.description || vehicle.features?.length) && <section className="vehicle-information-grid"><div className="vehicle-description" id="about-vehicle">{vehicle.description && <><p className="eyebrow">About this vehicle</p><h2>Ready for the road ahead.</h2><p className="vehicle-description-copy">{vehicle.description}</p></>}</div>{Boolean(vehicle.features?.length) && <div className="vehicle-features" id="features"><p className="eyebrow">Features &amp; equipment</p><h2>What comes with it.</h2><ul>{vehicle.features?.map((feature) => <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>)}</ul></div>}</section>}{relatedVehicles.length > 0 && <section className="related-vehicles" aria-labelledby="related-vehicles-title"><div className="vehicle-section-heading"><div><p className="eyebrow">Keep looking</p><h2 id="related-vehicles-title">You may also like</h2></div><Link className="text-link" href="/inventory">View all inventory <ArrowRight size={15} /></Link></div><div className="vehicle-grid">{relatedVehicles.map((item) => <VehicleCard key={item.id} vehicle={item} />)}</div></section>}{vehicle.status !== 'Sold' && <section id="contact-dealership" className="vehicle-contact-section"><div><p className="eyebrow">Need a closer look?</p><h2>Let’s talk about this {vehicle.model}.</h2><p>Send us a note and a Singh Motors team member will confirm availability and answer your questions.</p></div><InquiryForm vehicleId={vehicle.id} /></section>}</div>{lightboxOpen && <div className="vehicle-lightbox" role="dialog" aria-modal="true" aria-label="Vehicle photo gallery" onMouseDown={(event) => { if (event.target === event.currentTarget) setLightboxOpen(false); }}><div className="vehicle-lightbox-panel"><div className="vehicle-lightbox-toolbar"><span>{activeIndex + 1} / {images.length}</span><div><button type="button" onClick={() => setZoom(clamp(zoom - .25, 1, 3))} disabled={zoom <= 1} aria-label="Zoom out"><Minus size={18} /></button><button type="button" onClick={() => setZoom(clamp(zoom + .25, 1, 3))} disabled={zoom >= 3} aria-label="Zoom in"><Plus size={18} /></button><button type="button" ref={lightboxCloseRef} onClick={() => setLightboxOpen(false)} aria-label="Close gallery"><X size={20} /></button></div></div><div className="vehicle-lightbox-stage" onTouchStart={onGalleryTouchStart} onTouchMove={onGalleryTouchMove} onTouchEnd={onGalleryTouchEnd}><button type="button" className="vehicle-lightbox-arrow previous" onClick={() => changeImage(activeIndex - 1)} aria-label="Previous photo"><ChevronLeft size={28} /></button>{brokenImages.has(activeImage) ? <div className="vehicle-image-fallback"><Images size={35} /><span>Photo unavailable</span></div> : <Image fill sizes="100vw" src={imageSource(activeImage)} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} photo ${activeIndex + 1}`} className="vehicle-lightbox-image" style={{ transform: `scale(${zoom})` }} onError={() => markBroken(activeImage)} priority /> }<button type="button" className="vehicle-lightbox-arrow next" onClick={() => changeImage(activeIndex + 1)} aria-label="Next photo"><ChevronRight size={28} /></button></div><div className="vehicle-lightbox-help">Use arrow keys or swipe to browse · Pinch or use + / − to zoom</div></div></div>}</main>;
}

function VehicleGallery({ triggerRef, images, activeIndex, activeImage, onChange, onOpen, onBroken, imageSource, onTouchStart, onTouchMove, onTouchEnd }: { triggerRef: React.RefObject<HTMLButtonElement | null>; images: string[]; activeIndex: number; activeImage: string; onChange: (index: number) => void; onOpen: () => void; onBroken: (source: string) => void; imageSource: (source: string) => string; onTouchStart: (event: React.TouchEvent) => void; onTouchMove: (event: React.TouchEvent) => void; onTouchEnd: (event: React.TouchEvent) => void }) {
  return <section className="vehicle-gallery" aria-label="Vehicle photos"><div className="vehicle-gallery-stage-wrap"><button type="button" ref={triggerRef} className="vehicle-gallery-stage" onClick={onOpen} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} aria-label="Open vehicle photos fullscreen">{activeImage && <Image fill priority sizes="(max-width: 900px) 100vw, 60vw" src={imageSource(activeImage)} alt="Vehicle main photo" className="vehicle-gallery-image" onError={() => onBroken(activeImage)} /> }<span className="vehicle-gallery-counter">{activeIndex + 1} / {images.length}</span><span className="vehicle-gallery-expand"><Maximize2 size={16} /> View fullscreen</span></button><button type="button" className="vehicle-gallery-arrow previous" onClick={() => onChange(activeIndex - 1)} aria-label="Previous vehicle photo"><ChevronLeft size={23} /></button><button type="button" className="vehicle-gallery-arrow next" onClick={() => onChange(activeIndex + 1)} aria-label="Next vehicle photo"><ChevronRight size={23} /></button></div><div className="vehicle-gallery-controls"><div className="vehicle-thumbnails" role="list" aria-label="Vehicle photo thumbnails">{images.map((image, index) => <button type="button" role="listitem" className={index === activeIndex ? 'active' : ''} key={image} onClick={() => onChange(index)} aria-label={`View photo ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined}>{brokenImagesFallback(image, imageSource(image), onBroken, index)}</button>)}</div><button type="button" className="vehicle-view-all" onClick={onOpen}><Images size={16} /> View all {images.length} photos</button></div></section>;
}

function brokenImagesFallback(source: string, resolvedSource: string, onBroken: (source: string) => void, index: number) {
  return resolvedSource === fallbackImage && source !== fallbackImage ? <span className="vehicle-thumb-fallback"><Images size={16} /></span> : <Image width={92} height={65} loading={index === 0 ? 'eager' : 'lazy'} src={resolvedSource} alt="" onError={() => onBroken(source)} />;
}

function VehicleSummary({ vehicle, price, onShare, shareMessage }: { vehicle: Vehicle; price: number; onShare: () => void; shareMessage: string }) {
  return <section className="vehicle-summary"><div className="vehicle-summary-top"><span className={`vehicle-availability ${vehicle.status.toLowerCase()}`}><Check size={13} /> {vehicle.status}</span><span>Stock #{vehicle.stock}</span><button type="button" className="vehicle-share" onClick={onShare} aria-label="Share vehicle"><Share2 size={18} />{shareMessage && <span role="status">{shareMessage}</span>}</button></div><p className="eyebrow">{vehicle.year} {vehicle.make}</p><h1>{vehicle.model} {vehicle.trim && <span>{vehicle.trim}</span>}</h1><p className="vehicle-summary-subline">{[vehicle.body, vehicle.color, miles(vehicle.mileage)].filter(Boolean).join(' · ')}</p>{vehicle.deal && <p className="deal-title">{vehicle.deal.title}: save {money(vehicle.deal.originalPrice - vehicle.deal.discountedPrice)}</p>}<div className="vehicle-price-block"><strong>{money(price)}</strong>{vehicle.deal && <small>Original price {money(vehicle.deal.originalPrice)}</small>}</div>{vehicle.downPayment != null && <div className="vehicle-down-payment"><small>Down payment from</small><strong>{money(vehicle.downPayment)}</strong><span>Subject to applicable financing terms.</span></div>}<div className="vehicle-primary-actions">{vehicle.status !== 'Sold' ? <><a className="button button-green" href={`/appointments?vehicle=${encodeURIComponent(vehicle.id)}`}><CalendarDays size={17} /> Schedule a test drive</a><Link className="button button-outline-green" href={`/financing?vehicle=${encodeURIComponent(vehicle.id)}`}>Explore financing options <ArrowRight size={16} /></Link></> : <><span className="button button-dark">Sold vehicle</span><Link className="button button-outline-green" href="/inventory">See available cars <ArrowRight size={16} /></Link></>}</div><div className="vehicle-secondary-actions">{dealership.phone && <a href={dealership.phoneHref}><Phone size={16} /> Contact dealership</a>}<button type="button" onClick={onShare}><Share2 size={16} /> Share vehicle</button></div><p className="detail-note">Prices do not include tax, title, license, or dealer documentation fees. Please verify availability with our team.</p></section>;
}
