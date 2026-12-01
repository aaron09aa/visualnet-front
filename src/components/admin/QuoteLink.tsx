import { useState } from 'react';
import { signedQuote } from '../../lib/quotes';

export default function QuoteLink({ path, name }: { path: string; name: string }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const prepare = async () => {
    setBusy(true); setError(''); setUrl('');
    try { setUrl(await signedQuote(path)); setExpiresAt(Date.now() + 300_000); }
    catch { setError('No se pudo abrir el archivo. Comprueba tu sesión y vuelve a intentar.'); }
    finally { setBusy(false); }
  };
  return <div>
    <button type="button" disabled={busy} onClick={() => void prepare()} className="text-blue-700 underline">{busy ? 'Preparando…' : `Preparar enlace: ${name}`}</button>
    {url && <p><a href={url} target="_blank" rel="noopener noreferrer" onClick={e => { if (Date.now() >= expiresAt) { e.preventDefault(); setUrl(''); setError('El enlace venció. Prepara uno nuevo.'); } }}>Abrir archivo (enlace válido 5 minutos)</a></p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
