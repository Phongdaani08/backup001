'use client';

import { useRouter } from 'next/navigation';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { LoginCard } from '@/features/auth/components/LoginCard';

export default function LoginPage() {
  const router = useRouter();

  return (
    <AuthShell>
      <LoginCard onSuccess={() => router.push('/chat')} />
    </AuthShell>
  );
}
