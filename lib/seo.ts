import type { DealershipSettings } from './settings';
import type { Vehicle } from './data';
import { money, miles } from './data';

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.singhmotor.com').replace(/\/+$/, '');

export function absoluteUrl(path = '/') {
  return new URL(path, `${siteUrl}/`).toString();
}

export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function vehicleLabel(vehicle: Vehicle) {
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ''}`.trim();
}

export function vehicleSeoDescription(vehicle: Vehicle, settings: DealershipSettings) {
  const description = vehicle.description?.trim();
  if (description) return description.length > 160 ? `${description.slice(0, 157).trimEnd()}...` : description;
  const state = [settings.city, settings.state].filter(Boolean).join(', ');
  const availability = vehicle.status === 'Pending' ? 'currently pending' : 'available';
  return `${vehicleLabel(vehicle)} ${availability} at ${settings.name}${state ? ` in ${state}` : ''}. ${money(vehicle.price)} with ${miles(vehicle.mileage)}.`;
}

export function dealershipStructuredData(settings: DealershipSettings) {
  const sameAs = [settings.facebookUrl, settings.instagramUrl, settings.tiktokUrl, settings.youtubeUrl, settings.whatsappUrl].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    '@id': `${siteUrl}/#dealership`,
    name: settings.name,
    url: siteUrl,
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    image: settings.socialImageUrl || absoluteUrl('/Glossy Singh Motors Badge Logo.png'),
    logo: absoluteUrl('/Glossy Singh Motors Badge Logo.png'),
    address: {
      '@type': 'PostalAddress',
      ...(settings.streetAddress ? { streetAddress: settings.streetAddress } : {}),
      ...(settings.city ? { addressLocality: settings.city } : {}),
      ...(settings.state ? { addressRegion: settings.state } : {}),
      ...(settings.zipCode ? { postalCode: settings.zipCode } : {}),
      ...(settings.country ? { addressCountry: settings.country } : {}),
    },
    ...(sameAs.length ? { sameAs } : {}),
    ...(settings.businessHours.length ? {
      openingHoursSpecification: settings.businessHours
        .filter((hour) => !hour.closed && hour.open && hour.close)
        .map((hour) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: `https://schema.org/${hour.day}`,
          opens: hour.open,
          closes: hour.close,
        })),
    } : {}),
  };
}

export function vehicleStructuredData(vehicle: Vehicle, settings: DealershipSettings, canonicalUrl: string) {
  const label = vehicleLabel(vehicle);
  const price = vehicle.deal?.discountedPrice ?? vehicle.price;
  const image = vehicle.image || absoluteUrl('/Glossy Singh Motors Badge Logo.png');
  const availability = vehicle.status === 'Pending' ? 'LimitedAvailability' : 'InStock';
  return {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Vehicle'],
    '@id': `${canonicalUrl}#vehicle`,
    name: label,
    description: vehicleSeoDescription(vehicle, settings),
    url: canonicalUrl,
    image: vehicle.images.length ? vehicle.images : [image],
    ...(vehicle.stock ? { sku: vehicle.stock } : {}),
    brand: { '@type': 'Brand', name: vehicle.make },
    model: vehicle.model,
    vehicleModelDate: String(vehicle.year),
    ...(vehicle.trim ? { vehicleConfiguration: vehicle.trim } : {}),
    ...(vehicle.body ? { bodyType: vehicle.body } : {}),
    ...(vehicle.color ? { color: vehicle.color } : {}),
    ...(vehicle.engine ? { vehicleEngine: { '@type': 'EngineSpecification', name: vehicle.engine } } : {}),
    ...(vehicle.transmission ? { vehicleTransmission: vehicle.transmission } : {}),
    ...(vehicle.fuelType ? { fuelType: vehicle.fuelType } : {}),
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: vehicle.mileage, unitCode: 'SMI' },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      price,
      priceCurrency: 'USD',
      availability: `https://schema.org/${availability}`,
      itemCondition: 'https://schema.org/UsedCondition',
      seller: { '@type': 'AutoDealer', name: settings.name, url: siteUrl },
    },
  };
}

export function breadcrumbStructuredData(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
