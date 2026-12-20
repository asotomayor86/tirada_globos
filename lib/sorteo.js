export const MAXIMO = 1000;

// Entero entre 0 y n-1, con todos igual de probables.
export function azar(n) {
  const limite = Math.floor(2 ** 32 / n) * n;
  const caja = new Uint32Array(1);
  do crypto.getRandomValues(caja);
  while (caja[0] >= limite);
  return caja[0] % n;
}

// Número que queda bajo la flecha (arriba) con la ruleta girada `grados`.
export function numeroEn(grados, maximo) {
  const angulo = (360 - (grados % 360)) % 360;
  return Math.floor((angulo / 360) * maximo) + 1;
}

// Giro final: varias vueltas y parada dentro del sector del número elegido.
export function destino(grados, numero, maximo, posicion, vueltas = 6) {
  const angulo = ((numero - 1 + posicion) * 360) / maximo;
  return grados - (grados % 360) + vueltas * 360 + 360 - angulo;
}

// Reparte un nombre en dos renglones de longitud lo más parecida posible.
export function dosRenglones(nombre) {
  const palabras = nombre.trim().split(/\s+/);
  let mejor = [nombre.trim(), ''];
  for (let i = 1; i < palabras.length; i++) {
    const corte = [palabras.slice(0, i).join(' '), palabras.slice(i).join(' ')];
    const largo = (r) => Math.max(r[0].length, r[1].length);
    if (!mejor[1] || largo(corte) < largo(mejor)) mejor = corte;
  }
  return mejor;
}
