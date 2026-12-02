import { estimateMobility, whatsappReport } from './previewMobility';

it('estimates both modes and only assigns avoided emissions for a confirmed replacement', () => {
  expect(estimateMobility('4,5', true)).toEqual({ co2Kg: 0.9, walk: 60, bicycle: 18 });
  expect(estimateMobility('4.5', false)?.co2Kg).toBeNull();
  for (const value of ['', ' ', '0', '-1', '2e1', '201', '1.000']) expect(estimateMobility(value, true)).toBeNull();
});

it('only prepares a WhatsApp link for a valid destination and keeps the message intact', () => {
  expect(whatsappReport('', 'Ciclovía')).toBeNull();
  expect(whatsappReport('https://example.com', 'Ciclovía')).toBeNull();
  const url = new URL(whatsappReport('+51 900 000 000', 'Vía cerrada & revisada')!);
  expect(url.origin).toBe('https://wa.me');
  expect(url.pathname).toBe('/51900000000');
  expect(url.searchParams.get('text')).toBe('Vía cerrada & revisada');
});

it('uses the licensed park photo only for the matching public location', async () => {
  const { licensedPlacePhoto } = await import('./placePhoto');
  const label = 'Parque John F. Kennedy';
  expect(licensedPlacePhoto({ label, coordinates: { latitude: -12.12178, longitude: -77.03042 } })?.author).toBe('Qwertymith');
  expect(licensedPlacePhoto({ label, coordinates: { latitude: -12.07222, longitude: -77.01044 } })).toBeNull();
  expect(licensedPlacePhoto({ label: 'Estacionamiento Parque Kennedy', coordinates: { latitude: -12.12178, longitude: -77.03042 } })).toBeNull();
});
