import { useQuery } from '@tanstack/react-query';
import { Redirect, useLocation } from 'wouter';

/** Sends visitors from old addresses, as set under SEO & redirects. */
export function Redirects() {
  const [location] = useLocation();
  const query = useQuery({
    queryKey: ['redirects'],
    queryFn: async (): Promise<{ from: string; to: string }[]> => {
      const response = await fetch('/api/cms/public/redirects');
      return response.ok ? response.json() : [];
    },
    staleTime: 60_000,
  });
  const match = query.data?.find((item) => item.from === location);
  return match ? <Redirect to={match.to} replace /> : null;
}
