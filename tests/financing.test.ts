import assert from 'node:assert/strict';
import test from 'node:test';
import { FinancingValidationError, normalizeFinancingRequest } from '../lib/financing';

const valid = { fullName: 'Alex Customer', location: 'Chicago, IL', phone: '(555) 123-4567', vehicleId: '11111111-1111-4111-8111-111111111111', consentToContact: true, idempotencyKey: '22222222-2222-4222-8222-222222222222' };

test('financing validation preserves contact details and vehicle association', () => {
  assert.deepEqual(normalizeFinancingRequest(valid), { full_name: 'Alex Customer', location: 'Chicago, IL', phone: '(555) 123-4567', vehicle_id: valid.vehicleId, consent_to_contact: true, idempotency_key: valid.idempotencyKey });
});

test('financing validation requires explicit consent and valid contact fields', () => {
  assert.throws(() => normalizeFinancingRequest({ ...valid, consentToContact: false }), FinancingValidationError);
  assert.throws(() => normalizeFinancingRequest({ ...valid, phone: 'not a phone' }), FinancingValidationError);
  assert.throws(() => normalizeFinancingRequest({ ...valid, vehicleId: 'not-a-uuid' }), FinancingValidationError);
});
