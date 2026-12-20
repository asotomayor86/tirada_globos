'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export const REFRESCO_MS = 10_000;

// Carga los datos y los vuelve a pedir cada diez segundos.
export function useDatos() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const ultima = useRef(0);

  const recargar = useCallback(async () => {
    const peticion = ++ultima.current;
    try {
      const res = await fetch('/api/datos', { cache: 'no-store', signal: AbortSignal.timeout(9000) });
      if (!res.ok) throw new Error();
      const json = await res.json();
      // Una respuesta atrasada no debe pisar a una más nueva.
      if (peticion !== ultima.current) return;
      setDatos(json);
      setError(false);
    } catch {
      if (peticion === ultima.current) setError(true);
    }
  }, []);

  useEffect(() => {
    recargar();
    const timer = setInterval(recargar, REFRESCO_MS);
    return () => clearInterval(timer);
  }, [recargar]);

  return { datos, error, recargar };
}

// Envía un cambio al servidor. Si pide PIN, lo pregunta y lo recuerda en este terminal.
export async function enviar(url, method, body) {
  for (;;) {
    let res;
    try {
      res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-pin': localStorage.getItem('pin') ?? '',
        },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error('Sin conexión: no se ha guardado');
    }
    const json = await res.json().catch(() => ({}));
    if (res.ok) return json;
    if (res.status === 401) {
      const pin = window.prompt('PIN del club:');
      if (pin !== null) {
        localStorage.setItem('pin', encodeURIComponent(pin.trim()));
        continue;
      }
    }
    throw new Error(json.error || 'No se ha podido guardar');
  }
}
