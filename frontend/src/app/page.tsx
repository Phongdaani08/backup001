'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to login by default
    // In production, check auth token and redirect to /chat if authenticated
    router.push('/login');
  }, [router]);

  return null;
}
