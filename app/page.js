import Link from 'next/link';

const ENLACES = [
  ['/inscripcion', 'Inscripción', 'Apuntar tiradores'],
  ['/arbitro/carabina', 'Árbitro carabina', 'Anotar series'],
  ['/arbitro/pistola', 'Árbitro pistola', 'Anotar series'],
  ['/clasificacion', 'Clasificación', 'Ordenador'],
  ['/tv', 'Podios', 'Televisión'],
  ['/sorteo', 'Sorteo aleatorio', 'Ruleta de números'],
  ['/config', 'Configuración', 'Series y carrusel'],
];

export default function Inicio() {
  return (
    <main className="pagina estrecha">
      <header className="cabecera">
        <div>
          <div className="eyebrow">Tirada social</div>
          <h1 className="heat">Globos</h1>
        </div>
      </header>
      <nav className="menu">
        {ENLACES.map(([href, titulo, detalle]) => (
          <Link key={href} href={href} className="glass">
            <span>
              <strong>{titulo}</strong>
              <span className="eyebrow">{detalle}</span>
            </span>
            <b aria-hidden="true">→</b>
          </Link>
        ))}
      </nav>
    </main>
  );
}
