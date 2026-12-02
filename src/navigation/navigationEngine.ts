import type { Coordinates, RouteResult } from '../services/geoapify/types';
import { distanceBetween, prepareRoute, projectPosition, validCoordinates } from './routeProgress';

export interface GpsFix extends Coordinates {
  timestamp: number;
  accuracy: number;
}

export interface NavigationSession {
  id: string;
  route: RouteResult;
  status: 'active' | 'paused' | 'finished';
  startedAt: number;
  updatedAt: number;
  finishedAt: number | null;
  activeMs: number;
  gpsDistanceMeters: number;
  routePositionMeters: number | null;
  endpoints?: { origin: import('../services/geoapify/types').PlaceSelection; destination: import('../services/geoapify/types').PlaceSelection };
  routeRevision?: number;
  nativeFixAt?: number;
  rerouteAttempts?: number;
  rerouteAt?: number;
  trace?: [number, number][][];
  tracePoints?: number;
  traceLimited?: boolean;
  reliableGpsMeters?: number;
  arrived?: boolean;
  disposition?: 'saved' | 'discarded';
}

export interface NavigationStore {
  load(): Promise<NavigationSession | null>;
  save(session: NavigationSession): Promise<void>;
  clear?(): Promise<void>;
}

const MAX_FIX_AGE_MS = 10_000;
const MAX_FIX_GAP_MS = 20_000;
const MAX_ACCURACY_METERS = 35;

export class NavigationEngine {
  private session: NavigationSession | null = null;
  private route: ReturnType<typeof prepareRoute> | null = null;
  private anchor: GpsFix | null = null;
  private lastFix: GpsFix | null = null;
  private lastSeen = -Infinity;
  private matchingBudget = 0;
  private onRoute = false;
  private queue = Promise.resolve();
  private loaded = false;

  constructor(
    private readonly store: NavigationStore,
    private readonly now = Date.now,
    private readonly makeId: () => string = () => crypto.randomUUID(),
  ) {}

  private run<T>(operation: () => Promise<T>) {
    const pending = this.queue.then(async () => {
      if (!this.loaded) {
        const saved = await this.store.load();
        if (saved) {
          this.route = prepareRoute(saved.route.geometry);
          // Recover at the last durable checkpoint. Time while closed is unknown.
          if (saved.status === 'active') await this.commit({ ...saved, status: 'paused' });
          else this.session = saved;
        }
        this.loaded = true;
      }
      return operation();
    });
    this.queue = pending.then(() => undefined, () => undefined);
    return pending;
  }

  private async commit(session: NavigationSession) {
    await this.store.save(structuredClone(session));
    this.session = session;
  }

  private time(session: NavigationSession) {
    return Math.max(session.updatedAt, this.now());
  }

  private advanceClock(session: NavigationSession, now: number) {
    return {
      ...session,
      updatedAt: now,
      activeMs: session.activeMs + (session.status === 'active' ? now - session.updatedAt : 0),
    };
  }

  private resetFixes() {
    this.anchor = null;
    this.lastFix = null;
    this.lastSeen = -Infinity;
    this.matchingBudget = 0;
    this.onRoute = false;
  }

  private snapshot() {
    const session = this.session;
    if (!session || !this.route) return null;
    const now = this.time(session);
    const remainingFraction = Math.max(0, 1 - (session.routePositionMeters ?? 0) / this.route.length);
    const remainingSeconds = session.route.durationSeconds * remainingFraction;
    return {
      session: structuredClone(this.advanceClock(session, now)),
      estimatedRemainingMeters: session.route.distanceMeters * remainingFraction,
      estimatedRemainingSeconds: remainingSeconds,
      estimatedArrivalAt: session.status === 'active' && this.onRoute && this.lastFix
        && now - this.lastFix.timestamp <= MAX_FIX_AGE_MS
        && session.routePositionMeters !== null
        ? now + remainingSeconds * 1000 : null,
    };
  }

