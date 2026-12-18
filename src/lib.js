import { useState, useEffect, useCallback, useRef } from 'react';
import { http } from './api/http';
const API_URL = import.meta.env.VITE_API_URL;
const TENANT_CODE = import.meta.env.VITE_TENANT;

export const KEY = 'decolors_v2';
export const uid = () => Math.random().toString(36).slice(2, 9);
export const money = (n) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(+n || 0);
export const waLink = (cfg, msg) =>
  `https://wa.me/${String(cfg.wa || '').replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;

export const SEED = {
  cfg: {
    name: 'Decolors Party',
    tag: 'Decoración con globos para fiestas y eventos',
    wa: '526670000000',
    ig: 'https://www.instagram.com/decolors_party',
    fb: '', tt: '',
    owner: 'Tu nombre',
    ownerBio: 'Cuéntales aquí cómo empezó tu negocio y qué te apasiona de decorar celebraciones. Puedes editar este texto desde el panel de administración.',
    heroImg: '', aboutImg: '',
    pass: 'admin123',
  },
  why: [
    { e: '💛', t: 'Atención personalizada de principio a fin' },
    { e: '💎', t: 'Materiales y globos de primera calidad' },
    { e: '🎨', t: 'Diseños a tu medida: tema, colores y estilo' },
    { e: '⏰', t: 'Puntualidad en montaje y entrega' },
  ],
  cats: [
    { id: 'graduacion', name: 'Graduación', emoji: '🎓' },
    { id: 'baby', name: 'Baby Shower', emoji: '🍼' },
    { id: 'cumple', name: 'Cumpleaños', emoji: '🎂' },
    { id: 'boda', name: 'Bodas y XV años', emoji: '💐' },
  ],
  items: [
    { id: 'a1', cat: 'graduacion', name: 'Arco de globos graduación', desc: 'Arco orgánico con los colores de la generación, número del año y detalles de toga.', price: 1800, active: true, imgs: [] },
    { id: 'a2', cat: 'graduacion', name: 'Mesa de dulces graduación', desc: 'Mesa temática con mantel, letrero, dulces y pastel decorativo.', price: 2600, active: true, imgs: [] },
    { id: 'b1', cat: 'baby', name: 'Baby Shower clásico', desc: 'Arco de globos, letrero de bienvenida y centros de mesa en tonos pastel.', price: 2200, active: true, imgs: [] },
    { id: 'b2', cat: 'baby', name: 'Revelación de género', desc: 'Globos sorpresa, escenografía y fondo para fotos.', price: 1500, active: true, imgs: [] },
    { id: 'c1', cat: 'cumple', name: 'Cumpleaños infantil', desc: 'Tema a elegir: arco, backdrop, globos y mesa principal.', price: 1900, active: true, imgs: [] },
    { id: 'c2', cat: 'cumple', name: 'Cumpleaños adulto minimalista', desc: 'Globos en tonos metálicos, letrero y fondo para fotos.', price: 1600, active: true, imgs: [] },
    { id: 'd1', cat: 'boda', name: 'Arco floral y globos XV años', desc: 'Entrada decorada, mesa principal y detalles personalizados.', price: 3200, active: true, imgs: [] },
  ],
};

/* Capa de almacenamiento: hoy usa localStorage.
   Para producción, sustituye load()/persist() por llamadas a tu API REST (Spring Boot). */
/*const load = () => {
  try { const s = localStorage.getItem(KEY); return s ? { ...SEED, ...JSON.parse(s) } : SEED; } catch { return SEED; }
};*/

// Obtener configuración desde Spring Boot
const load = async (signal) => {
  let response;
  try {
    response = await fetch(`${API_URL}/api/v1/public/sites/${TENANT_CODE}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    // Sin conexión o API apagada → status 0 (página de mantenimiento).
    throw Object.assign(new Error('No se pudo conectar con el servidor.'), { status: 0 });
  }
  if (!response.ok) {
    throw Object.assign(new Error(`Error al obtener configuración: ${response.status}`), { status: response.status });
  }
  return await response.json();
};

