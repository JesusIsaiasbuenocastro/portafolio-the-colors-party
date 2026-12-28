import { useState } from 'react';
import { usersApi } from '../../api/index.js';
import { getClaims } from '../../api/http.js';
import { v, collect, hasErrors, clean } from '../../utils/Validator.js';
import Field, { a11y } from './Field.jsx';
import Modal from './Modal.jsx';

export const ROLES = [['USER', 'Usuario'], ['ADMIN', 'Administrador']];

/* Modal de alta (sin `user`) o edición (con `user`). */
export default function UserForm({ user, isMe, onClose, onSaved }) {
  const [f, setF] = useState({
    fullName: user?.fullName ?? '', username: user?.username ?? '', email: user?.email ?? '', password: '', role: user?.role ?? 'USER',
  });
  const [submitted, setSubmitted] = useState(false);
  const [serverErrs, setServerErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const check = () => collect({
    fullName: v.text('El nombre completo', { min: 2, max: 100 })(f.fullName),
    username: user ? '' : v.username(f.username),
    email: v.email(f.email),
    // En edición la contraseña es opcional: vacía = no se cambia.
    password: user && !f.password ? '' : v.password(f.password),
    role: v.select('un rol')(f.role),
  });
  const errs = { ...(submitted ? check() : {}), ...serverErrs };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerErrs(({ [k]: _, ...rest }) => rest); };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true); setErr('');
    if (hasErrors(check())) return;
    const body = {
      email: clean(f.email).toLowerCase(),
      fullName: clean(f.fullName),
      role: f.role,
      ...(f.password ? { password: f.password } : {}),
    };
    setBusy(true);
    try {
      if (user) await usersApi.update(user.id, body);
      else await usersApi.create({ ...body, username: clean(f.username).toLowerCase(), tenantId: getClaims()?.tid });
      onSaved(user ? 'Usuario actualizado.' : 'Usuario creado.');
    } catch (x) {
      setServerErrs(x.fields || {});
      setErr(x.status === 409 ? 'Ese usuario o correo ya existe.' : x.message);
      setBusy(false);
    }
  };

  return (
    <Modal title={user ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose} locked={busy}>
      <form onSubmit={submit} noValidate>
        <div className="fl">
          <Field id="u-name" label="Nombre completo *" error={errs.fullName}>
            <input {...a11y('u-name', errs.fullName)} autoFocus autoComplete="off" value={f.fullName} onChange={set('fullName')} />
          </Field>
          <Field id="u-user" label={user ? 'Usuario' : 'Usuario *'} error={errs.username} hint={user && 'El usuario no se puede cambiar.'}>
            <input {...a11y('u-user', errs.username)} autoComplete="off" disabled={!!user} value={f.username} onChange={set('username')} />
          </Field>
          <Field id="u-mail" label="Correo *" error={errs.email}>
            <input {...a11y('u-mail', errs.email)} type="email" autoComplete="off" value={f.email} onChange={set('email')} />
          </Field>
          <Field id="u-role" label="Rol *" error={errs.role} hint={isMe && 'No puedes cambiar tu propio rol.'}>
            <select {...a11y('u-role', errs.role)} disabled={isMe} value={f.role} onChange={set('role')}>
              {ROLES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Field id="u-pass" label={user ? 'Nueva contraseña' : 'Contraseña *'} error={errs.password}
          hint={`${user ? 'Déjala vacía para conservar la actual. ' : ''}Mínimo 8 caracteres, con letras y números.`}>
          <input {...a11y('u-pass', errs.password)} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />
        </Field>
        {err && <div className="note err" role="alert">{err}</div>}
        <div className="cta modal-f">
          <button className="btn ghost" type="button" disabled={busy} onClick={onClose}>Cancelar</button>
          <button className="btn pk" type="submit" disabled={busy}>{busy ? 'Guardando…' : user ? 'Guardar cambios' : 'Crear usuario'}</button>
        </div>
      </form>
    </Modal>
  );
}
