import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { AuthService, EcoRutaAuthUser } from '../services/auth/types';
import { searchLimaPlaces } from '../services/geoapify/client';
import { AuthProvider } from '../state/AuthContext';
import { EcoAiPage } from './EcoAiPage';

vi.mock('../services/geoapify/client', () => ({ searchLimaPlaces: vi.fn() }));

const verifiedUser: EcoRutaAuthUser = {
  uid: 'verified-user',
  email: 'persona@example.com',
  displayName: 'Persona',
  emailVerified: true,
};

function authService(): AuthService {
  return {
    subscribe(listener) {
      listener(verifiedUser);
      return () => undefined;
    },
    manageAccount: vi.fn(),
    register: vi.fn(),
    signIn: vi.fn(),
    resendEmailVerification: vi.fn(),
    refreshUser: vi.fn(),
    getIdToken: vi.fn(async () => 'firebase-id-token'),
    sendPasswordReset: vi.fn(),
    signOut: vi.fn(),
  };
}

function MapTarget() {
  const location = useLocation();
  const state = location.state as { destination?: { label?: string } } | null;
  return <h1>Mapa: {state?.destination?.label ?? 'sin destino'}</h1>;
}

function renderEcoAi(service = authService(), actionsEnabled = false) {
  return render(
    <MemoryRouter initialEntries={['/eco-ai']}>
      <AuthProvider configuredOverride serviceLoader={async () => service}>
        <Routes>
          <Route path="/eco-ai" element={<EcoAiPage apiUrlOverride="https://eco-ai.example.workers.dev" actionsEnabled={actionsEnabled} />} />
          <Route path="/" element={<MapTarget />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function renderEcoAiWithoutBackend(service = authService()) {
  return render(
    <MemoryRouter initialEntries={['/eco-ai']}>
      <AuthProvider configuredOverride serviceLoader={async () => service}>
        <Routes>
          <Route path="/eco-ai" element={<EcoAiPage apiUrlOverride="" />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

afterEach(() => vi.unstubAllGlobals());

describe('EcoAiPage secure flow', () => {
  it('stays disabled and explains the state when no secure backend is configured', async () => {
    renderEcoAiWithoutBackend();

    await waitFor(() => expect(screen.getByText(/pendiente de despliegue seguro/i)).toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /enviar mensaje/i })).toBeDisabled();
  });

  it('sends one Spanish message, keeps history off, and asks before opening Geoapify', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      answer: {
        reply: 'Puedo buscar Parque Kennedy con Geoapify. Confirma si deseas abrirlo en el mapa.',
        intent: 'destination_plan',
        destinationQuery: 'Parque Kennedy, Miraflores, Lima, Perú',
        requiresMapConfirmation: true,
      },
    })));
    vi.mocked(searchLimaPlaces).mockResolvedValue([{
      id: 'kennedy',
      label: 'Parque John F. Kennedy',
      detail: 'Miraflores, Lima, Perú',
      coordinates: { latitude: -12.1219, longitude: -77.0306 },
    }]);
    renderEcoAi();

    await waitFor(() => expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeEnabled());
    await user.type(screen.getByRole('textbox', { name: /mensaje para eco ia/i }), 'Quiero ir al Parque Kennedy caminando');
    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }));

    expect(await screen.findByText(/puedo buscar parque kennedy/i)).toBeInTheDocument();
    expect(localStorage.getItem('ecoruta.eco-ai.messages')).toBeNull();
    expect(searchLimaPlaces).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /ver en el mapa/i }));
    await waitFor(() => expect(searchLimaPlaces).toHaveBeenCalledWith('Parque Kennedy, Miraflores, Lima, Perú', expect.any(AbortSignal)));
    expect(await screen.findByRole('heading', { name: 'Mapa: Parque John F. Kennedy' })).toBeInTheDocument();
  });

  it('shows the free limit returned by the Worker without a fabricated answer', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(
      { error: 'Eco IA alcanzó temporalmente el límite gratuito. Inténtalo más tarde.' },
      { status: 429 },
    )));
    renderEcoAi();

    await waitFor(() => expect(screen.getByRole('button', { name: /beneficios tiene caminar/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /beneficios tiene caminar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/límite gratuito/i);
    expect(screen.queryByText(/respuesta generada/i)).not.toBeInTheDocument();
  });
});

it('cancels reception and ignores an answer returned after cancellation', async () => {
  const user = userEvent.setup();
  let complete!: (value: Response) => void;
  const response = new Promise<Response>(resolve => { complete = resolve; });
  const fetcher = vi.fn(() => response);
  vi.stubGlobal('fetch', fetcher);
  renderEcoAi();
  const prompt = () => screen.getByRole('button', { name: /beneficios tiene caminar/i });
  await waitFor(() => expect(prompt()).toBeEnabled());
  await user.click(prompt());
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  await user.click(screen.getByRole('button', {name: /detener recepción/i}));
  complete(Response.json({answer: {
    reply: 'Respuesta tardía',
    intent: 'mobility_guidance',
    destinationQuery: null,
    requiresMapConfirmation: false,
  }}));
  expect(screen.getByText(/recepción detenida/i)).toBeInTheDocument();
  expect(screen.queryByText('Respuesta tardía')).not.toBeInTheDocument();
});

