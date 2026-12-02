export const zones = {
  lima: { name: 'Lima Centro', lat: -12.0459, lon: -77.0306 },
  miraflores: { name: 'Miraflores', lat: -12.1217, lon: -77.0303 },
  barranco: { name: 'Barranco', lat: -12.1493, lon: -77.0211 },
} as const;

export type Zone = keyof typeof zones;
export const isZone = (value: string): value is Zone => Object.hasOwn(zones, value);

type MetPeriod = { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };
type MetStep = {
  time: string;
  data: { instant: { details: Record<string, number> }; next_1_hours?: MetPeriod; next_6_hours?: MetPeriod };
};

export function normalizeForecast(input: unknown) {
  const { properties } = input as { properties: { meta: { updated_at: string }; timeseries: MetStep[] } };
  if (!Number.isFinite(Date.parse(properties.meta.updated_at))) throw new Error('Invalid forecast timestamp');
  const steps = properties.timeseries.flatMap(({ time, data }) => {
    if (!Number.isFinite(Date.parse(time))) return [];
    const d = data.instant.details;
    const value = (n: number | undefined) => Number.isFinite(n) ? n : undefined;
    return [{
      time,
      temperature: value(d.air_temperature),
      feelsLike: value(d.apparent_air_temperature),
      humidity: value(d.relative_humidity),
      wind: value(d.wind_speed),
      bearing: value(d.wind_from_direction),
      uv: value(d.ultraviolet_index_clear_sky),
      symbol: data.next_1_hours?.summary?.symbol_code ?? data.next_6_hours?.summary?.symbol_code,
      rain1h: value(data.next_1_hours?.details?.precipitation_amount),
      rain6h: value(data.next_6_hours?.details?.precipitation_amount),
    }];
  }).sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  if (!steps.length) throw new Error('Empty forecast');
  return { updatedAt: properties.meta.updated_at, steps };
}

export type Forecast = ReturnType<typeof normalizeForecast> & { checkedAt: number; expires: number; stale: boolean };
export type WeatherStep = Forecast['steps'][number];
export const limaDate = (time: string) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date(time));

export function forecastDays(steps: WeatherStep[], from: string) {
  const days = new Map<string, WeatherStep[]>();
  for (const step of steps) {
    const day = limaDate(step.time);
    if (day <= limaDate(from)) continue;
    const entries = days.get(day) ?? [];
    entries.push(step);
    days.set(day, entries);
  }
  return [...days.values()].slice(0, 5).map(entries => {
    const complete = entries.length === 24 && entries.every((step, i) =>
      step.temperature !== undefined && Date.parse(step.time) === Date.parse(entries[0].time) + i * 3_600_000);
    const temperatures = entries.map(step => step.temperature!);
    return {
      sample: entries[Math.floor(entries.length / 2)],
      low: complete ? Math.min(...temperatures) : undefined,
      high: complete ? Math.max(...temperatures) : undefined,
    };
  });
}

export function weatherAdvice(step: WeatherStep, stale: boolean) {
  if (stale) return ['El pronóstico guardado perdió vigencia. Consulta el pronóstico oficial antes de salir.'];
  return [
    (step.uv ?? 0) >= 3 && 'El UV de cielo despejado es de 3 o más. Considera sombra y protección solar.',
    (step.temperature ?? -Infinity) >= 30 && 'Se prevé calor. Considera una hora más fresca y lleva agua.',
    (step.rain1h ?? step.rain6h ?? 0) > 0 && 'Se prevé precipitación en el intervalo indicado. Considera llevar protección para lluvia.',
    (step.wind ?? 0) >= 10 && 'Se prevé viento fuerte. Considera su efecto en los tramos expuestos.',
  ].filter((message): message is string => Boolean(message));
}
