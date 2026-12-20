import '@fontsource-variable/unbounded';
import '@fontsource-variable/instrument-sans';
import './globals.css';

export const metadata = { title: 'Tirada de globos' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="es">
      <body>
        <div className="live-bg" aria-hidden="true"><i /><i /><i /><i /></div>
        {children}
      </body>
    </html>
  );
}
