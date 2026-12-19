'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LoginForm } from '@/components/auth';
import { useSession } from '@/lib/queries';

export default function LoginPage() {
  const router = useRouter();
  const signedIn = useSession() !== null;
  useEffect(() => {
    if (signedIn) router.replace('/');
  }, [signedIn, router]);
  return signedIn ? null : <LoginForm />;
}
