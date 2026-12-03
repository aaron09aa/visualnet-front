import { useRef, useState } from 'react';
import { deliverReply, submitContactOnce } from '../lib/delivery';
import './demo.css';

type State = 'idle' | 'sending' | 'uncertain' | 'sent';
type Inquiry = { id: number; name: string; email: string; message: string; state: State };
const initial: Inquiry[] = [
  { id: 1, name: 'Equipo Horizonte', email: 'equipo@example.invalid', message: 'Necesitamos conectar dos plantas y organizar el rack de comunicaciones de nuestra oficina.', state: 'idle' },
  { id: 2, name: 'Centro Aurora', email: 'centro@example.invalid', message: 'Buscamos ampliar la cobertura Wi-Fi de un centro de formación.', state: 'sent' },
];

export default function Demo() {
  const [messages, setMessages] = useState<Inquiry[]>(initial);
  const [selected, setSelected] = useState(1);
  const [reply, setReply] = useState('Gracias por escribirnos. Podemos coordinar una visita técnica para preparar tu cotización.');
  const [scenario, setScenario] = useState('success');
  const [notice, setNotice] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [linkNotice, setLinkNotice] = useState('');
  const lock = useRef(false);
  const identities = useRef(new Set<string>());
  const current = messages.find(m => m.id === selected)!;
  const updateState = (state: State) => setMessages(all => all.map(m => m.id === selected ? { ...m, state } : m));

  async function submitContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim();
    const message = String(data.get('message')).trim();
    if (!name || !email || !message) return;
    const identity = JSON.stringify([name, email, message]);
    const result = await submitContactOnce({
      insert: async () => {
        if (identities.current.has(identity)) return { code: '23505' };
        identities.current.add(identity);
        const id = Date.now();
        setMessages(all => [{ id, name, email, message, state: 'idle' }, ...all]);
        setSelected(id);
        return null;
      },
      notify: async () => {},
    });
    setNotice(result === 'duplicate' ? 'Este contacto ya está guardado. No se creó otro mensaje.' : 'Contacto de prueba guardado. Puedes responder desde la bandeja.');
  }

  async function sendReply() {
    if (lock.current || !reply.trim()) return;
    lock.current = true;
    try {
      const result = await deliverReply({
        claim: async () => { if (current.state !== 'idle') return false; updateState('sending'); return true; },
        send: async () => {
          await new Promise(resolve => setTimeout(resolve, 350));
          if (scenario === 'uncertain') throw new Error('Simulated provider timeout');
        },
        finish: async sent => { updateState(sent ? 'sent' : 'uncertain'); return true; },
      });
      setNotice(result === 'sent' ? 'Respuesta simulada registrada una sola vez.' : result === 'blocked' ? 'El mensaje ya tiene una respuesta o un intento pendiente.' : 'Resultado incierto: el reenvío está bloqueado hasta revisar el proveedor.');
    } finally { lock.current = false; }
  }

  return <div className="vn-demo">
    <a className="demo-skip" href="#demo-main">Saltar al contenido</a>
    <header className="demo-header"><a href="/demo" aria-label="Visual Net demo, inicio" className="demo-brand"><img src="/logo.png" alt="" width={42} height={42} /> Visual Net<span className="demo-badge">DEMO</span></a><a href="https://github.com/aaron09aa/visualnet-front">Ver código ↗</a></header>
    <main id="demo-main">
      <section className="demo-hero"><p className="demo-eyebrow">Infraestructura conectada. Gestión clara.</p><h1>Del primer contacto<br />a una respuesta confiable.</h1><p>Explora cómo Visual Net organiza consultas y cotizaciones de proyectos de redes.</p><p className="demo-disclaimer">Entorno de demostración con datos ficticios. Todo ocurre en esta pestaña: no se envían correos ni se consultan servicios reales. Recargar restablece la demo.</p><a className="demo-primary" href="#inbox">Explorar la bandeja ↓</a></section>
      <section className="demo-metrics" aria-label="Resumen de la bandeja"><div><strong>{messages.length}</strong><span>Consultas</span></div><div><strong>{messages.filter(m => m.state === 'sent').length}</strong><span>Respondidas</span></div><div><strong>{messages.filter(m => m.state === 'uncertain').length}</strong><span>Por confirmar</span></div></section>
      <section id="inbox" className="demo-workspace" aria-labelledby="inbox-title">
        <div className="demo-section-title"><p className="demo-eyebrow">01 / Administración</p><h2 id="inbox-title">Bandeja de consultas</h2><p>Selecciona una consulta y prueba una respuesta correcta o un fallo de confirmación.</p></div>
        <div className="demo-inbox"><nav aria-label="Consultas ficticias" className="demo-list">{messages.map(m => <button key={m.id} aria-pressed={selected === m.id} onClick={() => { setSelected(m.id); setNotice(''); setExpiresAt(0); setLinkNotice(''); }}><strong>{m.name}</strong><span>{m.message}</span><small>{m.state === 'sent' ? 'Respondida' : m.state === 'uncertain' ? 'Por confirmar' : m.state === 'sending' ? 'Enviando' : 'Nueva consulta'}</small></button>)}</nav>
          <article className="demo-detail"><p className="demo-eyebrow">Consulta seleccionada</p><h3>{current.name}</h3><p className="demo-email">{current.email}</p><p>{current.message}</p>
            <div className="demo-attachment"><strong>Cotización de ejemplo</strong><p>En producción, solo un administrador puede generar un enlace de lectura temporal.</p><button onClick={() => { setExpiresAt(Date.now() + 300000); setLinkNotice('Enlace simulado preparado; vence en 5 minutos.'); }}>Preparar enlace de ejemplo</button>{expiresAt > 0 && <button onClick={() => setLinkNotice(Date.now() >= expiresAt ? 'El enlace venció. Prepara uno nuevo.' : 'Vista previa simulada: cotización de cableado estructurado, visita técnica y certificación. No es un archivo real.')}>Abrir vista previa</button>}<p role="status">{linkNotice}</p></div>
            <label htmlFor="demo-reply">Respuesta</label><textarea id="demo-reply" maxLength={10000} value={reply} disabled={current.state !== 'idle'} onChange={e => setReply(e.target.value)} rows={4} />
            <label htmlFor="demo-scenario">Resultado a simular</label><select id="demo-scenario" value={scenario} disabled={current.state !== 'idle'} onChange={e => setScenario(e.target.value)}><option value="success">Correo aceptado y registrado</option><option value="uncertain">Proveedor sin confirmación</option></select>
            <button className="demo-primary" disabled={current.state !== 'idle' || !reply.trim()} onClick={() => void sendReply()}>{current.state === 'sending' ? 'Simulando…' : current.state === 'sent' ? 'Respuesta registrada' : current.state === 'uncertain' ? 'Reenvío bloqueado' : 'Simular respuesta'}</button>
            {current.state === 'uncertain' && <aside className="demo-warning"><p>En el panel real debes comprobar EmailJS o Enviados y esperar al menos dos minutos antes de reconciliar el intento. Aquí puedes explorar ambos resultados.</p><button onClick={() => { updateState('sent'); setNotice('Confirmación simulada: se registró el envío sin repetirlo.'); }}>Simular que se confirmó el envío</button><button onClick={() => { updateState('idle'); setNotice('Fallo verificado simulado: ya puedes intentar una nueva respuesta.'); }}>Simular que se verificó el fallo</button></aside>}
          </article></div>
      </section>
      <p className="demo-notice" role="status">{notice}</p>
      <section className="demo-contact" aria-labelledby="contact-title"><div><p className="demo-eyebrow">02 / Formulario público</p><h2 id="contact-title">Crea una consulta de prueba.</h2><p>Envíala dos veces con los mismos datos para comprobar que solo aparece una consulta. Usa información ficticia.</p><p>La aplicación real conserva un identificador durante los reintentos en la misma pestaña y aplica una restricción única en la base de datos.</p></div><form onSubmit={event => void submitContact(event)}><label htmlFor="demo-name">Nombre ficticio</label><input id="demo-name" name="name" required maxLength={200} defaultValue="Oficina del Parque" /><label htmlFor="demo-email">Correo de prueba</label><input id="demo-email" name="email" type="email" required maxLength={320} defaultValue="oficina@example.invalid" /><label htmlFor="demo-message">Consulta</label><textarea id="demo-message" name="message" required maxLength={10000} defaultValue="Queremos renovar nuestra red y mejorar la cobertura Wi-Fi." rows={3} /><button className="demo-primary" type="submit">Guardar contacto de prueba</button></form></section>
      <footer className="demo-footer"><p>Visual Net · Proyecto de Aaron Alvarado</p><p>React · TypeScript · Supabase · Express</p><a href="https://github.com/aaron09aa/visualnet-front/blob/main/docs/caso-de-estudio.md">Decisiones técnicas y verificación ↗</a></footer>
    </main>
  </div>;
}
