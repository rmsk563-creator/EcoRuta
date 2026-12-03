import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const questions = [
  {
    prompt: '¿Qué condición permite estimar que un recorrido evitó emisiones de un automóvil?',
    options: ['Que la distancia supere un kilómetro', 'Que el recorrido sustituya un viaje en automóvil', 'Que el mapa haya mostrado dos rutas'],
    answer: 1,
    feedback: 'EcoRuta estima CO₂ evitado cuando confirmas que el recorrido sustituyó un viaje en automóvil.',
  },
  {
    prompt: '¿Qué conviene comprobar antes de elegir una ruta en bicicleta?',
    options: ['La infraestructura disponible en el trayecto', 'Solo el color del mapa', 'Solo la distancia en línea recta'],
    answer: 0,
    feedback: 'Revisa la infraestructura, las características de la ruta y las condiciones del momento.',
  },
  {
    prompt: '¿Qué indica una ficha de estación sin horarios ni tarifas?',
    options: ['Que la estación ofrece servicio gratuito', 'Que su próxima salida está confirmada', 'Que puedes ubicarla y planificar el acceso a pie'],
    answer: 2,
    feedback: 'El catálogo permite localizar la estación. Consulta al operador para confirmar servicio y tarifas.',
  },
  {
    prompt: '¿Cuándo se registra un recorrido GPS en el historial?',
    options: ['Al comparar dos rutas', 'Al finalizar y guardar el recorrido', 'Al buscar el nombre del destino'],
    answer: 1,
    feedback: 'El historial registra los recorridos que guardas después de finalizarlos.',
  },
] as const;

export default function MobilityQuizPage() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const result = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const score = questions.filter((question, index) => answers[index] === question.answer).length;

  useEffect(() => {
    if (submitted) result.current?.focus();
    else if (invalid) form.current?.querySelector<HTMLInputElement>(`input[name="question-${questions.findIndex((_, index) => answers[index] === undefined)}"]`)?.focus();
  }, [answers, invalid, submitted]);

  return <div className="page rubric-page">
    <header className="page-header">
      <Link to="/home">Volver a Inicio</Link>
      <h1>Quiz de movilidad sostenible</h1>
      <p>Elige una respuesta por pregunta para revisar tus decisiones de movilidad.</p>
    </header>
    {submitted ? <section className="rubric-card">
      <h2 ref={result} tabIndex={-1}>Resultado: {score} de {questions.length}</h2>
      <ol>{questions.map((question, index) => <li key={question.prompt}>
        <h3>{question.prompt}</h3>
        <p><strong>{answers[index] === question.answer ? 'Correcta' : 'Incorrecta'}</strong> · {question.feedback}</p>
      </li>)}</ol>
      <div className="rubric-quick">
        <button className="button button--primary" type="button" onClick={() => {
          setAnswers({});
          setInvalid(false);
          setSubmitted(false);
          requestAnimationFrame(() => form.current?.querySelector('input')?.focus());
        }}>Repetir quiz</button>
        <Link className="button button--quiet" to="/impact/calculator">Probar la calculadora</Link>
      </div>
    </section> : <form ref={form} className="rubric-card rubric-fields" onSubmit={event => {
      event.preventDefault();
      if (questions.some((_, index) => answers[index] === undefined)) {
        setInvalid(true);
        form.current?.querySelector<HTMLInputElement>(`input[name="question-${questions.findIndex((_, index) => answers[index] === undefined)}"]`)?.focus();
        return;
      }
      setSubmitted(true);
    }}>
      {questions.map((question, index) => <fieldset className="mobility-quiz-question" key={question.prompt}>
        <legend>{index + 1}. {question.prompt}</legend>
        {question.options.map((option, value) => <label className="rubric-check" key={option}>
          <input type="radio" name={`question-${index}`} checked={answers[index] === value} onChange={() => {
            setAnswers(previous => ({ ...previous, [index]: value }));
            setInvalid(false);
          }} />
          {option}
        </label>)}
      </fieldset>)}
      {invalid && <p role="alert">Responde las cuatro preguntas antes de ver el resultado.</p>}
      <button className="button button--primary" type="submit">Ver resultado</button>
    </form>}
  </div>;
}
