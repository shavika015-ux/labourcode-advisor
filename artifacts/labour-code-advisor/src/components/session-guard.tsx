import { useEffect } from 'react';
import { useClerk, useSession } from '@clerk/react';
import { useLocation } from 'wouter';
import { authApi } from '@/lib/auth';
import { sessionExpiredByChoice } from '@/pages/sign-in';

/** Sends team sessions that skipped the second step back to sign-in. */
export function SessionGuard() {
  const clerk = useClerk();
  const { isLoaded, isSignedIn, session } = useSession();
  const [location] = useLocation();
  const teamArea = location.startsWith('/portal/admin') || location.startsWith('/portal/staff');

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    if (sessionExpiredByChoice()) {
      localStorage.removeItem('lca-ephemeral');
      void clerk.signOut({ redirectUrl: `${base}/sign-in?role=client` });
      return;
    }
    if (!teamArea) return;
    void authApi<{ portal: string | null; verified: boolean }>('session')
      .then((result) => {
        if (!result.verified) void clerk.signOut({ redirectUrl: `${base}/sign-in?role=${result.portal}` });
      })
      .catch((error: unknown) => console.error('The session could not be checked.', error));
  }, [clerk, isLoaded, isSignedIn, session?.id, teamArea]);

  return null;
}
