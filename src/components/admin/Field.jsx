// Campo con etiqueta, ayuda y mensaje de error accesible.
export default function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="err" id={`${id}-e`} role="alert">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
export const a11y = (id, error) => ({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-e` : undefined });
