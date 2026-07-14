'use client';

import { useRouter } from 'next/navigation';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { ForgotPasswordCard } from '@/features/auth/components/ForgotPasswordCard';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const handleBackToLogin = () => {
    router.push('/login');
  };

  return (
    <AuthShell>
      <ForgotPasswordCard onBackToLogin={handleBackToLogin} />
    </AuthShell>
  );
}
