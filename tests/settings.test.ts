import assert from 'node:assert/strict';
import test from 'node:test';
import { settingsPayload } from '../lib/settings';

const hours = [
  { day: 'Monday', open: '09:00', close: '16:00' }, { day: 'Tuesday', open: '09:00', close: '16:00' },
  { day: 'Wednesday', open: '09:00', close: '16:00' }, { day: 'Thursday', open: '09:00', close: '16:00' },
  { day: 'Friday', open: '09:00', close: '17:00' }, { day: 'Saturday', open: '09:00', close: '13:00' }, { day: 'Sunday', open: '', close: '', closed: true },
];

test('settings payload keeps public profile fields and normalizes services', () => {
  const payload = settingsPayload({ name: 'Singh Motors', email: 'OWNER@EXAMPLE.COM', businessHours: hours, websiteUrl: 'https://www.singhmotor.com', services: [' Used cars ', '', 'Financing'], timezone: 'America/Chicago' });
  assert.equal(payload.email, 'owner@example.com');
  assert.deepEqual(payload.services, ['Used cars', 'Financing']);
  assert.equal(payload.business_hours.length, 7);
});

test('settings payload rejects unsafe profile URLs and duplicate hours', () => {
  assert.throws(() => settingsPayload({ name: 'Singh Motors', businessHours: hours, facebookUrl: 'http://example.com' }), /HTTPS URL/);
  assert.throws(() => settingsPayload({ name: 'Singh Motors', businessHours: [...hours, { day: 'Monday', open: '09:00', close: '16:00' }] }), /Business hours/);
  assert.throws(() => settingsPayload({ name: 'Singh Motors', businessHours: hours, timezone: 'Not/AZone' }), /Timezone/);
});
