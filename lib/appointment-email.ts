import { createSupabaseAdminClient } from './supabase/admin';
import { DealershipSettings } from './settings';

type AppointmentEmail = {
  id: string;
  reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  appointment_type: string;
  preferred_date: string;
  preferred_time: string;
  message: string;
  vehicle?: { year: number; make: string; model: string; trim?: string } | null;
};

function escapeHtml(value: string) { return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char)); }
function vehicleLabel(appointment: AppointmentEmail) { return appointment.vehicle ? `${appointment.vehicle.year} ${appointment.vehicle.make} ${appointment.vehicle.model} ${appointment.vehicle.trim || ''}`.trim() : 'No specific vehicle'; }
function shell(title: string, body: string) { return `<div style="font-family:Arial,sans-serif;color:#17211D;max-width:620px;margin:auto"><div style="background:#0B5738;padding:22px"><img src="${process.env.NEXT_PUBLIC_SITE_URL || ''}/Glossy%20Singh%20Motors%20Badge%20Logo.png" width="150" alt="Singh Motors"></div><div style="padding:28px;background:#f7f8f4"><h1 style="font-size:24px">${title}</h1>${body}<p style="color:#4E5E55;font-size:13px">Singh Motors · <a href="${process.env.NEXT_PUBLIC_SITE_URL || ''}">${process.env.NEXT_PUBLIC_SITE_URL || ''}</a></p></div></div>`; }

async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) throw new Error('Resend is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.');
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html }) });
  if (!response.ok) throw new Error(`Resend returned ${response.status}.`);
}

export async function sendAppointmentNotification(appointment: AppointmentEmail, settings: DealershipSettings, type: 'owner_new' | 'customer_received' | 'customer_confirmed' | 'customer_rescheduled' | 'customer_cancelled') {
  const client = createSupabaseAdminClient();
  const key = `${appointment.id}:${type}`;
  const { data: existing } = await client.from('email_notifications').select('id, status, attempts').eq('idempotency_key', key).maybeSingle();
  if (existing?.status === 'Sent') return;
  if (existing && Number(existing.attempts || 0) >= 3) return;
  const { data: notification, error: insertError } = existing ? { data: existing, error: null } : await client.from('email_notifications').insert({ appointment_id: appointment.id, notification_type: type, idempotency_key: key }).select('id').single();
  if (insertError || !notification) return;
  const vehicle = escapeHtml(vehicleLabel(appointment));
  const date = escapeHtml(appointment.preferred_date); const time = escapeHtml(appointment.preferred_time.slice(0, 5));
  const customer = `<p>Appointment reference: <strong>${escapeHtml(appointment.reference)}</strong></p><p><strong>Date:</strong> ${date}<br><strong>Time:</strong> ${time} (${escapeHtml(settings.timezone)})<br><strong>Type:</strong> ${escapeHtml(appointment.appointment_type)}<br><strong>Vehicle:</strong> ${vehicle}</p>`;
  let to = appointment.customer_email; let subject = `Singh Motors appointment ${appointment.reference}`; let html = shell('Appointment request received', `<p>Hi ${escapeHtml(appointment.customer_name)},</p>${customer}<p>Your request is pending staff confirmation. The requested time is not guaranteed until Singh Motors confirms it.</p>`);
  if (type === 'owner_new') { to = settings.appointmentNotificationEmail || settings.email; subject = `New appointment request · ${appointment.reference}`; html = shell('New appointment request', `${customer}<p><strong>Customer:</strong> ${escapeHtml(appointment.customer_name)}<br><strong>Email:</strong> ${escapeHtml(appointment.customer_email)}<br><strong>Phone:</strong> ${escapeHtml(appointment.customer_phone)}</p><p>${escapeHtml(appointment.message || 'No additional message.')}</p><p><a href="${process.env.NEXT_PUBLIC_SITE_URL || ''}/admin/appointments">Open admin appointments</a></p>`); }
  if (type === 'customer_confirmed') { subject = `Appointment confirmed · ${appointment.reference}`; html = shell('Your appointment is confirmed', `<p>Hi ${escapeHtml(appointment.customer_name)},</p>${customer}<p>Singh Motors has confirmed your appointment. We look forward to seeing you.</p>`); }
  if (type === 'customer_rescheduled') { subject = `Appointment rescheduled · ${appointment.reference}`; html = shell('Your appointment was rescheduled', `<p>Hi ${escapeHtml(appointment.customer_name)},</p>${customer}<p>Please contact us if this requested time no longer works for you.</p>`); }
  if (type === 'customer_cancelled') { subject = `Appointment cancelled · ${appointment.reference}`; html = shell('Your appointment was cancelled', `<p>Hi ${escapeHtml(appointment.customer_name)},</p>${customer}<p>This appointment request has been cancelled. Contact Singh Motors if you would like to request another time.</p>`); }
  const attempts = Number(existing?.attempts || 0) + 1;
  try { await sendEmail(to, subject, html); await client.from('email_notifications').update({ status: 'Sent', attempts, sent_at: new Date().toISOString(), last_error: null }).eq('id', notification.id); }
  catch (error) { await client.from('email_notifications').update({ status: 'Failed', attempts, last_error: error instanceof Error ? error.message : 'Email delivery failed.' }).eq('id', notification.id); }
}
