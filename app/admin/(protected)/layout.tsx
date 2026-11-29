import { getStaffContext } from '@/lib/api-auth';
import { redirect } from 'next/navigation';

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  if (!await getStaffContext()) redirect('/admin/login');
  return children;
}
