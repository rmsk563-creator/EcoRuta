import { distanceBetween } from '../navigation/routeProgress';
import type { ExplorePlace } from '../services/geoapify/types';

export function licensedPlacePhoto(place: Pick<ExplorePlace, 'label' | 'coordinates'>) {
  const label = place.label.trim().toLocaleLowerCase('es').replace(/\s+/g, ' ');
  const park = ['parque kennedy', 'parque john f. kennedy', 'parque john f kennedy'].includes(label);
  if (!park || distanceBetween(place.coordinates, { latitude: -12.12174, longitude: -77.03018 }) > 125) return null;
  return {
    path: 'places/parque-kennedy.jpg',
    alt: 'Vista del Parque Kennedy en Miraflores, Lima',
    author: 'Qwertymith',
    source: 'https://commons.wikimedia.org/wiki/File:Parque_Kennedy_de_Miraflores.jpg',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  };
}
