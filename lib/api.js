// Utilidades comunes de las rutas del servidor.
export class BadRequest extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function handle(fn, { write = true } = {}) {
  return async (request) => {
    try {
      const pin = process.env.APP_PIN;
      if (write && pin && request.headers.get('x-pin') !== encodeURIComponent(pin)) {
        throw new BadRequest('PIN incorrecto', 401);
      }
      const body = write ? await request.json().catch(() => ({})) : {};
      return Response.json((await fn(body)) ?? { ok: true }, {
        headers: { 'Cache-Control': 'no-store' },
      });
    } catch (error) {
      if (error instanceof BadRequest) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error(error);
      return Response.json({ error: 'Error del servidor' }, { status: 500 });
    }
  };
}

export function integer(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new BadRequest(`${label}: debe ser un número entero entre ${min} y ${max}`);
  }
  return value;
}
