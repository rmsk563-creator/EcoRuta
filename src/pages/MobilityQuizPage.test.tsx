import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MobilityQuizPage from './MobilityQuizPage';

it('validates all answers, shows a scored result with feedback and resets on retry', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><MobilityQuizPage /></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: 'Ver resultado' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Responde las cuatro preguntas');
  for (const option of [
    'Que el recorrido sustituya un viaje en automóvil',
    'Solo el color del mapa',
    'Que puedes ubicarla y planificar el acceso a pie',
    'Al finalizar y guardar el recorrido',
  ]) await user.click(screen.getByRole('radio', { name: option }));
  await user.click(screen.getByRole('button', { name: 'Ver resultado' }));
  expect(screen.getByRole('heading', { name: 'Resultado: 3 de 4' })).toHaveFocus();
  expect(screen.getByText('Incorrecta')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Repetir quiz' }));
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(12);
});
