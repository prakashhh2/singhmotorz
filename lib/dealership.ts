const phone = process.env.NEXT_PUBLIC_DEALERSHIP_PHONE || '';
const hours = (process.env.NEXT_PUBLIC_DEALERSHIP_HOURS || '').split('|').map((item) => item.trim()).filter(Boolean);

export const dealership = {
  name: 'Singh Motors',
  location: process.env.NEXT_PUBLIC_DEALERSHIP_LOCATION || '',
  address: process.env.NEXT_PUBLIC_DEALERSHIP_ADDRESS || '',
  phone,
  phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  email: process.env.NEXT_PUBLIC_DEALERSHIP_EMAIL || '',
  mapsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MAPS_URL || '',
  facebookUrl: process.env.NEXT_PUBLIC_DEALERSHIP_FACEBOOK_URL || '',
  messengerUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MESSENGER_URL || '',
  googleReviewsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_GOOGLE_REVIEWS_URL || '',
  hours: hours.length ? hours : ['Hours to be confirmed.', '', ''],
  contactDetailsArePlaceholder: !phone || !process.env.NEXT_PUBLIC_DEALERSHIP_ADDRESS || !process.env.NEXT_PUBLIC_DEALERSHIP_EMAIL,
} as const;