//Guarda la configuracion en local storage
//const persist = (d) => localStorage.setItem(KEY, JSON.stringify(d));
// Guardar configuración en Spring Boot
const persist = (data) => http.put('/api/v1/site-config', data);

/* Sube una imagen a POST /api/v1/site-config/images (multipart, campo "file")
   y devuelve la URL que regresa el endpoint. Esa URL es la que se guarda en el JSON de configuración. */
export async function uploadImage(file, max = 1200) {
  const blob = await resizeImage(file, max, 'blob');
  const form = new FormData();
  form.append('file', blob, file.name.replace(/\.[^.]+$/, '') + '.jpg');
  const res = await http.post('/api/v1/site-config/images', form);
  // Acepta { url }, { imageUrl }, { location } o un string plano.
  const url = typeof res === 'string' ? res : res?.url ?? res?.imageUrl ?? res?.location ?? res?.path;
  if (!url) throw new Error('La API no regresó la URL de la imagen.');
  return url;
}

/* Las fotos recién elegidas se guardan como data URL (vista previa local, aún no subidas).
   Al pulsar "Guardar" se suben con uploadPending() y se reemplazan por la URL de la API. */
export const isPending = (u) => typeof u === 'string' && u.startsWith('data:');

export async function uploadPending(u, max = 1200) {
  if (!isPending(u)) return u; // ya es una URL de la API
  const blob = await (await fetch(u)).blob();
  return uploadImage(new File([blob], `foto-${uid()}.jpg`, { type: blob.type || 'image/jpeg' }), max);
}

/* Convierte la URL guardada en una que el <img> pueda mostrar:
   si la API regresa una ruta relativa (/uploads/...) se antepone VITE_API_URL. */
export const imgUrl = (u) => (!u || /^(https?:|data:|blob:)/.test(u) ? u : `${API_URL}${u.startsWith('/') ? '' : '/'}${u}`);

export function useStore() {
  const [data, setDataState] = useState(null);
  const [error, setError] = useState('');
  // Copia siempre actualizada del JSON completo (cfg, why, cats, items, …) para armar el PUT.
  const dataRef = useRef(null);
  const setData = (d) => { dataRef.current = d; setDataState(d); };

  // Error de carga inicial: { status, message }. status 404 = sitio no encontrado; 0/5xx = mantenimiento.
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => { setLoadError(null); setAttempt((n) => n + 1); }, []);

  // Cargar configuración al iniciar (y cada vez que se llama reload()).
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((result) => { setData(result); setError(''); setLoadError(null); })
      .catch((err) => { if (err.name !== 'AbortError') setLoadError({ status: err.status ?? 0, message: err.message }); });
    return () => controller.abort();
  }, [attempt]);

  // Guardar configuración.
  // PUT reemplaza todo el recurso: se envía SIEMPRE el JSON completo.
  // `next` puede ser el objeto completo o solo lo que cambió ({ items }, { cfg }, …): se combina con el actual.
  const save = useCallback(async (next) => {
    const full = { ...dataRef.current, ...next };
    try {
      setError('');
      const result = await persist(full);
      // El estado queda con lo que se envió (el JSON completo), no con la respuesta de la API,
      // por si el backend responde 204 o solo una parte del objeto.
      setData(full);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  return [data, save, error, loadError, reload];
}




/*export function useStore() {
  const [data, setData] = useState(load);
  const [error, setError] = useState('');
  const save = (next) => {
    setData(next);
    try { persist(next); setError(''); }
    catch { setError('No hay espacio para guardar tantas fotos. Usa fotos más ligeras o elimina algunas.'); }
  };
  return [data, save, error];
}*/

export function resizeImage(file, max = 900, as = 'dataurl') {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      if (as === 'blob') c.toBlob((b) => (b ? ok(b) : fail(new Error('No se pudo procesar la imagen.'))), 'image/jpeg', 0.78);
      else ok(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = fail;
    img.src = url;
  });
}
