import { fireEvent, render, screen } from '@testing-library/react';
import { IncidentReport } from './IncidentReport';

it('validates empty fields and supports preview, with no WhatsApp action when unconfigured', () => {
  render(<IncidentReport />);
  fireEvent.click(screen.getByRole('button', { name: 'Ver vista previa' }));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Tipo de incidencia'), { target: { value: 'Problema con un paradero' } });
  fireEvent.change(screen.getByLabelText('Lugar o referencia'), { target: { value: 'Estación Central' } });
  fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'La señal está rota.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Ver vista previa' }));
  expect((screen.getByLabelText('Vista previa') as HTMLTextAreaElement).value).toContain('Estación Central');
  expect(screen.queryByRole('link', { name: 'Abrir WhatsApp' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Nuevo contenido.' } });
  expect(screen.queryByLabelText('Vista previa')).toBeNull();
});
