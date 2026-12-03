import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, CheckCircle2, ChevronRight, Clock3, Facebook, HandCoins, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, Wrench } from 'lucide-react';
import Header from '@/components/Header';
import VehicleCard from '@/components/VehicleCard';
import PublicFooter from '@/components/PublicFooter';
import { dealership } from '@/lib/dealership';
import { Vehicle } from '@/lib/data';
import { getPublishedVehicles } from '@/lib/public-vehicles';
import { getPublicSettings } from '@/lib/settings';

const heroBackgroundImage = 'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=2400&q=85';

export default async function Home() {
  const publicSettings = await getPublicSettings();
  const phoneHref = publicSettings.phone ? `tel:${publicSettings.phone.replace(/[^\d+]/g, '')}` : '';
  let all: Vehicle[] = [];
  let inventoryError = '';
  try {
    all = await getPublishedVehicles();
  } catch (error) {
    console.error('Home inventory data load failed:', error instanceof Error ? error.message : error);
    inventoryError = 'Inventory is temporarily unavailable.';
  }

  const featured = (() => {
    const available = all.filter((vehicle) => vehicle.status !== 'Sold' && vehicle.status !== 'Draft');
    return [...available.filter((vehicle) => vehicle.featured), ...available.filter((vehicle) => !vehicle.featured)].slice(0, 3);
  })();
  const freshArrivals = all.filter((vehicle) => vehicle.status === 'Available').sort((a, b) => {
    if (!a.createdAt || !b.createdAt) return 0;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }).slice(0, 3);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: publicSettings.name,
    url: process.env.NEXT_PUBLIC_SITE_URL,
    ...(publicSettings.phone ? { telephone: publicSettings.phone } : {}),
    ...(publicSettings.address ? { address: { '@type': 'PostalAddress', streetAddress: publicSettings.address } } : {}),
  };

  return <>
    <Header overlay />
    <main className="home-page">
      <section className="cinematic-hero" aria-labelledby="hero-title">
        <div className="hero-canvas" aria-hidden="true">
          <Image className="hero-background-image" fill priority sizes="100vw" src={heroBackgroundImage} alt="" />
          <div className="hero-shade" />
        </div>
        <div className="shell cinematic-hero-content">
          <div className="hero-copy-block">
            <p className="home-eyebrow"><span /> Independent automotive dealership{dealership.location ? ` · ${dealership.location}` : ''}</p>
            <h1 id="hero-title">Your next drive<br /><em>starts here.</em></h1>
            <p className="cinematic-copy">A focused collection of quality pre-owned vehicles, clear pricing, and a team that keeps the buying experience human.</p>
            <div className="hero-actions">
              <Link className="button button-accent" href="/inventory">Browse inventory <ArrowRight size={17} /></Link>
              <Link className="button button-outline-light" href="/appointments">Book an appointment <CalendarDays size={16} /></Link>
            </div>
            <div className="hero-trust-row"><span><CheckCircle2 size={16} /> Clear pricing</span><span><CheckCircle2 size={16} /> Hand-picked inventory</span></div>
          </div>
        </div>
        <a className="hero-scroll-cue" href="#featured"><span /> Scroll to explore</a>
      </section>

      <section className="home-section inventory-section" id="featured" aria-labelledby="featured-title">
        <div className="shell">
          <div className="home-section-heading"><div><p className="home-eyebrow home-eyebrow-dark">The collection</p><h2 id="featured-title">Featured <em>vehicles.</em></h2></div><Link className="home-text-link" href="/inventory">View all inventory <ArrowRight size={16} /></Link></div>
          {featured.length ? <div className="vehicle-grid home-vehicle-grid">{featured.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}</div> : <div className="home-empty-state">{inventoryError || 'No vehicles are currently published.'} {!inventoryError && <Link href="/contact">Contact us</Link>}</div>}
        </div>
      </section>

      <section className="home-section arrivals-section" aria-labelledby="arrivals-title">
        <div className="shell">
          <div className="home-section-heading"><div><p className="home-eyebrow home-eyebrow-dark">Just in</p><h2 id="arrivals-title">Fresh <em>arrivals.</em></h2></div><p className="home-heading-note">New opportunities, added as they hit the lot.</p></div>
          {freshArrivals.length ? <div className="vehicle-grid home-vehicle-grid">{freshArrivals.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}</div> : <div className="home-empty-state">{inventoryError || 'New arrivals will appear here as vehicles are added.'}</div>}
        </div>
      </section>

      <section className="why-section" aria-labelledby="why-title">
        <div className="shell why-layout"><div className="why-intro"><p className="home-eyebrow">The Singh standard</p><h2 id="why-title">A better way<br /><em>to buy a car.</em></h2><p>Buying a vehicle should feel exciting, not exhausting. We keep the process direct, the details visible, and the conversation honest from the first hello to the handoff.</p><Link className="button button-light" href="/about">Why Singh Motors <ArrowRight size={16} /></Link></div><div className="why-grid"><article className="why-card"><span className="why-icon"><ShieldCheck size={22} /></span><h3>Transparency first</h3><p>Clear vehicle details and straightforward pricing, so you can make a confident decision.</p></article><article className="why-card"><span className="why-icon"><BadgeCheck size={22} /></span><h3>Quality vehicles</h3><p>A focused inventory built around practical, dependable pre-owned vehicles.</p></article><article className="why-card"><span className="why-icon"><HandCoins size={22} /></span><h3>Real conversations</h3><p>Questions are welcome. Our team will help you understand your options without the pressure.</p></article><article className="why-card"><span className="why-icon"><Wrench size={22} /></span><h3>Here after the sale</h3><p>We want your experience with Singh Motors to feel good long after you leave the lot.</p></article></div></div>
      </section>

      <section className="reviews-section" aria-labelledby="reviews-title"><div className="shell reviews-layout"><div><p className="home-eyebrow home-eyebrow-dark">Customer voices</p><h2 id="reviews-title">Real words<br /><em>matter.</em></h2><p className="reviews-copy">Verified reviews will appear here when an approved dealership review source is connected.</p>{dealership.googleReviewsUrl ? <a className="home-text-link" href={dealership.googleReviewsUrl} target="_blank" rel="noreferrer">See our Google reviews <ArrowRight size={16} /></a> : dealership.facebookUrl ? <a className="home-text-link" href={dealership.facebookUrl} target="_blank" rel="noreferrer">See our Facebook page <ArrowRight size={16} /></a> : <span className="review-note">Verified review profile to be connected.</span>}</div><div className="review-placeholder"><strong>No verified reviews published</strong><p>Customer testimonials will only be shown after an authentic source is connected.</p><div className="review-source"><Sparkles size={16} /> Authentic customer feedback only</div></div></div></section>

      <section className="contact-cta" aria-labelledby="contact-title"><div className="shell contact-cta-inner"><div><p className="home-eyebrow">Ready when you are</p><h2 id="contact-title">Let’s find the<br /><em>right vehicle.</em></h2></div><div className="contact-cta-copy"><p>{publicSettings.description || 'Tell us what you’re looking for, ask a question, or come see what’s on the lot. We’ll make the next step simple.'}</p><div className="contact-cta-actions"><Link className="button button-accent" href="/contact">Start a conversation <ArrowRight size={16} /></Link>{publicSettings.phone && <a className="contact-phone" href={phoneHref}><Phone size={17} /> {publicSettings.phone}</a>}</div></div></div></section>
    </main>

    <PublicFooter />

    <footer className="home-footer"><div className="shell footer-main"><div className="footer-brand"><Image src="/Glossy Singh Motors Badge Logo.png" width={122} height={59} alt="Singh Motors" /><p>Quality vehicles.<br />Clear answers.</p></div><div className="footer-column"><h3>Explore</h3><Link href="/inventory">Inventory</Link><Link href="/financing">Financing</Link><Link href="/about">About us</Link><Link href="/contact">Contact</Link></div><div className="footer-column"><h3>Visit us</h3>{dealership.mapsUrl ? <a href={dealership.mapsUrl} target="_blank" rel="noreferrer"><MapPin size={14} /> {dealership.address}</a> : <span><MapPin size={14} /> {dealership.address}</span>}<span><Clock3 size={14} /> {dealership.hours[0]}</span><span>{dealership.hours[1]} · {dealership.hours[2]}</span><a href={dealership.phoneHref}><Phone size={14} /> {dealership.phone}</a>{dealership.email && <a href={`mailto:${dealership.email}`}>{dealership.email}</a>}</div><div className="footer-column footer-social"><h3>Connect</h3>{dealership.facebookUrl ? <a href={dealership.facebookUrl} target="_blank" rel="noreferrer"><Facebook size={15} /> Facebook</a> : <span className="footer-placeholder">Facebook page to be added</span>}{dealership.messengerUrl ? <a href={dealership.messengerUrl} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Messenger</a> : <span className="footer-placeholder">Messenger to be added</span>}<Link href="/admin/login">Staff login</Link></div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} Singh Motors. All rights reserved.</span>{dealership.contactDetailsArePlaceholder && <span className="footer-placeholder">Contact details shown are placeholders until confirmed.</span>}</div></footer>
    <div className="legal-footer-links"><Link href="/appointments">Book an appointment</Link><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Service</Link></div>{publicSettings.phone && <a className="floating-contact" href={phoneHref} aria-label={`Call ${publicSettings.name} at ${publicSettings.phone}`}><Phone size={19} /><span>Talk to us</span></a>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
  </>;
}
