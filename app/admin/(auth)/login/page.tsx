import { redirect } from 'next/navigation';
import { getStaffContext } from '@/lib/api-auth';
import AdminLoginForm from '@/components/AdminLoginForm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  if (await getStaffContext()) redirect('/admin');
  return <AdminLoginForm />;
}
