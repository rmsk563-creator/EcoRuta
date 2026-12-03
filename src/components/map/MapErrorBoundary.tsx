import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react';

interface MapErrorBoundaryProps {
  children: ReactNode;
  canPlanWithoutMap?: boolean;
}

interface MapErrorBoundaryState {
  failure: 'graphics' | 'render' | null;
  retryKey: number;
}

export class MapErrorBoundary extends Component<MapErrorBoundaryProps, MapErrorBoundaryState> {
  state: MapErrorBoundaryState = { failure: null, retryKey: 0 };

  static getDerivedStateFromError(error: unknown): Partial<MapErrorBoundaryState> {
    return { failure: error instanceof Error && /\bWebGL\s*2 is required\b/i.test(error.message) ? 'graphics' : 'render' };
  }

  componentDidCatch(error: Error, details: ErrorInfo) {
    console.error('[EcoRuta] El mapa se recuperó de un error de renderizado.', error, details);
  }

  private retry = () => {
    this.setState(({ retryKey }) => ({ failure: null, retryKey: retryKey + 1 }));
  };

  render() {
    if (this.state.failure) {
      const graphicsUnavailable = this.state.failure === 'graphics';
      return (
        <div className="map-recovery" role="alert">
          <span className="map-recovery__icon"><AlertTriangle aria-hidden="true" /></span>
          <div>
            <h2>{graphicsUnavailable ? 'El mapa interactivo necesita WebGL 2.' : 'El mapa no pudo mostrarse.'}</h2>
            {graphicsUnavailable
              ? <p>El navegador no pudo iniciar los gráficos del mapa. Si el problema continúa, abre EcoRuta en un navegador compatible con WebGL 2.</p>
              : <p>Tus puntos y datos locales siguen disponibles. Puedes intentar cargar el mapa nuevamente.</p>}
            {graphicsUnavailable && this.props.canPlanWithoutMap &&
              <p>Puedes buscar un origen y un destino y calcular la ruta sin ver el mapa.</p>}
            <button type="button" className="button button--primary button--small" onClick={this.retry}>
              <RefreshCw aria-hidden="true" /> Reintentar mapa
            </button>
          </div>
        </div>
      );
    }

    return <Fragment key={this.state.retryKey}>{this.props.children}</Fragment>;
  }
}
