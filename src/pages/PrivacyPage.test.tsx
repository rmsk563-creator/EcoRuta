import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { PrivacyPage } from './PrivacyPage';

const mocks = vi.hoisted(() => ({
  manage: vi.fn(),
  exportPersonal: vi.fn(async () => undefined),
  data: {
    ready: true,
    writeChats: vi.fn(async () => undefined),
    writeMobility: vi.fn(async () => undefined),
    readChats: vi.fn(async () => undefined),
    readMobility: vi.fn(async () => undefined),
    exportData: vi.fn(),
  },
}));
vi.mock('../state/AuthContext', () => ({ useAuth: () => ({
  ready: true, user: { uid: 'test-only', email: 'isolated@example.test', displayName: 'Prueba', emailVerified: true, token: 'private' },
  manageAccount: mocks.manage,
}) }));
vi.mock('../state/DataContext', () => ({ useEcoRutaData: () => mocks.data }));
vi.mock('../state/PreferencesContext', () => ({ usePreferences: () => ({ preferences: {} }) }));
vi.mock('../services/platform/dataTransfer', () => ({ exportPersonalAccountData: mocks.exportPersonal }));
beforeEach(() => vi.clearAllMocks());

it('exports identity without including secrets or loading optional local data by default', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><PrivacyPage /></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: 'Exportar datos personales' }));
  await waitFor(() => expect(mocks.exportPersonal).toHaveBeenCalledWith(expect.objectContaining({
    account: { uid: 'test-only', email: 'isolated@example.test', displayName: 'Prueba', emailVerified: true },
    device: undefined, privateData: undefined,
  })));
  expect(mocks.data.exportData).not.toHaveBeenCalled();
  expect(mocks.data.readMobility).not.toHaveBeenCalled();
});

it('requires confirmation and leaves local data alone if account deletion fails', async () => {
  const user = userEvent.setup();
  mocks.manage.mockRejectedValueOnce({ code: 'auth/wrong-password' });
  render(<MemoryRouter><PrivacyPage /></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: 'Eliminar mi cuenta' }));
  await user.type(screen.getByLabelText('Contraseña actual'), 'synthetic-only');
  await user.type(screen.getByLabelText('Escribe ELIMINAR para confirmar'), 'NO');
  await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
  expect(mocks.manage).not.toHaveBeenCalled();
  await user.clear(screen.getByLabelText('Escribe ELIMINAR para confirmar'));
  await user.type(screen.getByLabelText('Escribe ELIMINAR para confirmar'), 'ELIMINAR');
  await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
  await waitFor(() => expect(mocks.manage).toHaveBeenCalledWith('test-only', { kind: 'delete', password: 'synthetic-only' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo completar/i);
  expect(screen.getByLabelText('Contraseña actual')).toHaveValue('');
  expect(mocks.data.writeChats).not.toHaveBeenCalled();
  expect(mocks.data.writeMobility).not.toHaveBeenCalled();
});
