import AdminResetPasswordForm from '@/components/AdminResetPasswordForm';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Reset Password | Singh Motors', robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return <AdminResetPasswordForm resetPath="/reset-password" />;
}
