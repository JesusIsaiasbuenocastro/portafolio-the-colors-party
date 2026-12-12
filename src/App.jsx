import { useEffect, useState } from 'react';
import { useStore } from './lib.js';
import Site from './components/Site.jsx';
import Admin from './components/Admin.jsx';

export default function App() {
  const [data, save, error] = useStore();
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const onHash = () => { setHash(location.hash); if (location.hash === '#admin') scrollTo(0, 0); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

   if (!data) {
    return error
      ? <p>Error al cargar: {error}</p>
      : <p>Cargando configuración...</p>;
  }

  return hash === '#admin'
    ? <Admin data={data} save={save} error={error} />
    : <Site data={data} />;

  //return hash === '#admin' ? <Admin data={data} save={save} error={error} /> : <Site data={data} />;
}
