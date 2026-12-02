import { useEffect, useState } from 'react';
import { readAccountAvatar } from '../services/auth/accountLocal';

export function useAccountAvatar(uid: string | undefined) {
  const [photo, setPhoto] = useState<{ uid: string; value: string | null }>();
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    void readAccountAvatar(uid).then((value) => { if (alive) setPhoto({ uid, value }); }).catch(() => undefined);
    return () => { alive = false; };
  }, [uid]);
  return {
    avatar: photo?.uid === uid ? photo?.value ?? null : null,
    setAvatar(value: string | null) { if (uid) setPhoto({ uid, value }); },
  };
}