  read() {
    return this.run(async () => this.snapshot());
  }

  reserveReroute(id: string, revision: number, now: number) {
    return this.run(async () => {
      const session = this.session;
      if (!session || session.id !== id || session.status !== 'active'
        || (session.routeRevision ?? 0) !== revision || (session.rerouteAttempts ?? 0) >= 5
        || (session.rerouteAt !== undefined && now - session.rerouteAt < 45_000)) return false;
      await this.commit({ ...session, rerouteAt: now, rerouteAttempts: (session.rerouteAttempts ?? 0) + 1 });
      return true;
    });
  }

  replaceRoute(id: string, revision: number, route: RouteResult, signal: AbortSignal) {
    return this.run(async () => {
      const session = this.session;
      if (signal.aborted || !session || session.id !== id || session.status !== 'active'
        || (session.routeRevision ?? 0) !== revision || session.route.mode !== route.mode) return null;
      if (![route.distanceMeters, route.durationSeconds].every((value) => Number.isFinite(value) && value > 0)) {
        throw new Error('Ruta recalculada inválida.');
      }
      const prepared = prepareRoute(route.geometry);
      await this.commit({
        ...this.advanceClock(session, this.time(session)), route: structuredClone(route),
        routeRevision: revision + 1, routePositionMeters: null,
      });
      this.route = prepared;
      this.matchingBudget = 0;
      this.onRoute = false;
      return this.snapshot();
    });
  }

  interruptGps(id: string) {
    return this.run(async () => {
      if (this.session?.id === id) {
        const previous = this.lastSeen;
        this.resetFixes();
        this.lastSeen = previous;
      }
    });
  }

  start(route: RouteResult, endpoints?: NavigationSession['endpoints']) {
    return this.run(async () => {
      if (this.session && !this.session.disposition) return this.snapshot();
      if (![route.distanceMeters, route.durationSeconds].every((value) => Number.isFinite(value) && value > 0)) {
        throw new Error('La ruta necesita distancia y duración estimadas válidas.');
      }
      const prepared = prepareRoute(route.geometry);
      const now = this.now();
      await this.commit({
        id: this.makeId(), route: structuredClone(route), status: 'active',
        startedAt: now, updatedAt: now, finishedAt: null, activeMs: 0,
        gpsDistanceMeters: 0, routePositionMeters: null, endpoints: structuredClone(endpoints),
        trace: [], tracePoints: 0, reliableGpsMeters: 0,
      });
      this.route = prepared;
      this.resetFixes();
      this.lastSeen = now - 1;
      return this.snapshot();
    });
  }

  pause(id: string) { return this.transition(id, 'paused'); }
  resume(id: string) { return this.transition(id, 'active'); }
  finish(id: string, arrived = false) { return this.transition(id, 'finished', arrived); }

  resolveFinished(id: string, disposition: 'saved' | 'discarded') {
    return this.run(async () => {
      const session = this.session;
      if (!session || session.id !== id || session.status !== 'finished') throw new Error('No hay un recorrido pendiente.');
      if (session.disposition) return;
      if (this.store.clear) {
        await this.store.clear();
        this.session = { ...session, disposition };
      } else await this.commit({ ...session, disposition });
    });
  }

  private transition(id: string, status: NavigationSession['status'], arrived = false) {
    return this.run(async () => {
      const session = this.session;
      if (!session || session.id !== id) return null;
      if (session.status === 'finished' || session.status === status) return this.snapshot();
      const now = this.time(session);
      await this.commit({
        ...this.advanceClock(session, now), status,
        finishedAt: status === 'finished' ? now : null,
        ...(status === 'finished' ? { arrived } : {}),
      });
      this.resetFixes();
      this.lastSeen = now - 1;
      return this.snapshot();
    });
  }

