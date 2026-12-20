import VolverInicio from './VolverInicio';

export default function Cabecera({ titulo, antetitulo = 'Tirada de globos' }) {
  return (
    <header className="cabecera">
      <VolverInicio />
      <div>
        <div className="eyebrow">{antetitulo}</div>
        <h1 className="heat">{titulo}</h1>
      </div>
    </header>
  );
}
