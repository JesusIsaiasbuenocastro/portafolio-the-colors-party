import { useEffect, useRef } from 'react';

/* Modal sobre <dialog> nativo: el navegador atrapa el foco, bloquea el fondo y cierra con Esc.
   `locked` impide cerrarlo mientras hay una petición en curso. */
export default function Modal({ title, onClose, locked = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className="modal" aria-labelledby="modal-t" onCancel={(e) => { e.preventDefault(); if (!locked) onClose(); }}>
      <div className="modal-h">
        <h3 id="modal-t">{title}</h3>
        <button type="button" className="modal-x" aria-label="Cerrar" disabled={locked} onClick={onClose}>✕</button>
      </div>
      {children}
    </dialog>
  );
}
