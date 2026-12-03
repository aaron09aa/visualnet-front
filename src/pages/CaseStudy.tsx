import { Link } from 'react-router-dom';

export default function CaseStudy() {
  return <div className="bg-slate-50 dark:bg-gray-900 dark:text-white">
    <section className="container mx-auto px-6 py-20 max-w-5xl">
      <p className="uppercase tracking-widest text-sm text-primary dark:text-cyan-300 font-semibold">Caso de estudio · Aaron Alvarado</p>
      <h1 className="text-4xl md:text-6xl font-bold mt-5 mb-6">Visual Net:<br />un producto web completo.</h1>
      <p className="text-xl text-slate-600 dark:text-gray-300 max-w-3xl">Sitio de servicios de redes, portafolio, tour interactivo y administración de proyectos y consultas. Una experiencia pública conectada con herramientas de gestión.</p>
      <div className="flex flex-wrap gap-4 mt-8"><Link to="/" className="bg-primary text-white px-6 py-3 rounded-lg font-semibold">Recorrer el sitio</Link><a href="/explorar/admin" className="border border-primary text-primary dark:text-cyan-300 px-6 py-3 rounded-lg font-semibold">Explorar el panel real con datos ficticios</a><a href="https://github.com/aaron09aa/visualnet-front" className="underline px-3 py-3">Ver código ↗</a></div>
      <p className="text-sm text-slate-600 dark:text-gray-400 mt-5">Proyecto personal. Las mejoras de seguridad, pruebas y presentación se realizaron con asistencia de Codex.</p>
    </section>
    <section className="container mx-auto px-6 pb-16 max-w-5xl grid md:grid-cols-3 gap-6" aria-label="Alcance del producto">
      {[
        ['Sitio público', 'Servicios, galería filtrable, tour por áreas y formulario con adjuntos. Diseño adaptable a móvil y navegación con teclado.'],
        ['Administración', 'Estadísticas, creación y edición de proyectos, bandeja de consultas y respuestas con archivos. El ejemplo reutiliza estas mismas pantallas.'],
        ['Confiabilidad', 'Autorización en base de datos, archivos privados, enlaces con vencimiento y coordinación de reintentos para reducir duplicados.'],
      ].map(([title,text]) => <article key={title} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-200 dark:border-gray-700 p-7"><h2 className="text-xl font-bold mb-3">{title}</h2><p className="text-slate-600 dark:text-gray-300">{text}</p></article>)}
    </section>
    <section className="container mx-auto px-6 pb-20 max-w-5xl space-y-10">
      <div><h2 className="text-3xl font-bold mb-4">Decisiones que importan</h2><ul className="space-y-4 text-slate-700 dark:text-gray-300"><li><strong>Privacidad en el servidor.</strong> Supabase Auth, privilegios y políticas RLS protegen mensajes y cotizaciones; ocultar el panel no sustituye autorización.</li><li><strong>Acceso temporal a documentos.</strong> El panel genera enlaces de 5 minutos y las respuestas usan enlaces de 7 días. Los archivos dejan de tener URLs públicas permanentes.</li><li><strong>Reintentos con estado.</strong> Los contactos conservan un identificador. Las respuestas reservan el intento antes de enviar; un resultado incierto bloquea el reenvío hasta revisión.</li></ul></div>
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 p-8"><h2 className="text-2xl font-bold mb-4">Cómo está construido</h2><p className="text-slate-700 dark:text-gray-300">React y TypeScript para la interfaz; Tailwind y Framer Motion para presentación e interacción. Supabase gestiona usuarios, Postgres y Storage. EmailJS gestiona correo. Una API Express independiente conecta el chatbot con OpenAI desde servidor.</p><p className="mt-4 text-slate-700 dark:text-gray-300">El recorrido de ejemplo sustituye los servicios por un adaptador en memoria: no requiere contraseñas, no contacta a clientes ni expone registros reales. Los proyectos de muestra son ficticios y no representan trabajos comerciales realizados.</p></div>
      <div><h2 className="text-3xl font-bold mb-4">Verificación y límites</h2><p className="text-slate-700 dark:text-gray-300">Pruebas de lógica para autorización y entrega, pruebas SQL de permisos y coordinación con rollback, y pruebas de navegador para los flujos y recursos del build final. CI compila, comprueba tipos y ejecuta esas pruebas. No se afirma entrega a buzones reales ni una garantía de correo exactamente una vez; los casos inciertos requieren revisión humana.</p><div className="flex flex-wrap gap-5 mt-5"><a className="text-primary dark:text-cyan-300 underline" href="https://github.com/aaron09aa/visualnet-front/blob/main/docs/caso-de-estudio.md">Leer el caso técnico completo ↗</a><a className="text-primary dark:text-cyan-300 underline" href="/demo">Laboratorio de fallos y reintentos</a></div></div>
    </section>
  </div>;
}
