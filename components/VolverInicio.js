import Link from 'next/link';

export default function VolverInicio({ className = '' }) {
  return <Link href="/" className={`volver ${className}`}>← Inicio</Link>;
}
