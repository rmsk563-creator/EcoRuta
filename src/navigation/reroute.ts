import type { Coordinates, RouteMode, RouteResult } from '../services/geoapify/types';
import type { NavigationEngine } from './navigationEngine';

type RouteRequest = (origin: Coordinates, destination: Coordinates, mode: RouteMode, signal: AbortSignal) => Promise<RouteResult>;

export class Reroute {
  private pending: AbortController | null = null;

  constructor(private readonly engine: NavigationEngine, private readonly request: RouteRequest) {}

  cancel() {
    this.pending?.abort();
    this.pending = null;
  }

  async run(id: string, revision: number, origin: Coordinates, destination: Coordinates, mode: RouteMode) {
    if (this.pending || !navigator.onLine) return null;
    const controller = new AbortController();
    this.pending = controller;
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      if (!await this.engine.reserveReroute(id, revision, Date.now()) || controller.signal.aborted || !navigator.onLine) return null;
      const route = await this.request(origin, destination, mode, controller.signal);
      if (this.pending !== controller || !navigator.onLine) return null;
      if (controller.signal.aborted) throw new Error('El recálculo tardó demasiado.');
      return await this.engine.replaceRoute(id, revision, route, controller.signal);
    } catch (error) {
      if (this.pending !== controller || !navigator.onLine) return null;
      if (controller.signal.aborted) throw new Error('El recálculo tardó demasiado.');
      throw error;
    } finally {
      clearTimeout(timer);
      if (this.pending === controller) this.pending = null;
    }
  }

  get running() { return this.pending !== null; }
}
