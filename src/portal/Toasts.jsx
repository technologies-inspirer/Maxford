import { useEffect, useState } from 'react';

// Short messages in the top-right corner, each with a bar that shows how long it stays. notify() can be called
// from anywhere (forms, uploads); errors stay a little longer and can be closed at once.
const listeners = new Set();
let nextId = 1;
export function notify(text, { type = 'success', duration } = {}) {
  const toast = { id: nextId++, text, type, duration: duration ?? (type === 'error' ? 7000 : 4000) };
  listeners.forEach(listener => listener(toast));
  return toast.id;
}
export const notifyError = error => notify(error?.message || String(error), { type: 'error' });

export function Toasts() {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    const add = toast => setToasts(current => [...current.slice(-4), toast]);
    listeners.add(add);
    return () => listeners.delete(add);
  }, []);
  const remove = id => setToasts(current => current.filter(item => item.id !== id));
  return <div className="toast-stack" aria-live="polite">
    {toasts.map(toast => <Toast key={toast.id} toast={toast} onDone={() => remove(toast.id)} />)}
  </div>;
}

function Toast({ toast, onDone }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(onDone, toast.duration);
    return () => clearTimeout(timer);
  }, [paused]);
  return <div className={`toast-item ${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
    <span className="toast-icon" aria-hidden="true">{toast.type === 'error' ? '!' : toast.type === 'info' ? 'i' : '✓'}</span>
    <p>{toast.text}</p>
    <button type="button" aria-label="Close message" onClick={onDone}>×</button>
    <span className="toast-progress" style={{ animationDuration: `${toast.duration}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
  </div>;
}
