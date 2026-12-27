import { useEffect, useRef, useState } from 'react';

// The speech recognition API is not in TypeScript's DOM types.
type Recognition = {
  lang: string;
  onresult: (event: { results: { 0: { transcript: string } }[] }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

const Speech = () => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useVoice(onQuestion: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<Recognition | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function toggle() {
    if (listening) return active.current?.stop();
    const Recogniser = Speech();
    if (!Recogniser) return;
    const recognition = new Recogniser();
    recognition.lang = 'en-IN';
    recognition.onresult = (event) => onQuestion(event.results[0][0].transcript.trim().slice(0, 200));
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return;
      setError(event.error === 'not-allowed'
        ? 'Allow the microphone to ask by voice.'
        : 'Could not hear you. Try again or type the question.');
    };
    recognition.onend = () => setListening(false);
    active.current = recognition;
    setError('');
    setListening(true);
    recognition.start();
  }

  return { supported: !!Speech(), listening, error, toggle };
}

// Reads the answer aloud after a spoken question.
export function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-IN';
  window.speechSynthesis.speak(utterance);
}
