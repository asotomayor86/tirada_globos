import { networkInterfaces } from 'node:os';

// En desarrollo, Next.js solo admite "localhost". Se añaden las direcciones de este
// ordenador para poder probar desde 127.0.0.1 o desde un móvil en la misma wifi.
const direcciones = Object.values(networkInterfaces())
  .flat()
  .filter((red) => red.family === 'IPv4')
  .map((red) => red.address);

export default {
  allowedDevOrigins: ['127.0.0.1', ...direcciones],
  serverExternalPackages: ['@electric-sql/pglite'],
};