it('waits for Firebase to restore the session before showing access or enabling the composer', async () => {
  const service = authService();
  let notify: Parameters<AuthService['subscribe']>[0] | undefined;
  service.subscribe = (listener) => {
    notify = listener;
    return () => undefined;
  };
  renderEcoAi(service);

  await waitFor(() => expect(notify).toBeDefined());
  expect(screen.getByText('Comprobando sesión…')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeDisabled();

  notify?.(verifiedUser);
  await waitFor(() => expect(screen.getByText('Disponible')).toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeEnabled();
});

it('offers sign-in once Firebase confirms there is no session', async () => {
  const service = authService();
  service.subscribe = (listener) => {
    listener(null);
    return () => undefined;
  };
  renderEcoAi(service);
  expect(await screen.findByText('Inicia sesión para conversar')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeDisabled();
});

it('distinguishes a Firebase initialization failure from a signed-out session', async () => {
  const service = authService();
  service.subscribe = () => { throw new Error('Initialization failed'); };
  renderEcoAi(service);
  expect(await screen.findByText('No se pudo comprobar tu sesión')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: /mensaje para eco ia/i })).toBeDisabled();
});

it('shows an action from v3 and does not contact Geoapify until a user confirms', async () => {
  const user = userEvent.setup();
  const fetcher = vi.fn().mockResolvedValue(Response.json({ answer: {
    reply: 'Puedo preparar la comparación.',
    intent: 'mobility_guidance', destinationQuery: null, requiresMapConfirmation: false,
    action: { kind: 'route', destination: 'Parque Kennedy' },
  } }));
  vi.stubGlobal('fetch', fetcher);
  vi.mocked(searchLimaPlaces).mockResolvedValue([]);
  renderEcoAi(authService(), true);
  const getComposer = () => screen.getByRole('textbox', {name: /mensaje para eco ia/i});
  await waitFor(() => expect(getComposer()).toBeEnabled());
  await user.type(getComposer(),'Quiero ir al Parque Kennedy');
  await user.click(screen.getByRole('button',{name:/enviar mensaje/i}));
  const confirmation = await screen.findByRole('button', {name:'Buscar con Geoapify'});
  expect(searchLimaPlaces).not.toHaveBeenCalled();
  expect(fetcher.mock.calls[0]?.[0]).toBe('https://eco-ai.example.workers.dev/v3/chat');
  expect(JSON.parse(fetcher.mock.calls[0]?.[1]?.body)).toEqual({message:'Quiero ir al Parque Kennedy'});
  await user.click(confirmation);
  await waitFor(() => expect(searchLimaPlaces).toHaveBeenCalledWith('Parque Kennedy', expect.any(AbortSignal)));
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('discards an action without contacting the provider', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ answer: {
    reply: 'Puedo ayudarte con el destino.',
    intent: 'mobility_guidance', destinationQuery: null, requiresMapConfirmation: false,
    action: { kind: 'save', destination: 'Parque Kennedy' },
  } })));
  renderEcoAi(authService(), true);
  const prompt = () => screen.getByRole('button',{name:/beneficios tiene caminar/i});
  await waitFor(() => expect(prompt()).toBeEnabled());
  await user.click(prompt());
  await user.click(await screen.findByRole('button',{name:'Cerrar acción'}));
  expect(screen.queryByRole('button',{name:'Buscar con Geoapify'})).not.toBeInTheDocument();
  expect(searchLimaPlaces).not.toHaveBeenCalled();
});

it.each([
  ['Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales.', true],
  ['¿Cuál es mi impacto de esta semana?', false],
] as const)('answers %s privately regardless of remote action support', async (message, actionsEnabled) => {
  const user = userEvent.setup();
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const auth = authService();
  renderEcoAi(auth, actionsEnabled);
  const composer = () => screen.getByRole('textbox', {name:/mensaje para eco ia/i});
  await waitFor(() => expect(composer()).toBeEnabled());
  expect(screen.getByText(/Temporal/)).toBeInTheDocument();
  await user.type(composer(), message);
  await user.click(screen.getByRole('button',{name:/enviar mensaje/i}));
  expect(await screen.findByRole('heading',{name:'Actividad registrada'})).toBeInTheDocument();
  expect(screen.getByText(/Esta semana · Datos del dispositivo/)).toBeInTheDocument();
  expect(auth.getIdToken).not.toHaveBeenCalled();
  expect(fetcher).not.toHaveBeenCalled();
});

it('keeps unambiguous goals and navigation shortcuts on-device', async () => {
  const user = userEvent.setup();
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const auth = authService();
  renderEcoAi(auth, true);
  const composer = () => screen.getByRole('textbox', {name:/mensaje para eco ia/i});
  await waitFor(() => expect(composer()).toBeEnabled());
  await user.type(composer(),'Muestra mis metas semanales');
  await user.click(screen.getByRole('button',{name:/enviar mensaje/i}));
  expect(await screen.findByRole('heading',{name:'Tus metas'})).toBeInTheDocument();
  await user.type(composer(),'Abre personalización');
  await user.click(screen.getByRole('button',{name:/enviar mensaje/i}));
  expect(await screen.findByRole('link',{name:'Abrir Personalización'})).toHaveAttribute('href','/profile/settings#personalization');
  expect(auth.getIdToken).not.toHaveBeenCalled();
  expect(fetcher).not.toHaveBeenCalled();
});
