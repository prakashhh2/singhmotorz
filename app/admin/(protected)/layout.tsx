import { getStaffContext } from '@/lib/api-auth';
import { redirect } from 'next/navigation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  if (!await getStaffContext()) redirect('/admin/login');
  return children;
}
