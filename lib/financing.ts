export class FinancingValidationError extends Error {}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const phonePattern = /^[+()\d\s.-]+$/;

function text(value: unknown) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

export function normalizeFinancingRequest(input: Record<string, unknown>) {
  const fullName = text(input.fullName);
  const location = text(input.location);
  const phone = text(input.phone);
  const vehicleId = text(input.vehicleId) || null;
  const idempotencyKey = text(input.idempotencyKey);

  if (fullName.length < 2 || fullName.length > 120) throw new FinancingValidationError('Please enter your full name.');
  if (location.length < 2 || location.length > 160) throw new FinancingValidationError('Please enter your city and state.');
  if (phone.length < 7 || phone.length > 30 || !phonePattern.test(phone) || phone.replace(/\D/g, '').length < 7) throw new FinancingValidationError('Please enter a valid phone number.');
  if (vehicleId && !uuidPattern.test(vehicleId)) throw new FinancingValidationError('That vehicle reference is invalid.');
  if (input.consentToContact !== true) throw new FinancingValidationError('Please consent to being contacted by Singh Motors.');
  if (!uuidPattern.test(idempotencyKey)) throw new FinancingValidationError('Please submit the form again.');

  return { full_name: fullName, location, phone, vehicle_id: vehicleId, consent_to_contact: true, idempotency_key: idempotencyKey };
}

export function isUuid(value: string) {
  return uuidPattern.test(value);
}
