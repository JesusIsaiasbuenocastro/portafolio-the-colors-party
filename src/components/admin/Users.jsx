import { useEffect, useState } from 'react';
import { usersApi } from '../../api/index.js';
import { getClaims } from '../../api/http.js';
import { v, collect, hasErrors, clean } from '../../utils/Validator.js';
import Field, { a11y } from './Field.jsx';

const EMPTY = { fullName: '', username: '', email: '', password: '', role: 'USER' };
const ROLES = [['USER', 'Usuario'], ['ADMIN', 'Administrador']];
const roleName = (r) => ROLES.find(([k]) => k === r)?.[1] ?? r;

/* Pestaña "Usuarios": alta (POST /api/v1/users), tabla (GET /api/v1/users)
   y edición (PATCH /api/v1/users/{id}) de los usuarios de este tenant. */
export default function Users() {
  const me = getClaims();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [f, setF] = useState(EMPTY);
  const [editId, setEditId] = useState(null); // null = alta; id = edición
  const [submitted, setSubmitted] = useState(false);
  const [serverErrs, setServerErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ t: '', err: false });

  const fetchList = async () => {
    setLoading(true); setLoadErr('');
    try { setList(await usersApi.list()); }
    catch (x) { setLoadErr(x.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchList(); }, []);

  const check = () => collect({
    fullName: v.text('El nombre completo', { min: 2, max: 100 })(f.fullName),
    username: v.username(f.username),
    email: v.email(f.email),
    // En edición la contraseña es opcional: vacía = no se cambia.
    password: editId && !f.password ? '' : v.password(f.password),
    role: v.select('un rol')(f.role),
  });
  const errs = { ...(submitted ? check() : {}), ...serverErrs };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerErrs(({ [k]: _, ...rest }) => rest); };

  const reset = () => { setF(EMPTY); setEditId(null); setSubmitted(false); setServerErrs({}); };
  const startEdit = (u) => {
    setF({ fullName: u.fullName ?? '', username: u.username ?? '', email: u.email ?? '', password: '', role: u.role ?? 'USER' });
    setEditId(u.id); setSubmitted(false); setServerErrs({}); setMsg({ t: '' });
    scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true); setMsg({ t: '' });
    if (hasErrors(check())) return;
    const body = {
      username: clean(f.username).toLowerCase(),
      email: clean(f.email).toLowerCase(),
      fullName: clean(f.fullName),
      role: f.role,
      ...(f.password ? { password: f.password } : {}),
    };
    setBusy(true);
    try {
      if (editId) await usersApi.update(editId, body);
      else await usersApi.create({ ...body, tenantId: me?.tid });
      setMsg({ t: editId ? 'Usuario actualizado.' : 'Usuario creado.' });
      reset();
      fetchList();
    } catch (x) {
      setServerErrs(x.fields || {});
      setMsg({ t: x.status === 409 ? 'Ese usuario o correo ya existe.' : x.message, err: true });
    } finally { setBusy(false); }
  };

  return (
    <div className="split">
      <form className="panel" onSubmit={submit} noValidate>
        <h3>{editId ? 'Editar usuario' : 'Alta de usuario'}</h3>
        <p className="mut">{editId ? 'Deja la contraseña vacía para conservar la actual.' : 'El usuario quedará registrado en este negocio.'}</p>
        <div className="fl">
          <Field id="u-name" label="Nombre completo *" error={errs.fullName}>
            <input {...a11y('u-name', errs.fullName)} autoComplete="off" value={f.fullName} onChange={set('fullName')} />
          </Field>
          <Field id="u-user" label="Usuario *" error={errs.username}>
            <input {...a11y('u-user', errs.username)} autoComplete="off" value={f.username} onChange={set('username')} />
          </Field>
          <Field id="u-mail" label="Correo *" error={errs.email}>
            <input {...a11y('u-mail', errs.email)} type="email" autoComplete="off" value={f.email} onChange={set('email')} />
          </Field>
          <Field id="u-role" label="Rol *" error={errs.role}>
            <select {...a11y('u-role', errs.role)} value={f.role} onChange={set('role')}>
              {ROLES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
          <Field id="u-pass" label={editId ? 'Nueva contraseña' : 'Contraseña *'} error={errs.password} hint="Mínimo 8 caracteres, con letras y números.">
            <input {...a11y('u-pass', errs.password)} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />
          </Field>
        </div>
        {msg.t && <div className={msg.err ? 'note err' : 'note'} role={msg.err ? 'alert' : 'status'}>{msg.t}</div>}
        <div className="cta">
          <button className="btn pk" type="submit" disabled={busy}>{busy ? 'Guardando…' : editId ? 'Guardar cambios' : 'Crear usuario'}</button>
          {editId && <button className="btn ghost" type="button" onClick={reset}>Cancelar</button>}
        </div>
      </form>

      <div className="panel">
        <div className="bar"><h3>Usuarios registrados</h3><button className="btn ghost sm" onClick={fetchList} disabled={loading}>Actualizar</button></div>
        {loadErr && <div className="note err" role="alert">{loadErr}</div>}
        {loading ? <p className="mut">Cargando usuarios…</p> : !list.length ? <p className="mut">Aún no hay usuarios.</p> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th className="r">Acciones</th></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id} className={u.id === me?.uid ? 'me' : ''}>
                    <td>{u.fullName}{u.id === me?.uid && <span className="mut"> (tú)</span>}</td>
                    <td>{u.username}</td>
                    <td>{u.email}</td>
                    <td><span className={u.role === 'ADMIN' ? 'badge adm' : 'badge'}>{roleName(u.role)}</span></td>
                    <td className="r"><button className="btn ghost sm" onClick={() => startEdit(u)}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
