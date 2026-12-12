export function safeAdminRedirect(value: string | null | undefined) {
  if (!value || !value.startsWith('/admin') || value.startsWith('//') || value === '/admin/login') return '/admin';
  return value;
}
