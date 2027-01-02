import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useStore } from '../state/app';
import { session } from '../state/session';

export function useAccount() {
  const signedIn = useStore(session) !== null;
  const query = useQuery({ queryKey: ['account'], queryFn: api.account, enabled: signedIn });
  return { ...query, data: signedIn ? query.data : undefined };
}
