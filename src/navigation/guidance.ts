import type { GpsFix } from './navigationEngine';
import type { Coordinates, RouteMode } from '../services/geoapify/types';
import { distanceBetween } from './routeProgress';

export class GuidanceEvidence {
  private departure: { first: number; sample: number; count: number } | null = null;
  private approach: number[] = [];
  private last = -Infinity;

  reset() {
    this.departure = null;
    this.approach = [];
    this.last = -Infinity;
  }

  observe(fix: GpsFix, deviation: number | null, destination: Coordinates, remaining: number, matched: boolean) {
    if (fix.timestamp <= this.last) return { offRoute: false, arrived: false };
    if (fix.timestamp - this.last > 12_000) this.reset();
    this.last = fix.timestamp;
    const accurate = fix.accuracy > 0 && fix.accuracy <= 20;
    const outside = accurate && deviation !== null && deviation >= Math.max(45, fix.accuracy * 2.5);
    const near = accurate && matched && remaining <= 30 && distanceBetween(fix, destination) <= 25;
    if (!outside) this.departure = null;
    else if (!this.departure) this.departure = { first: fix.timestamp, sample: fix.timestamp, count: 1 };
    else if (fix.timestamp - this.departure.sample >= 1000) {
      this.departure = { ...this.departure, sample: fix.timestamp, count: this.departure.count + 1 };
    }
    this.approach = near ? [...this.approach.slice(-1), fix.timestamp] : [];
    return {
      offRoute: Boolean(this.departure && this.departure.count >= 3 && fix.timestamp - this.departure.first >= 4000),
      arrived: this.approach.length === 2 && fix.timestamp - this.approach[0] >= 1000,
    };
  }
}

export interface VoiceOutput {
  speak(text: string): Promise<void>;
  cancel(): void;
}

export class ManeuverVoice {
  private announced = new Set<string>();
  private routeRevision = -1;

  constructor(private readonly output: VoiceOutput) {}

  cancel() { this.output.cancel(); }

  updateRoute(revision: number) {
    if (revision === this.routeRevision) return;
    this.cancel();
    this.announced.clear();
    this.routeRevision = revision;
  }

  announce(index: number, text: string, meters: number, mode: RouteMode) {
    if (meters > (mode === 'bicycle' ? 100 : 45)) return;
    const now = meters <= 5;
    const key = `${index}:${now ? 'now' : 'ahead'}`;
    if (this.announced.has(key)) return;
    this.announced.add(key);
    if (now) this.announced.add(`${index}:ahead`);
    this.cancel();
    void this.output.speak(text).catch(() => undefined);
  }

  arrival() {
    if (this.announced.has('arrival')) return;
    this.announced.add('arrival');
    this.cancel();
    void this.output.speak('Estás cerca de tu destino. Confirma la llegada cuando estés listo.').catch(() => undefined);
  }
}
