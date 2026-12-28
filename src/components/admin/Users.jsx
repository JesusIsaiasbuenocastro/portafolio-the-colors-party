import { useEffect, useState } from 'react';
import { usersApi } from '../../api/index.js';
import { getClaims } from '../../api/http.js';
import Modal from './Modal.jsx';
import UserForm, { ROLES } from './UserForm.jsx';

const roleName = (r) => ROLES.find(([k]) => k === r)?.[1] ?? r;

/* Pestaña "Usuarios": tabla paginada de los usuarios del tenant.
   Alta y edición en modal (UserForm), inhabilitar/habilitar (PATCH enabled) y eliminar (DELETE). */
export default function Users() {
  const me = getClaims();
  const [res, setRes] = useState(null); // página actual: { content, page, totalPages, totalElements }
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = cerrado; {} = alta; { user } = edición
  const [del, setDel] = useState(null);   // usuario por eliminar
  const [delErr, setDelErr] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ t: '', err: false });
  const list = res?.content ?? [];

  const fetchPage = async (p = page) => {
    setLoading(true);
    try { setRes(await usersApi.page(p)); }
    catch (x) { setMsg({ t: x.message, err: true }); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchPage(page); }, [page]);

  const saved = (t) => { setForm(null); setMsg({ t }); fetchPage(); };

  const toggle = async (u) => {
    setBusyId(u.id); setMsg({ t: '' });
    try {
      await usersApi.update(u.id, { enabled: !u.enabled });
      setMsg({ t: `${u.username} quedó ${u.enabled ? 'inhabilitado' : 'habilitado'}.` });
      await fetchPage();
    } catch (x) { setMsg({ t: x.message, err: true }); }
    finally { setBusyId(null); }
  };

  const remove = async () => {
    setBusyId(del.id); setDelErr(''); setMsg({ t: '' });
    try {
      await usersApi.remove(del.id);
      setMsg({ t: `${del.username} fue eliminado.` });
      setDel(null);
      // Si era el último de la página, regresa a la anterior.
      if (list.length === 1 && page > 0) setPage(page - 1); else await fetchPage();
    } catch (x) { setDelErr(x.message); }
    finally { setBusyId(null); }
  };

  return (
    <div className="panel">
      <div className="bar">
        <h3>Usuarios{res && <span className="mut"> ({res.totalElements ?? list.length})</span>}</h3>
        <button className="btn pk sm" onClick={() => { setMsg({ t: '' }); setForm({}); }}>+ Nuevo usuario</button>
      </div>
      {msg.t && <div className={msg.err ? 'note err' : 'note'} role={msg.err ? 'alert' : 'status'}>{msg.t}</div>}
      {!res ? (loading ? <p className="mut">Cargando usuarios…</p> : <button className="btn ghost sm" onClick={() => { setMsg({ t: '' }); fetchPage(); }}>Reintentar</button>)
        : !list.length ? <p className="mut">Aún no hay usuarios.</p> : (
          <div className="tbl-wrap" aria-busy={loading}>
            <table className="tbl">
              <thead><tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th className="r">Acciones</th></tr></thead>
              <tbody>
                {list.map((u) => {
                  const isMe = u.id === me?.uid;
                  return (
                    <tr key={u.id} className={`${isMe ? 'me' : ''}${u.enabled ? '' : ' off'}`}>
                      <td>{u.fullName}{isMe && <span className="mut"> (tú)</span>}</td>
                      <td>{u.username}</td>
                      <td>{u.email}</td>
                      <td><span className={u.role === 'ADMIN' ? 'badge adm' : 'badge'}>{roleName(u.role)}</span></td>
                      <td><span className={u.enabled ? 'badge ok' : 'badge'}>{u.enabled ? 'Activo' : 'Inhabilitado'}</span></td>
                      <td className="r">
                        <div className="act">
                          <button className="btn ghost sm" disabled={busyId === u.id} onClick={() => { setMsg({ t: '' }); setForm({ user: u }); }}>Editar</button>
                          {/* Nadie puede inhabilitar ni eliminar su propia cuenta: se quedaría sin acceso. */}
                          {!isMe && (
                            <>
                              <button className="btn ghost sm" disabled={busyId === u.id} onClick={() => toggle(u)}>{u.enabled ? 'Inhabilitar' : 'Habilitar'}</button>
                              <button className="btn ghost sm del" disabled={busyId === u.id} onClick={() => { setDelErr(''); setDel(u); }}>Eliminar</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      {res?.totalPages > 1 && (
        <div className="cta pager">
          <button className="btn ghost sm" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Anterior</button>
          <span className="mut">Página {page + 1} de {res.totalPages}</span>
          <button className="btn ghost sm" disabled={page + 1 >= res.totalPages || loading} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}

      {form && <UserForm user={form.user} isMe={!!form.user && form.user.id === me?.uid} onClose={() => setForm(null)} onSaved={saved} />}
      {del && (
        <Modal title="Eliminar usuario" onClose={() => setDel(null)} locked={busyId === del.id}>
          <p>¿Eliminar a <b>{del.fullName || del.username}</b> ({del.username})? Si solo quieres quitarle el acceso por un tiempo, usa “Inhabilitar”.</p>
          {delErr && <div className="note err" role="alert">{delErr}</div>}
          <div className="cta modal-f">
            <button className="btn ghost" disabled={busyId === del.id} onClick={() => setDel(null)}>Cancelar</button>
            <button className="btn dg" disabled={busyId === del.id} onClick={remove}>{busyId === del.id ? 'Eliminando…' : 'Eliminar'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