  ingest(id: string, fix: GpsFix, source?: 'native' | 'recovery') {
    return this.run(async () => {
      const session = this.session;
      const recovering = source === 'recovery' && session?.status === 'paused';
      if (!session || session.id !== id || (session.status !== 'active' && !recovering) || !this.route) {
        return { accepted: false, deviationMeters: null };
      }
      const now = this.time(session);
      if (source && (fix.timestamp <= (session.nativeFixAt ?? -Infinity) ||
          (recovering && fix.timestamp < session.updatedAt))) return { accepted: false, deviationMeters: null };
      if (!validCoordinates(fix) || !Number.isFinite(fix.timestamp)
        || fix.timestamp <= this.lastSeen || fix.timestamp < session.startedAt
        || fix.timestamp > now || (!source && now - fix.timestamp > MAX_FIX_AGE_MS)) {
        return { accepted: false, deviationMeters: null };
      }
      if (!Number.isFinite(fix.accuracy) || fix.accuracy <= 0 || fix.accuracy > MAX_ACCURACY_METERS) {
        this.resetFixes();
        this.lastSeen = fix.timestamp;
        return { accepted: false, deviationMeters: null };
      }
      const elapsed = this.lastFix ? (fix.timestamp - this.lastFix.timestamp) / 1000 : Infinity;
      const continuous = elapsed * 1000 <= MAX_FIX_GAP_MS;
      const speedCap = session.route.mode === 'bicycle' ? 15 : 4;
      const step = this.lastFix ? distanceBetween(this.lastFix, fix) : 0;
      if (continuous && this.lastFix && step > speedCap * elapsed + Math.max(fix.accuracy, this.lastFix.accuracy)) {
        this.lastSeen = fix.timestamp;
        return { accepted: false, deviationMeters: null };
      }
      let anchor = continuous ? this.anchor ?? fix : fix;
      const displacement = distanceBetween(anchor, fix);
      const measured = displacement >= Math.max(5, anchor.accuracy, fix.accuracy) ? displacement : 0;
      const reliable = measured && anchor.accuracy <= 20 && fix.accuracy <= 20 ? measured : 0;
      const previousTrace = session.trace ?? [];
      const append = !continuous || measured > 0 || previousTrace.length === 0;
      const tracePoints = session.tracePoints ?? 0;
      let trace = previousTrace;
      if (append && tracePoints < 4000) {
        const point: [number, number] = [fix.longitude, fix.latitude];
        if (!continuous || trace.length === 0) trace = [...trace, [point]];
        else trace = [...trace.slice(0, -1), [...trace.at(-1)!, point]];
      }
      if (measured) anchor = fix;
      const budget = Math.min(100, this.matchingBudget + measured);
      const projection = projectPosition(this.route, fix, session.routePositionMeters, 25 + budget * 2);
      const onRoute = projection.distance <= Math.max(25, fix.accuracy);
      const position = onRoute ? projection.along : session.routePositionMeters;
      const fixTime = source ? Math.max(session.updatedAt, fix.timestamp) : now;
      const clock = this.advanceClock(session, fixTime);
      await this.commit({
        ...clock,
        ...(source ? { nativeFixAt: fix.timestamp } : {}),
        ...(recovering ? { activeMs: session.activeMs + fixTime - session.updatedAt } : {}),
        gpsDistanceMeters: session.gpsDistanceMeters + measured,
        reliableGpsMeters: (session.reliableGpsMeters ?? 0) + reliable,
        trace, tracePoints: tracePoints + Number(trace !== previousTrace),
        traceLimited: session.traceLimited || (append && tracePoints >= 4000),
        routePositionMeters: position,
      });
      this.anchor = anchor;
      this.lastFix = fix;
      this.lastSeen = fix.timestamp;
      this.matchingBudget = onRoute && position !== session.routePositionMeters ? 0 : budget;
      this.onRoute = onRoute;
      return { accepted: true, deviationMeters: projection.deviation };
    });
  }
}
