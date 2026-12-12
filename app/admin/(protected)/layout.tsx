import { getStaffContext } from '@/lib/api-auth';
import AdminNav from '@/components/AdminNav';
import { redirect } from 'next/navigation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const context = await getStaffContext();
  if (!context) redirect('/admin/login');
  return <div className="admin-shell"><aside className="admin-sidebar"><AdminNav user={{ name: context.user.name, email: context.user.email }} /></aside><div className="admin-main">{children}</div></div>;
}
