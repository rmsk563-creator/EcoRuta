import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapErrorBoundary } from './MapErrorBoundary';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MapErrorBoundary', () => {
  it('keeps the application usable and can retry after a map failure', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldFail = true;

    function UnstableMap() {
      if (shouldFail) throw new Error('MapLibre failed');
      return <div>Mapa recuperado</div>;
    }

    render(<MapErrorBoundary><UnstableMap /></MapErrorBoundary>);

    expect(screen.getByRole('heading', { name: /mapa no pudo mostrarse/i })).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByRole('button', { name: /reintentar mapa/i }));

    expect(screen.getByText('Mapa recuperado')).toBeInTheDocument();
  });

  it.each([true, false])('explains the WebGL 2 requirement with planner access set to %s', (canPlanWithoutMap) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    function UnsupportedMap(): never {
      throw new Error('WebGL2 is required to display this map');
    }

    render(<MapErrorBoundary canPlanWithoutMap={canPlanWithoutMap}><UnsupportedMap /></MapErrorBoundary>);

    expect(screen.getByRole('heading', { name: 'El mapa interactivo necesita WebGL 2.' })).toBeInTheDocument();
    expect(screen.getByText('El navegador no pudo iniciar los gráficos del mapa. Si el problema continúa, abre EcoRuta en un navegador compatible con WebGL 2.')).toBeInTheDocument();
    const plannerHint = screen.queryByText('Puedes buscar un origen y un destino y calcular la ruta sin ver el mapa.');
    if (canPlanWithoutMap) expect(plannerHint).toBeInTheDocument();
    else expect(plannerHint).toBeNull();
    expect(screen.getByRole('button', { name: /reintentar mapa/i })).toBeInTheDocument();
  });
});
