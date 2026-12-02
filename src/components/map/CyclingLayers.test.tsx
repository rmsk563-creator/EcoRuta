import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { parseCyclingData, useCyclingLayers } from './CyclingLayers';

const point = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-77.03, -12.12] },
  properties: { osm: 'node/7', zone: 'Miraflores' },
};
const sample = { type: 'FeatureCollection', features: [point, point,
  { ...point, geometry: { type: 'Point', coordinates: [NaN, -12.12] } },
  { ...point, geometry: { type: 'Point', coordinates: [-78, -12.12] } },
] };

afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

it('drops duplicate, non-finite and out-of-pilot features', () => {
  expect(parseCyclingData(sample, 'parking').features).toEqual([point]);
  expect(parseCyclingData(sample, 'cycleways').features).toEqual([]);
});

it('loads a layer on demand, hides it during navigation and restores the saved choice', async () => {
  const request = vi.fn().mockResolvedValue(Response.json(sample));
  vi.stubGlobal('fetch', request);
  const { result, rerender, unmount } = renderHook(({ active }) => useCyclingLayers(active), {
    initialProps: { active: true },
  });
  expect(request).not.toHaveBeenCalled();
  act(() => result.current.toggle('parking'));
  await waitFor(() => expect(result.current.parking).toBeDefined());
  expect(result.current.cycleways).toBeUndefined();
  rerender({ active: false });
  expect(result.current.parking).toBeUndefined();
  rerender({ active: true });
  expect(result.current.parking).toBeDefined();
  unmount();
  const reopened = renderHook(() => useCyclingLayers(true));
  expect(reopened.result.current.enabled.parking).toBe(true);
  expect(request).toHaveBeenCalledTimes(1);
});

it('accepts expanded coverage and only displays documented bicycle repair points', () => {
  const workshop = { ...point, geometry: { type: 'Point', coordinates: [-77.065, -12.09] },
    properties: { ...point.properties, zone: 'San Isidro', kind: 'workshop' } };
  expect(parseCyclingData({ ...sample, features: [workshop, point] }, 'services').features).toEqual([workshop]);
});
