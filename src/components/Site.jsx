import { useEffect, useState } from 'react';

/* Aparición al hacer scroll: agrega .in a cada .reveal cuando entra en pantalla.
   `dep` vuelve a observar los elementos nuevos (p. ej. al cambiar el filtro del catálogo). */
function useReveal(dep) {
  useEffect(() => {
    document.documentElement.classList.add('anim');
    const els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

import { money, waLink, imgUrl } from '../lib.js';

function Balloons() {
  const b = [[100, 105, 64, '#e879a9'], [190, 80, 58, '#a98ddb'], [240, 165, 60, '#f6c344'], [135, 195, 56, '#a9d6ee'], [60, 205, 44, '#f29bc0']];
  return (
    <svg viewBox="0 0 320 350" role="img" aria-label="Globos de colores">
      {b.map(([x, y, r, c], i) => (
        <g key={i} className="bln" style={{ '--d': `${i * -1.3}s`, '--t': `${5 + (i % 3)}s` }}>
          <path d={`M${x} ${y + r * 1.15} Q${x - 10} ${y + r * 1.9} ${x + 6} 340`} stroke="#b9a9c9" fill="none" strokeWidth="2" />
          <ellipse cx={x} cy={y} rx={r * 0.86} ry={r} fill={c} />
          <ellipse cx={x - r * 0.3} cy={y - r * 0.35} rx={r * 0.16} ry={r * 0.28} fill="#fff" opacity=".45" />
        </g>
      ))}
    </svg>
  );
}

function Flower({ color, children }) {
  return (
    <div className="flower">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <circle key={a} cx={50 + 28 * Math.cos((a * Math.PI) / 180)} cy={50 + 28 * Math.sin((a * Math.PI) / 180)} r="20" fill={color} />
        ))}
        <circle cx="50" cy="50" r="23" fill="#fff" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

function Card({ it, cat, cfg, open, i = 0 }) {
  return (
    <article className="card reveal" style={{ '--d': `${Math.min(i, 6) * 80}ms` }}>
      <button className="ph" onClick={() => open(it, 0)} aria-label={`Ver fotos de ${it.name}`}>
        {it.imgs[0] ? <img src={imgUrl(it.imgs[0])} alt={it.name} loading="lazy" /> : <span className="em">{cat?.emoji || '🎈'}</span>}
        {it.imgs.length > 1 && <i className="cnt">+{it.imgs.length - 1} fotos</i>}
      </button>
      <h3>{it.name}</h3>
      <p>{it.desc}</p>
      <div className="row">
        <b>Desde {money(it.price)}</b>
        <a className="btn blue sm" target="_blank" rel="noopener noreferrer" href={waLink(cfg, `Hola, me interesa: ${it.name}`)}>Cotizar</a>
      </div>
    </article>
  );
}

export default function Site({ data }) {
  const { cfg, cats, items, why } = data;
  const [filter, setFilter] = useState('all');
  const [menu, setMenu] = useState(false);
  const [lb, setLb] = useState(null);
  const quote = waLink(cfg, 'Hola, quiero cotizar una decoración');
  const groups = cats
    .filter((c) => filter === 'all' || c.id === filter)
    .map((c) => ({ c, list: items.filter((i) => i.active && i.cat === c.id) }))
    .filter((g) => g.list.length);
  const step = (n) => setLb((l) => l && { ...l, i: (l.i + n + l.it.imgs.length) % l.it.imgs.length });
  const open = (it, i) => it.imgs.length && setLb({ it, i });
  const socials = [['Instagram', cfg.ig], ['Facebook', cfg.fb], ['TikTok', cfg.tt]].filter((s) => s[1]);
  const colors = ['#f6b93b', '#a9d6ee', '#e879a9', '#a98ddb'];
  useReveal(filter);

  useEffect(() => {
    if (!lb) return;
    const k = (e) => { if (e.key === 'Escape') setLb(null); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [lb]);

  return (
    <>
      <div className="top">Reserva tu próximo evento con nosotros</div>
      <header>
        <div className="hd">
          <nav className="nl"><a href="#inicio">Inicio</a><a href="#nosotros">Nosotros</a></nav>
          <a className="logo" href="#inicio">{cfg.name}</a>
          <nav className="nr"><a href="#catalogo">Catálogo</a><a href="#contacto">Contacto</a></nav>
          <button className="burger" aria-label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(!menu)}>✿</button>
        </div>
        {menu && (
          <nav className="drop" onClick={() => setMenu(false)}>
            <a href="#inicio">Inicio</a><a href="#nosotros">Nosotros</a><a href="#catalogo">Catálogo</a><a href="#contacto">Contacto</a>
          </nav>
        )}
      </header>

      <section className="hero" id="inicio">
        <div className="wrap hero-grid">
          <div className="hero-txt">
            <p className="tag">{cfg.tag}</p>
            <h1>¡Haz que tus fiestas sean un éxito!</h1>
            <a className="btn blue" target="_blank" rel="noopener noreferrer" href={quote}>Cotizar ahora</a>
          </div>
          {/* La imagen principal se muestra completa (contain); detrás va una copia desenfocada que rellena el marco. */}
          <div className={cfg.heroImg ? 'art has-img' : 'art'}>
            {cfg.heroImg ? (
              <>
                <img className="bg" src={imgUrl(cfg.heroImg)} alt="" aria-hidden="true" />
                <img className="main" src={imgUrl(cfg.heroImg)} alt={`Decoración de ${cfg.name}`} />
              </>
            ) : <Balloons />}
          </div>
        </div>
      </section>

      <section className="band pink squig">
        <div className="wrap narrow reveal">
          <h2>Bienvenidos a {cfg.name}</h2>
          <p>Somos tu aliado para convertir cada celebración en un recuerdo: cumpleaños, baby showers, graduaciones, bodas y XV años. Cuéntanos tu idea y diseñamos una decoración que se ve increíble en las fotos y en persona.</p>
        </div>
      </section>

      <section className="band purple" id="nosotros">
        <div className="wrap about">
          <div className="reveal">
            <p className="tag light">Dueña y diseñadora principal</p>
            <h2>Soy {cfg.owner}</h2>
            <p>{cfg.ownerBio}</p>
            <a className="btn blue" href="#contacto">Conoce más</a>
          </div>
          <div className="circle reveal zoom" style={{ '--d': '150ms' }}>{cfg.aboutImg ? <img src={imgUrl(cfg.aboutImg)} alt={cfg.owner} /> : <Balloons />}</div>
        </div>
      </section>
      <div className="scallop purple-s" aria-hidden="true" />

      <section className="band cream">
        <div className="wrap">
          <h2 className="pk center reveal">Por qué elegirnos</h2>
          <div className="why">
            {why.map((w, i) => (
              <div className="w reveal" key={i} style={{ '--d': `${i * 120}ms` }}><Flower color={colors[i % 4]}>{w.e}</Flower><p>{w.t}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="band blue" id="catalogo">
        <div className="wrap">
          <h2 className="center reveal">Nuestro catálogo</h2>
          <div className="chips">
            <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>Todo</button>
            {cats.map((c) => (
              <button key={c.id} className={filter === c.id ? 'chip on' : 'chip'} onClick={() => setFilter(c.id)}>{c.emoji} {c.name}</button>
            ))}
          </div>
          {groups.length ? groups.map(({ c, list }) => (
            <div className="grp" key={`${filter}-${c.id}`}>
              <h3 className="gh reveal">{c.emoji} {c.name}</h3>
              <div className="grid">{list.map((it, i) => <Card key={it.id} it={it} i={i} cat={c} cfg={cfg} open={open} />)}</div>
            </div>
          )) : <p className="center">Pronto agregaremos paquetes en esta categoría.</p>}
        </div>
      </section>

      <section className="band cream" id="contacto">
        <div className="wrap narrow center reveal">
          <h2 className="pk">¿Listo para tu celebración?</h2>
          <p>Cuéntanos la fecha, el tema y cuántos invitados esperas. Te enviamos una cotización sin compromiso.</p>
          <a className="btn wa" target="_blank" rel="noopener noreferrer" href={quote}>Escribir por WhatsApp</a>
        </div>
      </section>

      <footer>
        <div className="wrap foot">
          <span className="logo">{cfg.name}</span>
          <div className="soc">{socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</div>
          <span>© {new Date().getFullYear()} {cfg.name} · <a href="#admin">Administrar</a></span>
        </div>
      </footer>

      <a className="fab" href={quote} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">💬</a>

      {lb && (
        <div className="lb" onClick={() => setLb(null)}>
          <button className="x" aria-label="Cerrar">✕</button>
          {lb.it.imgs.length > 1 && (
            <>
              <button className="nv l" aria-label="Anterior" onClick={(e) => { e.stopPropagation(); step(-1); }}>‹</button>
              <button className="nv r" aria-label="Siguiente" onClick={(e) => { e.stopPropagation(); step(1); }}>›</button>
            </>
          )}
          <figure onClick={(e) => e.stopPropagation()}>
            <img key={lb.i} src={imgUrl(lb.it.imgs[lb.i])} alt={lb.it.name} />
            <figcaption><b>{lb.it.name}</b> · Desde {money(lb.it.price)} · {lb.i + 1}/{lb.it.imgs.length}</figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
