// Cada validador devuelve '' si el valor es válido, o el mensaje de error en español.
export const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const v = {
  required: (label) => (x) => (clean(x) ? '' : `${label} es obligatorio.`),
  text: (label, { min = 1, max = 100, required = true } = {}) => (x) => {
    const s = clean(x);
    if (!s) return required ? `${label} es obligatorio.` : '';
    if (/[<>]/.test(s)) return `${label} no puede contener los caracteres < o >.`;
    if (s.length < min) return `${label} debe tener al menos ${min} caracteres.`;
    if (s.length > max) return `${label} no puede superar ${max} caracteres.`;
    return '';
  },
  username: (x) => {
    const s = clean(x);

    if (!s) return 'El usuario es obligatorio.';
    if (s.length < 3) return 'El usuario debe tener al menos 3 caracteres.';
    if (s.length > 50) return 'El usuario no puede superar 50 caracteres.';

    return '';
  },
  email: (x) => {
    const s = clean(x);
    if (!s) return 'El correo es obligatorio.';
    return EMAIL.test(s) && s.length <= 120 ? '' : 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  },
  password: (x) => {
    const s = String(x ?? '');
    if (!s) return 'La contraseña es obligatoria.';
    if (s.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    if (s.length > 72) return 'La contraseña no puede superar 72 caracteres.';
    return /[A-Za-z]/.test(s) && /\d/.test(s) ? '' : 'Incluye al menos una letra y un número.';
  },
  match: (other) => (x) => (x === other ? '' : 'Las contraseñas no coinciden.'),
  price: (x) => {
    const s = String(x ?? '').trim();
    if (!s) return 'El precio es obligatorio.';
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return 'Escribe un número válido, con máximo 2 decimales.';
    const n = Number(s);
    if (n <= 0) return 'El precio debe ser mayor a 0.';
    return n > 999999 ? 'El precio no puede superar $999,999.' : '';
  },
  phone: (x) => {
    const d = String(x ?? '').replace(/[\s()+-]/g, '');
    if (!d) return 'El número de WhatsApp es obligatorio.';
    if (!/^\d+$/.test(d)) return 'Usa solo números (con clave de país, ej. 52667XXXXXXX).';
    return d.length >= 10 && d.length <= 15 ? '' : 'El número debe tener entre 10 y 15 dígitos.';
  },
  url: (domain) => (x) => {
    const s = clean(x);
    if (!s) return '';
    try {
      const u = new URL(s);
      if (!/^https?:$/.test(u.protocol)) throw 0;
      if (domain && !(u.hostname === domain || u.hostname.endsWith(`.${domain}`))) return `El enlace debe ser de ${domain}.`;
      return '';
    } catch { return 'Escribe un enlace completo que empiece con https://'; }
  },
  select: (label) => (x) => (x ? '' : `Elige ${label}.`),
  emoji: (x) => {
    const s = clean(x);
    if (!s) return 'Elige un emoji.';
    return [...s].length > 4 || /[\p{L}\p{N}]/u.test(s) ? 'Usa un solo emoji, sin letras ni números.' : '';
  },
};

export const collect = (checks) => Object.fromEntries(Object.entries(checks).filter(([, m]) => m));
export const hasErrors = (e) => Object.keys(e).length > 0;

const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const checkImage = (f) =>
  !IMG_TYPES.includes(f.type) ? `"${f.name}": solo se permiten JPG, PNG o WebP.`
  : f.size > 8 * 1024 * 1024 ? `"${f.name}": pesa más de 8 MB.` : '';
