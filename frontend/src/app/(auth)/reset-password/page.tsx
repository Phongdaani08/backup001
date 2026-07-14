'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { ResetPasswordCard } from '@/features/auth/components/ResetPasswordCard';

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const handleBackToLogin = () => {
    router.push('/login');
  };

  const handleSuccess = () => {
    // Redirect to login after a short delay to show success message
    setTimeout(() => {
      router.push('/login');
    }, 2000);
  };

  // Redirect to login if no token is provided
  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  if (!token) {
    return null; // Will redirect
  }

  return (
    <AuthShell>
      <ResetPasswordCard 
        initialToken={token} 
        onSuccess={handleSuccess}
        onBackToLogin={handleBackToLogin} 
      />
    </AuthShell>
  );
}
