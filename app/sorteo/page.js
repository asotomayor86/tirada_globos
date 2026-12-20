'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Cabecera from '@/components/Cabecera';
import VolverInicio from '@/components/VolverInicio';
import { useDatos } from '@/lib/client';
import { formatear } from '@/lib/numeros';
import { marcas } from '@/lib/ranking';
import { MAXIMO, azar, destino, dosRenglones, numeroEn } from '@/lib/sorteo';

const DURACION_MS = 12_000;
const VUELTAS = 9;
const LADO = 900;
const COLORES = { nino: '#1e6fe0', podio: '#8b3fd1' };

// Con muchos números los sectores no se distinguirían: se pintan 60 de adorno
// y el número que va pasando se lee en el centro.
function pintar(canvas, numeros, tipos) {
  const ctx = canvas.getContext('2d');
  const conNumeros = numeros.length <= 120;
  const sectores = conNumeros ? numeros.length : 60;
  ctx.clearRect(0, 0, LADO, LADO);
  if (!sectores) return;
  const paso = (2 * Math.PI) / sectores;
  const radio = LADO / 2;
  for (let i = 0; i < sectores; i++) {
    const inicio = -Math.PI / 2 + i * paso;
    // Con un número impar de sectores, el último no debe repetir el color del primero.
    const color = sectores % 2 && i === sectores - 1 ? 2 : i % 2;
    ctx.beginPath();
    ctx.moveTo(radio, radio);
    ctx.arc(radio, radio, radio, inicio, inicio + paso);
    const marca = conNumeros ? COLORES[tipos.get(numeros[i])] : undefined;
    ctx.fillStyle = marca ?? ['#ffb000', '#2a3138', '#8a949d'][color];
    ctx.fill();
    if (conNumeros && sectores > 1) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (conNumeros) {
      ctx.save();
      ctx.translate(radio, radio);
      ctx.rotate(inicio + paso / 2);
      ctx.fillStyle = marca ? '#ffffff' : color === 1 ? '#eef2f4' : '#1a1100';
      ctx.font = `800 ${Math.min(56, radio * paso * 0.55)}px system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(numeros[i], radio - 18, 0);
      ctx.restore();
    }
  }
}

export default function Sorteo() {
  const { datos } = useDatos();
  // Sin tocar, el máximo es el número más alto apuntado.
  const [escrito, setEscrito] = useState(null);
  const [fijado, setFijado] = useState(null);
  const [señalado, setSeñalado] = useState(null);
  const [actual, setActual] = useState(null);
  const [fase, setFase] = useState('listo');
  const [vista, setVista] = useState('configurar');
  const [fuera, setFuera] = useState(() => new Set());
  const lienzo = useRef(null);
  const grados = useRef(0);
  const animacion = useRef(0);

  const ultimo = Math.max(0, ...(datos?.tiradores.map((t) => t.numero ?? 0) ?? []));
  const texto = escrito ?? (datos ? String(ultimo || 50) : '');
  // En la ruleta no cambia aunque se apunte alguien mientras tanto.
  const maximo = vista === 'ruleta' ? fijado : Number(texto);
  const nombres = new Map(datos?.tiradores.map((t) => [t.numero, t.nombre]));
  const quien = (n) => `${formatear(n)} · ${nombres.get(n) ?? 'Sin tirador'}`;
  const valido = Number.isInteger(maximo) && maximo >= 1 && maximo <= MAXIMO;

  const todos = useMemo(
    () => (valido ? Array.from({ length: maximo }, (_, i) => i + 1) : []),
    [maximo, valido],
  );
  // Los números que entran en el sorteo.
  const numeros = useMemo(() => todos.filter((n) => !fuera.has(n)), [todos, fuera]);
  const tipos = useMemo(
    () => (datos ? marcas(datos.tiradores, datos.config.series) : new Map()),
    [datos],
  );
  const girando = fase === 'girando';

  // El lienzo solo existe en la pantalla de la ruleta: se pinta al entrar.
  useEffect(() => {
    if (vista !== 'ruleta') return;
    pintar(lienzo.current, numeros, tipos);
    lienzo.current.style.transform = `rotate(${grados.current}deg)`;
  }, [vista, numeros, tipos]);

  useEffect(() => () => cancelAnimationFrame(animacion.current), []);

  // Al cambiar los números, el resultado anterior deja de valer.
  function reiniciar() {
    setActual(null);
    setFase('listo');
  }

  function alternar(numero) {
    const nuevo = new Set(fuera);
    if (!nuevo.delete(numero)) nuevo.add(numero);
    setFuera(nuevo);
    reiniciar();
  }

  function sortear() {
    if (!numeros.length || girando) return;
    // El ganador se decide antes de girar; la animación solo lo enseña.
    const total = numeros.length;
    const elegido = azar(total);
    const ganador = numeros[elegido];
    const desde = grados.current;
    const hasta = destino(desde, elegido + 1, total, 0.15 + Math.random() * 0.7, VUELTAS);
    let inicio;
    setFase('girando');

    const girar = (ahora) => {
      inicio ??= ahora;
      const t = Math.min(1, (ahora - inicio) / DURACION_MS);
      grados.current = desde + (hasta - desde) * (1 - (1 - t) ** 3);
      lienzo.current.style.transform = `rotate(${grados.current}deg)`;
      setActual(t < 1 ? numeros[numeroEn(grados.current, total) - 1] : ganador);
      if (t < 1) animacion.current = requestAnimationFrame(girar);
      else setFase('premio');
    };
    animacion.current = requestAnimationFrame(girar);
  }

  if (vista === 'ruleta') {
    // Siempre dos renglones, y la letra encoge si alguno es muy largo: así no salta.
    const renglones = dosRenglones(actual === null ? '¿Quién será?' : (nombres.get(actual) ?? 'Sin tirador'));
    const letra = Math.min(8, 130 / Math.max(...renglones.map((r) => r.length)));
    return (
      <main className="sorteo pantalla">
        <header>
          <VolverInicio />
          <button
            type="button"
            className="boton secundario"
            disabled={girando}
            onClick={() => { reiniciar(); setVista('configurar'); }}
          >
            Configurar
          </button>
          <span className="eyebrow">Entran {numeros.length} de {maximo}</span>
        </header>
        <div className="escenario">
          <div className={`ruleta ${fase}`}>
            <div className="flecha" />
            <canvas ref={lienzo} width={LADO} height={LADO} />
            <div className="ganador">
              <strong style={{ fontSize: `${letra}cqw` }}>
                {renglones.map((r, i) => <span key={i}>{r}</span>)}
              </strong>
              {/* El número se anuncia al parar; su hueco se reserva siempre. */}
              <em>{fase === 'premio' ? `Número ${formatear(actual)}` : ''}</em>
            </div>
          </div>
        </div>
        <button type="button" className="boton girar" disabled={girando} onClick={sortear}>
          {girando ? 'Girando…' : 'Girar la ruleta'}
        </button>
        <p className="solo-lectores" aria-live="assertive">
          {fase === 'premio' ? `Ha salido el número ${actual}, ${nombres.get(actual) ?? 'sin tirador'}` : ''}
        </p>
      </main>
    );
  }

  return (
    <main className="pagina estrecha">
      <Cabecera titulo="Sorteo" antetitulo="Configurar el sorteo" />
      <form
        className="tarjeta glass"
        onSubmit={(e) => {
          e.preventDefault();
          if (!numeros.length) return;
          setFijado(maximo);
          setVista('ruleta');
        }}
      >
        <label className="serie">
          Número máximo
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAXIMO}
            required
            value={texto}
            onChange={(e) => {
              setEscrito(e.target.value);
              reiniciar();
            }}
          />
        </label>
        {!valido && (datos || escrito !== null) && <p className="error">Escribe un número entre 1 y {MAXIMO}</p>}
        {valido && (
          <>
            <p className="eyebrow">Toca un número para quitarlo o volver a ponerlo</p>
            <p className="quien-es" aria-live="polite">
              {señalado && señalado <= maximo ? quien(señalado) : 'Pon el ratón sobre un número para ver quién es'}
            </p>
            <div className="numeros">
              {todos.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`${tipos.has(n) ? `es-${tipos.get(n)}` : ''} ${fuera.has(n) ? 'fuera' : ''}`}
                  aria-pressed={!fuera.has(n)}
                  title={quien(n)}
                  onMouseEnter={() => setSeñalado(n)}
                  onFocus={() => setSeñalado(n)}
                  onClick={() => { setSeñalado(n); alternar(n); }}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="leyenda">
              <span className="es-nino">Niños</span>
              <span className="es-podio">Podio de carabina o pistola</span>
            </p>
            <div className="recuento">
              <span>Entran {numeros.length} de {maximo}</span>
              <button
                type="button"
                className="boton secundario"
                disabled={numeros.length === maximo}
                onClick={() => { setFuera(new Set()); reiniciar(); }}
              >
                Poner todos
              </button>
            </div>
          </>
        )}
        <button className="boton" disabled={!numeros.length}>Ir a la ruleta →</button>
      </form>
    </main>
  );
}
