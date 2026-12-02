import { CAR_CO2_KG_PER_KM } from './statistics';

export const estimatedSpeeds = { walk: 4.5, bicycle: 15 } as const;

export function estimateMobility(text: string, replacesCar: boolean) {
  if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(text.trim())) return null;
  const km = Number(text.replace(',', '.'));
  if (km < 0.01 || km > 200) return null;
  return {
    co2Kg: replacesCar ? km * CAR_CO2_KG_PER_KM : null,
    walk: km * 60 / estimatedSpeeds.walk,
    bicycle: km * 60 / estimatedSpeeds.bicycle,
  };
}

export function whatsappReport(phone: string, message: string) {
  const number = phone.trim().replace(/^\+/, '').replace(/[\s()-]/g, '');
  return /^[1-9]\d{7,14}$/.test(number)
    ? `https://wa.me/${number}?${new URLSearchParams({ text: message })}`
    : null;
}
