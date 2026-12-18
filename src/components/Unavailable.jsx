import { useState } from 'react';

/* Se muestra cuando no carga GET /api/v1/public/sites/{tenant}.
   status 404 → el sitio no existe ("no encontrado").
   status 0 (sin conexión) o cualquier otro error → "en mantenimiento", con botón para reintentar. */
const COPY = {
  notfound: {
    code: '404',
    title: 'Ups, esta fiesta no está aquí',
    text: 'No encontramos el sitio que buscas. Revisa que el enlace esté bien escrito o vuelve a intentarlo más tarde.',
  },
  maintenance: {
    code: 'En mantenimiento',
    title: 'Estamos inflando globos nuevos',
    text: 'Nuestro sitio está en mantenimiento por unos minutos. Gracias por tu paciencia: vuelve pronto o intenta de nuevo.',
  },
};

const BALLOONS = [
  [70, 120, 46, '#e879a9', 0], [150, 92, 54, '#a98ddb', -1.4], [232, 128, 44, '#f6c344', -2.6],
  [112, 176, 38, '#a9d6ee', -0.7], [196, 182, 36, '#f29bc0', -2],
];

export default function Unavailable({ status = 0, onRetry }) {
  const kind = status === 404 ? 'notfound' : 'maintenance';
  const c = COPY[kind];
  const [trying, setTrying] = useState(false);
  const retry = () => { setTrying(true); onRetry?.(); setTimeout(() => setTrying(false), 1200); };

  return (
    <main className={`oops ${kind}`}>
      <div className="oops-card">
        <svg className="oops-art" viewBox="0 0 300 300" role="img" aria-label="Globos de colores">
          {BALLOONS.map(([x, y, r, col, d], i) => (
            <g key={i} className="bln" style={{ '--d': `${d}s`, '--t': `${5 + (i % 3)}s` }}>
              <path d={`M${x} ${y + r * 1.15} Q${x - 8} ${y + r * 1.8} ${x + 4} 292`} stroke="#b9a9c9" fill="none" strokeWidth="2" />
              <ellipse cx={x} cy={y} rx={r * 0.86} ry={r} fill={col} />
              <ellipse cx={x - r * 0.3} cy={y - r * 0.35} rx={r * 0.16} ry={r * 0.28} fill="#fff" opacity=".45" />
            </g>
          ))}
          {kind === 'maintenance' && (
            <g transform="translate(150 262)">
              <g className="gear">
                <circle r="16" fill="#4a3a5c" />
                {[0, 45, 90, 135].map((a) => <rect key={a} x="-4" y="-22" width="8" height="44" rx="3" fill="#4a3a5c" transform={`rotate(${a})`} />)}
                <circle r="6" fill="#fbf4e8" />
              </g>
            </g>
          )}
        </svg>
        <p className="oops-code">{c.code}</p>
        <h1>{c.title}</h1>
        <p className="oops-text">{c.text}</p>
        <div className="cta center-cta">
          <button className="btn pk" onClick={retry} disabled={trying}>{trying ? 'Reintentando…' : 'Intentar de nuevo'}</button>
        </div>
      </div>
    </main>
  );
}
