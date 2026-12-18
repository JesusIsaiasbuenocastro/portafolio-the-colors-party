import { useEffect, useState } from 'react';
import { useStore } from './lib.js';
import Site from './components/Site.jsx';
import Admin from './components/Admin.jsx';
import Unavailable from './components/Unavailable.jsx';

export default function App() {
  const [data, save, error, loadError, reload] = useStore();
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const onHash = () => { setHash(location.hash); if (location.hash === '#admin') scrollTo(0, 0); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  if (!data) {
    if (loadError) return <Unavailable status={loadError.status} onRetry={reload} />;
    return <div className="boot" role="status"><span className="spinner" aria-hidden="true" />Cargando…</div>;
  }

  return hash === '#admin'
    ? <Admin data={data} save={save} error={error} />
    : <Site data={data} />;

  //return hash === '#admin' ? <Admin data={data} save={save} error={error} /> : <Site data={data} />;
}
