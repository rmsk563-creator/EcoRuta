import { useEffect, useRef, useState } from 'react';
import { defaultMobilityProfile, mobilityChanged, type MobilityProfile } from '../data/personalization';
import { useOptionalEcoRutaData } from '../state/DataContext';

export function useMobilityProfile(uid?: string) {
  const data = useOptionalEcoRutaData();
  const source = useRef(data);
  source.current = data;
  const ready = Boolean(data?.ready);
  const [loaded, setLoaded] = useState<{ uid: string; profile?: MobilityProfile; failed?: boolean }>();
  useEffect(() => {
    if (!uid || !ready) return;
    let current = 0;
    let active = true;
    const refresh = () => {
      const revision = ++current;
      void source.current?.readMobility?.(uid).then(profile => {
        if (active && current === revision) setLoaded({uid, profile});
      }).catch(() => { if (active && current === revision) setLoaded({ uid, failed: true }); });
    };
    refresh();
    window.addEventListener(mobilityChanged, refresh);
    return () => { active = false; window.removeEventListener(mobilityChanged, refresh); };
  }, [uid, ready]);

  return {
    profile: uid && loaded?.uid === uid ? loaded.profile ?? defaultMobilityProfile : defaultMobilityProfile,
    ready: Boolean(uid && ready && loaded?.uid === uid && !loaded?.failed),
    error: uid && loaded?.uid === uid && loaded.failed ? 'No se pudo leer tu personalización.' : '',
    async save(profile?: MobilityProfile) {
      if (!uid || !ready || !source.current) throw new Error('Preferencias no disponibles.');
      await source.current.writeMobility(uid, profile);
      setLoaded(current => current?.uid === uid ? {uid, profile} : current);
    },
  };
}
