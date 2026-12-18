import { useEffect, useState } from 'react';
import { usersApi } from '../../api/index.js';
import { getClaims } from '../../api/http.js';
import { v, collect, hasErrors, clean } from '../../utils/Validator.js';
import Field, { a11y } from './Field.jsx';

/* Pestaña "Mi cuenta": la cuenta logueada cambia su nombre, correo y contraseña.
   Usa PATCH /api/v1/users/{uid}; uid, usuario y rol salen del JWT. */
export default function Account() {
  const me = getClaims();
  const [f, setF] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [orig, setOrig] = useState(null); // datos actuales del usuario (para mandar username/role sin cambios)
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [serverErrs, setServerErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ t: '', err: false });

  // Precarga nombre y correo buscando al usuario logueado en la lista del tenant.
  useEffect(() => {
    (async () => {
      try {
        const u = (await usersApi.list()).find((x) => x.id === me?.uid || x.username === me?.sub);
        if (u) { setOrig(u); setF((o) => ({ ...o, fullName: u.fullName ?? '', email: u.email ?? '' })); }
      } catch { /* sin permiso para listar: el formulario arranca vacío */ }
      finally { setLoading(false); }
    })();
  }, []);

  const check = () => collect({
    fullName: v.text('El nombre completo', { min: 2, max: 100 })(f.fullName),
    email: v.email(f.email),
    password: f.password ? v.password(f.password) : '',
    confirm: f.password ? v.match(f.password)(f.confirm) : '',
  });
  const errs = { ...(submitted ? check() : {}), ...serverErrs };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerErrs(({ [k]: _, ...rest }) => rest); };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true); setMsg({ t: '' });
    if (hasErrors(check())) return;
    if (!me?.uid) return setMsg({ t: 'No se pudo identificar tu cuenta. Vuelve a iniciar sesión.', err: true });
    const body = {
      username: orig?.username ?? me.sub,
      role: orig?.role ?? me.role,
      fullName: clean(f.fullName),
      email: clean(f.email).toLowerCase(),
      ...(f.password ? { password: f.password } : {}),
    };
    setBusy(true);
    try {
      await usersApi.update(me.uid, body);
      setOrig((o) => ({ ...o, ...body, password: undefined }));
      setF((o) => ({ ...o, password: '', confirm: '' }));
      setSubmitted(false);
      setMsg({ t: f.password ? 'Datos y contraseña actualizados.' : 'Datos actualizados.' });
    } catch (x) {
      setServerErrs(x.fields || {});
      setMsg({ t: x.status === 409 ? 'Ese correo ya está en uso.' : x.message, err: true });
    } finally { setBusy(false); }
  };

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h3>Mi cuenta</h3>
      <p className="mut">Sesión iniciada como <b>{me?.sub}</b>{me?.role ? ` · ${me.role === 'ADMIN' ? 'Administrador' : 'Usuario'}` : ''}</p>
      {loading ? <p className="mut">Cargando tus datos…</p> : (
        <>
          <div className="fl">
            <Field id="a-name" label="Nombre completo *" error={errs.fullName}>
              <input {...a11y('a-name', errs.fullName)} autoComplete="name" value={f.fullName} onChange={set('fullName')} />
            </Field>
            <Field id="a-mail" label="Correo *" error={errs.email}>
              <input {...a11y('a-mail', errs.email)} type="email" autoComplete="email" value={f.email} onChange={set('email')} />
            </Field>
          </div>
          <h3 style={{ marginTop: 22 }}>Cambiar contraseña</h3>
          <p className="mut">Déjalo vacío si no quieres cambiarla.</p>
          <div className="fl">
            <Field id="a-pass" label="Nueva contraseña" error={errs.password} hint="Mínimo 8 caracteres, con letras y números.">
              <input {...a11y('a-pass', errs.password)} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />
            </Field>
            <Field id="a-conf" label="Confirmar contraseña" error={errs.confirm}>
              <input {...a11y('a-conf', errs.confirm)} type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} disabled={!f.password} />
            </Field>
          </div>
        </>
      )}
      {msg.t && <div className={msg.err ? 'note err' : 'note'} role={msg.err ? 'alert' : 'status'}>{msg.t}</div>}
      <div className="cta"><button className="btn pk" type="submit" disabled={busy || loading}>{busy ? 'Guardando…' : 'Guardar cambios'}</button></div>
    </form>
  );
}
