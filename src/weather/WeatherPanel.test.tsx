import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

it('shares a forecast between entry points and opens the same details with official links', async () => {
  vi.stubEnv('VITE_ENVIRONMENT_API_URL', 'https://weather.example.invalid');
  const now = Date.now();
  const fetch = vi.fn().mockResolvedValue(Response.json({
    updatedAt: new Date(now).toISOString(), checkedAt: now, expires: now + 3_600_000, stale: false,
    steps: [{ time: new Date(now).toISOString(), temperature: 21, symbol: 'fair_day', rain1h: 0, uv: 4 }],
  }));
  vi.stubGlobal('fetch', fetch);
  try {
    const { WeatherPanel } = await import('./WeatherPanel');
    render(<><WeatherPanel compact /><WeatherPanel /></>);
    await waitFor(() => expect(screen.getAllByText('21°')).toHaveLength(2));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe('https://weather.example.invalid/v1/weather?zone=lima');
    expect(fetch.mock.calls[0][1].credentials).toBe('omit');
    fireEvent.click(screen.getByRole('button', { name: /Clima en Lima Centro/ }));
    expect(screen.getByText('UV de cielo despejado')).toBeInTheDocument();
    expect(screen.getByText('0 mm')).toBeInTheDocument();
    expect(screen.getByText('Calidad del aire · SENAMHI')).toHaveAttribute('href', 'https://www.senamhi.gob.pe/main.php?p=calidad-del-aire');
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
