const phone = process.env.NEXT_PUBLIC_DEALERSHIP_PHONE || '(985) 606-2551';
const hours = (process.env.NEXT_PUBLIC_DEALERSHIP_HOURS || '').split('|').map((item) => item.trim()).filter(Boolean);

export const dealership = {
  name: 'Singh Motors',
  location: process.env.NEXT_PUBLIC_DEALERSHIP_LOCATION || 'Tickfaw, Louisiana',
  address: process.env.NEXT_PUBLIC_DEALERSHIP_ADDRESS || '51299 Highway 51 S, Tickfaw, LA 70466',
  phone,
  phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  email: process.env.NEXT_PUBLIC_DEALERSHIP_EMAIL || 'singhmotors101@gmail.com',
  mapsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MAPS_URL || 'https://www.google.com/maps/search/?api=1&query=Singh+Motors+Tickfaw&query_place_id=ChIJATkmdA8ZJ4YRMbqMM5xjTok',
  facebookUrl: process.env.NEXT_PUBLIC_DEALERSHIP_FACEBOOK_URL || '',
  messengerUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MESSENGER_URL || '',
  googleReviewsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_GOOGLE_REVIEWS_URL || '',
  hours: hours.length ? hours : ['Mon–Thu 9:00 AM–4:00 PM', 'Fri 9:00 AM–5:00 PM', 'Sat 9:00 AM–1:00 PM · Sun closed'],
  contactDetailsArePlaceholder: false,
} as const;
