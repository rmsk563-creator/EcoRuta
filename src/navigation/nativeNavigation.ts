import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { ForegroundFix } from './foregroundGps';
import type { NavigationEngine, NavigationSession } from './navigationEngine';

interface NativeCheckpoint {
  fixes: ForegroundFix[];
  truncated: boolean;
  tracking: boolean;
  arrived: boolean;
  error?: 'denied' | 'approximate' | 'unavailable' | 'storage';
}

interface NativeRoute {
  id: string;
  revision: number;
  since: number;
  lines: number[][][];
  destination: number[];
  routeMeters: number;
  routeSeconds: number;
  maneuvers: NonNullable<NavigationSession['route']['maneuvers']>;
  position?: number;
  bicycle: boolean;
  voice: boolean;
}

interface NavigationLocationBridge {
  begin(route: NativeRoute): Promise<void>;
  read(options: { id: string; after?: number }): Promise<NativeCheckpoint>;
  acknowledge(options: { id: string; through: number }): Promise<void>;
  suspend(options: { id: string; preserveActivity?: boolean }): Promise<void>;
  activityPhase(options: { id: string; phase: 'paused' | 'finished' | 'recalculating' | 'settled' }): Promise<void>;
  setVoice(options: { id: string; enabled: boolean }): Promise<void>;
  addListener(event: 'checkpoint', listener: (event: { id: string }) => void): Promise<PluginListenerHandle>;
  addListener(event: 'openNavigation', listener: () => void): Promise<PluginListenerHandle>;
}

const native = registerPlugin<NavigationLocationBridge>('EcoNativeNavigation');
export const supportsNativeNavigation = Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('EcoNativeNavigation');

export function createNativeDrain(
  bridge: Pick<NavigationLocationBridge, 'read' | 'acknowledge'>,
  id: string,
  onFix: (fix: ForegroundFix) => Promise<void>,
) {
  let cursor = 0;
  let pending: Promise<NativeCheckpoint> | null = null;
  return () => {
    if (pending) return pending;
    pending = (async () => {
      let truncated = false;
      while (true) {
        const checkpoint = await bridge.read({ id, after: cursor });
        truncated ||= checkpoint.truncated;
        for (const fix of checkpoint.fixes) {
          if (fix.timestamp <= cursor) continue;
          await onFix(fix);
          cursor = fix.timestamp;
        }
        if (checkpoint.fixes.length) await bridge.acknowledge({ id, through: cursor });
        if (checkpoint.fixes.length < 240) return { ...checkpoint, truncated };
      }
    })().finally(() => { pending = null; });
    return pending;
  };
}

export async function recoverNativeNavigation(engine: NavigationEngine) {
  const view = await engine.read();
  if (!supportsNativeNavigation || view?.session.status !== 'paused') return view;
  const { id } = view.session;
  await native.suspend({ id });
  const drain = createNativeDrain(native, id, async (fix) => { await engine.ingest(id, fix, 'recovery'); });
  await drain();
  return engine.read();
}

export async function watchNativeNavigation(
  session: NavigationSession,
  voice: boolean,
  onFix: (fix: ForegroundFix) => Promise<void>,
  onState: (state: NativeCheckpoint) => void,
  onError: (error: unknown) => void,
) {
  const { id, route, endpoints } = session;
  const { geometry } = route;
  const destination = endpoints?.destination.coordinates;
  const drain = createNativeDrain(native, id, onFix);
  const poll = () => {
    if (!document.hidden) void drain().then(onState, onError);
  };
  const listener = await native.addListener('checkpoint', (event) => { if (event.id === id) poll(); });
  try {
    await native.begin({
      id, revision: session.routeRevision ?? 0, since: session.updatedAt,
      lines: geometry.type === 'LineString' ? [geometry.coordinates as number[][]] : geometry.coordinates as number[][][],
      destination: destination ? [destination.longitude, destination.latitude] : [],
      routeMeters: route.distanceMeters, routeSeconds: route.durationSeconds, maneuvers: route.maneuvers ?? [],
      position: session.routePositionMeters ?? undefined, bicycle: route.mode === 'bicycle', voice,
    });
  } catch (reason) {
    await listener.remove();
    throw reason;
  }
  document.addEventListener('visibilitychange', poll);
  document.addEventListener('resume', poll);
  poll();
  return {
    poll,
    async flush() { await drain(); },
    async close() {
      document.removeEventListener('visibilitychange', poll);
      document.removeEventListener('resume', poll);
      await listener.remove();
    },
  };
}

export function suspendNativeNavigation(id: string, preserveActivity = false) {
  return native.suspend(preserveActivity ? { id, preserveActivity } : { id });
}

export function setNativeActivityPhase(id: string, phase: 'paused' | 'finished' | 'recalculating' | 'settled') {
  if (supportsNativeNavigation) void native.activityPhase({ id, phase }).catch(() => undefined);
}

export function listenForNavigationActivity(open: () => void) {
  if (supportsNativeNavigation) void native.addListener('openNavigation', open).catch(() => undefined);
}
export function setNativeNavigationVoice(id: string, enabled: boolean) { return native.setVoice({ id, enabled }); }
