# Decolors Party — sitio y panel de catálogo (React + Vite)

Sitio público con catálogo por categoría, botón de WhatsApp y redes sociales, más un panel de administración (`/#admin`) para gestionar paquetes, fotos, categorías y ajustes.

## Requisitos
- Node.js 18 o superior (https://nodejs.org)

## Ejecutar en tu equipo
```bash
npm install
npm run dev        # abre http://localhost:5173
```

## Generar la versión para publicar
```bash
npm run build      # crea la carpeta dist/
npm run preview    # prueba la versión final en http://localhost:4173
```
La carpeta `dist/` es estática: súbela a S3 + CloudFront, Netlify, Nginx o cualquier hosting.
(No abras `dist/index.html` con doble clic: el navegador bloquea los módulos en `file://`. Usa `npm run preview` o un servidor estático.)

## Primeros pasos
1. Entra a `http://localhost:5173/#admin` con la contraseña `admin123`.
2. En **Ajustes** cambia la contraseña, pon tu número real de WhatsApp (`52667XXXXXXX`), los enlaces de redes, el nombre de la dueña y las fotos de portada.
3. En **Catálogo** crea tus paquetes, precios y fotos por categoría.

## Estructura
```
src/
  App.jsx                 enrutado por hash (#admin) y estado
  lib.js                  datos de ejemplo, utilidades y almacenamiento
  styles.css
  components/
    Site.jsx              sitio público (portada, nosotros, catálogo, contacto)
    Admin.jsx             panel de administración
```

## Limitaciones actuales (prototipo)
- Los datos se guardan en el `localStorage` del navegador de quien edita: los visitantes no ven esos cambios. Para producción, reemplaza `load()` y `persist()` en `src/lib.js` por llamadas a una API REST (p. ej. Spring Boot) con base de datos y almacenamiento de imágenes.
- La contraseña se valida en el navegador y no es segura. En producción debe ser autenticación real en el servidor.
- Reemplaza los paquetes, precios, textos y fotos de ejemplo por los reales del negocio.
