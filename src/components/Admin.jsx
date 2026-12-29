import { useEffect, useState } from 'react';
import { SEED, money, uid, resizeImage, uploadPending, isPending, imgUrl } from '../lib.js';
import { authApi } from '../api/index.js';
import { setSession, clearSession, getClaims, getToken, getRefreshToken, restoreSession } from '../api/http.js';
import { v, collect, hasErrors, clean, checkImage } from '../utils/Validator.js';
import Field, { a11y } from './admin/Field.jsx';
import Users from './admin/Users.jsx';
import Account from './admin/Account.jsx';

function Editor({ init, cats, onSave, onCancel }) {
  const [it, setIt] = useState(init);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setIt((o) => ({ ...o, [k]: v }));
  const [err, setErr] = useState('');
  // Solo genera la vista previa local (data URL). La subida a la API ocurre al pulsar "Guardar".
  const addPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true); 
    setErr('');
    const out = [], fails = [];
    for (const f of files) {
      const bad = checkImage(f);
      if (bad) { fails.push(bad); continue; }
      try { out.push(await resizeImage(f)); }
      catch { fails.push(`"${f.name}": no se pudo leer la imagen.`); }
    }
    setIt((o) => ({ ...o, imgs: [...o.imgs, ...out] }));
    if (fails.length) setErr(fails.join(' '));
    setBusy(false);
  };
  // Sube las fotos pendientes, cambia cada data URL por la URL de la API y entonces guarda el paquete.
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const imgs = await Promise.all(it.imgs.map((u) => uploadPending(u)));
      await onSave({ ...it, imgs, price: +it.price || 0, name: it.name.trim() });
    } catch (x) {
      setErr(x.message || 'No se pudieron subir las fotos.');
    } finally { setBusy(false); }
  };
  const cover = (i) => setIt((o) => ({ ...o, imgs: [o.imgs[i], ...o.imgs.filter((_, j) => j !== i)] }));
  const remove = (i) => setIt((o) => ({ ...o, imgs: o.imgs.filter((_, j) => j !== i) }));

  return (
    <div className="panel">
      <h2>{init.name ? 'Editar paquete' : 'Nuevo paquete'}</h2>
      <div className="fl">
        <div><label>Nombre</label><input value={it.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label>Categoría</label>
          <select value={it.cat} onChange={(e) => set('cat', e.target.value)}>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label>Precio desde (MXN)</label><input type="number" min="0" value={it.price} onChange={(e) => set('price', e.target.value)} /></div>
        <div><label>Estado</label>
          <select value={it.active ? '1' : '0'} onChange={(e) => set('active', e.target.value === '1')}>
            <option value="1">Visible en el sitio</option><option value="0">Oculto</option>
          </select></div>
      </div>
      <label>Descripción</label>
      <textarea value={it.desc} onChange={(e) => set('desc', e.target.value)} />
      <label>Fotos (Solo se permiten 5 fotos)</label>
      <input type="file" accept="image/*" multiple onChange={addPhotos} />
      {busy && <div className="note">Procesando fotos…</div>}
      {err && <div className="note err" role="alert">{err}</div>}
      <div className="pics">
        {it.imgs.map((s, i) => (
          <div className="pic" key={i} title={isPending(s) ? 'Se subirá al guardar' : ''}>
            <img src={imgUrl(s)} alt="" />
            <div className="b">
              <button disabled={!i} onClick={() => cover(i)}>{i ? 'Portada' : '★'}</button>
              <button onClick={() => remove(i)}>Quitar</button>
            </div>
          </div>
        ))}
      </div>
      <div className="cta">
        <button className="btn pk" disabled={!it.name.trim() || busy} onClick={submit}>{busy ? 'Guardando…' : 'Guardar'}</button>
        <button className="btn ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}



export default function Admin({ data, save, error }) {
  const { cats, items } = data;
  const [auth, setAuth] = useState(() => !!getToken());
  const [restoring, setRestoring] = useState(() => !getToken() && !!getRefreshToken());
  const [username, setUsername] = useState(() => getClaims()?.sub ?? ''); // cuenta logueada, para el saludo
  const [submitted, setSubmitted] = useState(false);
  const [f, setF] = useState({ username: '', password: '' });
  const [bad, setBad] = useState(false);
  const [tab, setTab] = useState('cat');
  const [editing, setEditing] = useState(null);
  const [del, setDel] = useState(null);
  const [cfg, setCfg] = useState(data.cfg);
  // Borrador local de categorías: se edita sin llamar a la API y se envía con "Guardar categorías".
  const [catDraft, setCatDraft] = useState(data.cats);
  const [catErr, setCatErr] = useState('');
  const [msg, setMsg] = useState('');
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500); };
  const field = (k) => ({ value: cfg[k], onChange: (e) => setCfg({ ...cfg, [k]: e.target.value }) });
  const [busy, setBusy] = useState(false);
  const check = () => collect({ username:  v.username(f.username), password: v.required('La contraseña')(f.password) });
  const errs = submitted ? check() : {};
    



  // Al recargar la página, recupera la sesión con el refresh token guardado.
  useEffect(() => {
    if (!restoring) return;
    restoreSession()
      .then((ok) => { setUsername(getClaims()?.sub ?? ''); setAuth(ok); })
      .catch((x) => setMsg(x.message))
      .finally(() => setRestoring(false));
  }, []);

  const logout = () => {
    const rt = getRefreshToken();
    clearSession();
    if (rt) authApi.logout(rt).catch(() => { /* sin conexión: la sesión local ya se borró */ });
    setF({ username: '', password: '' }); setSubmitted(false); setMsg('');
    setAuth(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true); 
    setMsg('');
    if (hasErrors(check())) return;
    setBusy(true); 
    try {
      const r = await authApi.login(f.username.toLowerCase(), f.password);
      setSession(r); // guarda token y refreshToken
      setUsername(r.user?.username ?? getClaims()?.sub ?? '');
      setAuth(true);
    } catch (x) {
      setBad(true); 
      setMsg(x.status === 401 || x.status === 403 ? 'Correo o contraseña incorrectos.' : x.message);
    } finally { setBusy(false); }
  };

  if (restoring) return <div className="boot" role="status"><span className="spinner" aria-hidden="true" />Cargando…</div>;

  if (!auth) {
    return (
    <div className="wrap">
      <form className="login" onSubmit={submit} noValidate>
        <h1>Panel de administración</h1>
        <Field id="l-username" label="Usuario" error={errs.username}>
          <input {...a11y('l-username', errs.username)} type="username" autoFocus autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        </Field>
        <Field id="l-pass" label="Contraseña" error={errs.password}>
          <input {...a11y('l-pass', errs.password)} type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </Field>
        {msg && <div className="note err" role="alert">{msg}</div>}
        <div className="cta"><button className="btn pk" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button><a className="btn ghost" href="#inicio">Volver al sitio</a></div>
      </form>
    </div>
    );
  }

  const saveItem = async (x) => {
    await save({ ...data, items: items.some((i) => i.id === x.id) ? items.map((i) => (i.id === x.id ? x : i)) : [...items, x] });
    setEditing(null);
  };
  const setImg = async (k, e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const bad = checkImage(f); if (bad) return flash(bad);
    // Solo vista previa; se sube a la API al pulsar "Guardar ajustes".
    try { setCfg({ ...cfg, [k]: await resizeImage(f, 1200) }); } catch { flash('No se pudo leer la imagen.'); }
  };
  const saveCfg = async () => {
    setBusy(true);
    try {
      const next = { ...cfg, heroImg: await uploadPending(cfg.heroImg), aboutImg: await uploadPending(cfg.aboutImg) };
      await save({ ...data, cfg: next });
      setCfg(next);
      flash('Ajustes guardados.');
    } catch (x) {
      flash(x.message || 'No se pudieron guardar los ajustes.');
    } finally { setBusy(false); }
  };
  const setCat = (id, k, val) => setCatDraft((d) => d.map((x) => (x.id === id ? { ...x, [k]: val } : x)));
  const catsDirty = JSON.stringify(catDraft) !== JSON.stringify(cats);
  const saveCats = async () => {
    const bad = catDraft.map((c) => v.text('El nombre de la categoría', { max: 40 })(c.name) || v.emoji(c.emoji)).find(Boolean);
    if (bad) return setCatErr(bad);
    setCatErr(''); setBusy(true);
    try {
      const next = catDraft.map((c) => ({ ...c, name: clean(c.name), emoji: clean(c.emoji) }));
      await save({ ...data, cats: next });
      setCatDraft(next);
      flash('Categorías guardadas.');
    } catch (x) {
      setCatErr(x.message || 'No se pudieron guardar las categorías.');
    } finally { setBusy(false); }
  };
  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = 'decolors-catalogo.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const importJson = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try { const j = JSON.parse(r.result); if (!j.cats || !j.items || !j.cfg) throw 0; save({ ...SEED, ...j }); setCfg(j.cfg); flash('Respaldo importado.'); }
      catch { flash('Archivo no válido.'); }
    };
    r.readAsText(f); e.target.value = '';
  };
  const isAdmin = getClaims()?.role === 'ADMIN';

  const tabs = [['cat', 'Catálogo'], ['cats', 'Categorías'], ['cfg', 'Ajustes'], ['bk', 'Respaldo'],
    isAdmin ? ['users', 'Usuarios'] : [], isAdmin ? ['me', 'Mi cuenta'] : []  ];

  return (
    <div className="wrap adm">
      <div className="bar">
        <div><h1>Administrar catálogo</h1><span className="mut">{data.cfg.name}</span></div>
        <div className="act hi-row">{username && <span className="hi">Hola, <b>{username}</b></span>}<a className="btn ghost sm" href="#inicio">Ver sitio</a><button className="btn ghost sm" onClick={logout}>Salir</button></div>
      </div>
      {error && <div className="note err">{error}</div>}
      {msg && <div className="note">{msg}</div>}
      <div className="tabs">{tabs.map(([k, n]) => <button key={k} className={tab === k ? 'chip on' : 'chip'} onClick={() => { setTab(k); setEditing(null); if (k === 'cats') { setCatDraft(cats); setCatErr(''); } }}>{n}</button>)}</div>

      {tab === 'cat' && editing && <Editor init={editing} cats={cats} onSave={saveItem} onCancel={() => setEditing(null)} />}
      {tab === 'cat' && !editing && (
        <>
          <div className="bar"><b>{items.length} paquetes</b>
            <button className="btn pk sm" onClick={() => setEditing({ id: uid(), cat: cats[0]?.id || '', name: '', desc: '', price: 0, active: true, imgs: [] })}>+ Nuevo paquete</button></div>
          {cats.map((c) => {
            const list = items.filter((i) => i.cat === c.id);
            return (
              <div className="panel gap" key={c.id}>
                <h3>{c.emoji} {c.name}</h3>
                {list.length ? list.map((i) => (
                  <div className="li" key={i.id}>
                    <div className="th">{i.imgs[0] ? <img src={imgUrl(i.imgs[0])} alt="" /> : c.emoji}</div>
                    <div className="t"><b>{i.name}</b><span>{money(i.price)} · {i.imgs.length} fotos</span></div>
                    <span className={i.active ? 'badge ok' : 'badge'}>{i.active ? 'Visible' : 'Oculto'}</span>
                    <div className="act">
                      {del === i.id ? (
                        <>
                          <button className="btn dg sm" onClick={() => { save({ ...data, items: items.filter((x) => x.id !== i.id) }); setDel(null); }}>Confirmar</button>
                          <button className="btn ghost sm" onClick={() => setDel(null)}>No</button>
                        </>
                      ) : (
                        <>
                          <button className="btn ghost sm" onClick={() => save({ ...data, items: items.map((x) => (x.id === i.id ? { ...x, active: !x.active } : x)) })}>{i.active ? 'Ocultar' : 'Mostrar'}</button>
                          <button className="btn ghost sm" onClick={() => setEditing(i)}>Editar</button>
                          <button className="btn ghost sm" onClick={() => setDel(i.id)}>Eliminar</button>
                        </>
                      )}
                    </div>
                  </div>
                )) : <p className="mut">Sin paquetes en esta categoría.</p>}
              </div>
            );
          })}
        </>
      )}

      {tab === 'cats' && (
        <div className="panel">
          <h3>Categorías</h3>
          {catDraft.map((c) => (
            <div className="li" key={c.id}>
              <input className="emo" value={c.emoji} onChange={(e) => setCat(c.id, 'emoji', e.target.value)} />
              <input value={c.name} onChange={(e) => setCat(c.id, 'name', e.target.value)} />
              <button className="btn ghost sm" disabled={items.some((i) => i.cat === c.id)} title="Solo se pueden eliminar categorías vacías" onClick={() => setCatDraft((d) => d.filter((x) => x.id !== c.id))}>Eliminar</button>
            </div>
          ))}
          {catErr && <div className="note err" role="alert">{catErr}</div>}
          {catsDirty && !catErr && <div className="note">Tienes cambios sin guardar.</div>}
          <div className="cta">
            <button className="btn ghost sm" onClick={() => setCatDraft((d) => [...d, { id: uid(), name: 'Nueva categoría', emoji: '🎉' }])}>+ Agregar categoría</button>
            <button className="btn pk sm" disabled={!catsDirty || busy} onClick={saveCats}>{busy ? 'Guardando…' : 'Guardar'}</button>
            <button className="btn ghost sm" disabled={!catsDirty || busy} onClick={() => { setCatDraft(cats); setCatErr(''); }}>Descartar cambios</button>
          </div>
        </div>
      )}

      {tab === 'cfg' && (
        <div className="panel">
          <h3>Ajustes del negocio</h3>
          {cfg.wa === '526670000000' && <div className="note">Pon tu número real de WhatsApp (con clave de país, ej. 52667XXXXXXX) para que los botones funcionen.</div>}
          <div className="fl">
            <div><label>Nombre del negocio</label><input {...field('name')} /></div>
            <div><label>WhatsApp (solo números)</label><input {...field('wa')} /></div>
            <div><label>Instagram (enlace)</label><input {...field('ig')} /></div>
            <div><label>Facebook (enlace)</label><input {...field('fb')} /></div>
            <div><label>TikTok (enlace)</label><input {...field('tt')} /></div>
            <div><label>Contraseña del panel</label><input {...field('pass')} /></div>
            <div><label>Nombre de la dueña</label><input {...field('owner')} /></div>
            <div><label>Frase bajo el logo</label><input {...field('tag')} /></div>
          </div>
          <label>Sobre la dueña</label><textarea {...field('ownerBio')} />
          <div className="fl">
            <div><label>Foto principal (portada)</label><input type="file" accept="image/*" onChange={(e) => setImg('heroImg', e)} />
              {cfg.heroImg && <div className="pics"><div className="pic"><img src={imgUrl(cfg.heroImg)} alt="" /><div className="b"><button onClick={() => setCfg({ ...cfg, heroImg: '' })}>Quitar</button></div></div></div>}</div>
            <div><label>Foto de la dueña</label><input type="file" accept="image/*" onChange={(e) => setImg('aboutImg', e)} />
              {cfg.aboutImg && <div className="pics"><div className="pic"><img src={imgUrl(cfg.aboutImg)} alt="" /><div className="b"><button onClick={() => setCfg({ ...cfg, aboutImg: '' })}>Quitar</button></div></div></div>}</div>
          </div>
          <div className="cta"><button className="btn pk" disabled={busy} onClick={saveCfg}>{busy ? 'Guardando…' : 'Guardar ajustes'}</button></div>
        </div>
      )}

      {tab === 'bk' && (
        <div className="panel">
          <h3>Respaldo</h3>
          <p className="mut">Los cambios se guardan en este navegador. Descarga un respaldo para no perderlos o llevarlos a otro equipo.</p>
          <div className="cta"><button className="btn pk" onClick={exportJson}>Descargar respaldo</button></div>
          <label>Importar respaldo (.json)</label>
          <input type="file" accept="application/json" onChange={importJson} />
          <div className="cta"><button className="btn ghost" onClick={() => { save(SEED); setCfg(SEED.cfg); flash('Datos de ejemplo restaurados.'); }}>Restaurar datos de ejemplo</button></div>
        </div>
      )}

      {tab === 'users' && isAdmin && <Users />}
      {tab === 'me' && <Account />}
    </div>
  );
}
