import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { DictationEvent } from './ecoVoice';
import { defaultVoicePreferences, dictation, reading, voiceOptions } from './ecoVoice';
import { useEcoVoice } from './useEcoVoice';

vi.mock('./ecoVoice', async (original) => {
  const actual = await original<typeof import('./ecoVoice')>();
  return {
    ...actual,
    voiceOptions: vi.fn(),
    readVoicePreferences: vi.fn(async () => actual.defaultVoicePreferences),
    dictation: {listen: vi.fn(), start: vi.fn(), finish: vi.fn(async () => undefined), cancel: vi.fn(async () => undefined)},
    reading: {listen: vi.fn(), play: vi.fn(), control: vi.fn(async () => undefined)},
  };
});

let audio: (event: DictationEvent) => void;
const close = { remove: vi.fn(async () => undefined) };
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(voiceOptions).mockResolvedValue({locales: ['es-PE'], voices: [{id: 'es', name: 'Español', language: 'es-PE'}]});
  vi.mocked(dictation.listen).mockImplementation(async (notify) => { audio = notify; return close; });
  vi.mocked(reading.listen).mockResolvedValue(close);
});

async function setup() {
  let input = 'Destino:';
  const write = vi.fn((update: (current: string) => string) => { input = update(input); });
  const notice = vi.fn();
  const view = renderHook(() => useEcoVoice(write, notice));
  await waitFor(() => expect(view.result.current.canDictate).toBe(true));
  return {...view, write, notice, input: () => input};
}

it('appends the final transcript to the editable composer without acting on partials', async () => {
  const {result, write, input} = await setup();
  await act(() => result.current.start());
  const [id, locale] = vi.mocked(dictation.start).mock.calls[0]!;
  expect(locale).toBe('es-PE');
  act(() => audio({id, state:'listening'}));
  act(() => audio({id, state:'partial', text:'Parque'}));
  expect(result.current.partial).toBe('Parque');
  expect(write).not.toHaveBeenCalled();
  act(() => result.current.finish());
  expect(dictation.finish).toHaveBeenCalledWith(id);
  act(() => audio({id, state:'finished', text:'Parque Kennedy'}));
  expect(input()).toBe('Destino: Parque Kennedy');
  expect(result.current.state).toBeUndefined();
});

it('keeps the text draft when denied, cancelled or interrupted', async () => {
  const {result, notice, write} = await setup();
  await act(() => result.current.start());
  const [id] = vi.mocked(dictation.start).mock.calls[0]!;
  act(() => audio({id, state:'denied'}));
  expect(notice).toHaveBeenCalledWith(expect.stringMatching(/denegado/));
  await act(() => result.current.start());
  const [next] = vi.mocked(dictation.start).mock.calls[1]!;
  act(() => result.current.stop());
  expect(dictation.cancel).toHaveBeenCalledWith(next);
  act(() => audio({id:next, state:'finished', text:'resultado tardío'}));
  expect(write).not.toHaveBeenCalled();
});

it('stops playback on conversation change or unmount', async () => {
  const {result, unmount} = await setup();
  await act(() => result.current.play('message-a','Respuesta'));
  const [id] = vi.mocked(reading.play).mock.calls[0]!;
  expect(reading.play).toHaveBeenCalledWith(id, 'Respuesta', defaultVoicePreferences);
  act(() => result.current.pauseOrResume());
  expect(reading.control).toHaveBeenCalledWith(id,'pause');
  unmount();
  expect(reading.control).toHaveBeenCalledWith(id,'stop');
});

it('offers text only when there is no local voice or recognizer', async () => {
  vi.mocked(voiceOptions).mockResolvedValue({locales:[], voices:[]});
  const {result} = renderHook(() => useEcoVoice(vi.fn(),vi.fn()));
  await act(async () => {});
  expect(result.current.canDictate).toBe(false);
  expect(result.current.canRead).toBe(false);
});
