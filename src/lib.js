import { useState,useEffect,useCallback } from 'react';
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
  const response = await fetch(`${API_URL}/api/v1/public/sites/${TENANT_CODE}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    },
    signal
  });


  if (!response.ok) {
    throw new Error(`Error al obtener configuración: ${response.status}`);
  }

  return await response.json();
};

//Guarda la configuracion en local storage
//const persist = (d) => localStorage.setItem(KEY, JSON.stringify(d));
// Guardar configuración en Spring Boot
const persist = async (data) => {
 const response =  http.put ("/api/v1/site-config", data);
  // Soportar respuestas 200 con JSON y 204 sin contenido.
  
  return   response;
};




export function useStore() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Cargar configuración al iniciar
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const result = await load(controller.signal);
        setData(result);
        setError('');
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, []);

  // Guardar configuración
  const save = useCallback(async (next) => {
    try {
      setError('');

      //mandar llamar el api para el guardado de imagees

      const result = await persist(next);

      setData(result);

      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  return [data, save, error];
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

export function resizeImage(file, max = 900) {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = fail;
    img.src = url;
  });
}
