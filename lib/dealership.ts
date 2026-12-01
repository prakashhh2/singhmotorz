export const dealership = {
  name: 'Singh Motors',
  location: 'Tickfaw, Louisiana',
  address: process.env.NEXT_PUBLIC_DEALERSHIP_ADDRESS || '123 Highway 1045, Tickfaw, LA 70466',
  phone: process.env.NEXT_PUBLIC_DEALERSHIP_PHONE || '(985) 555-0142',
  phoneHref: `tel:${(process.env.NEXT_PUBLIC_DEALERSHIP_PHONE || '9855550142').replace(/[^\d+]/g, '')}`,
  email: process.env.NEXT_PUBLIC_DEALERSHIP_EMAIL || '',
  mapsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MAPS_URL || '',
  facebookUrl: process.env.NEXT_PUBLIC_DEALERSHIP_FACEBOOK_URL || '',
  messengerUrl: process.env.NEXT_PUBLIC_DEALERSHIP_MESSENGER_URL || '',
  googleReviewsUrl: process.env.NEXT_PUBLIC_DEALERSHIP_GOOGLE_REVIEWS_URL || '',
  hours: [
    'Mon–Fri 9am–6pm',
    'Sat 9am–3pm',
    'Sun closed',
  ],
  contactDetailsArePlaceholder: !(
    process.env.NEXT_PUBLIC_DEALERSHIP_ADDRESS &&
    process.env.NEXT_PUBLIC_DEALERSHIP_PHONE &&
    process.env.NEXT_PUBLIC_DEALERSHIP_EMAIL
  ),
} as const;
