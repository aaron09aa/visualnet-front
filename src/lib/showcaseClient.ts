// Local adapter for the real product UI. It has no transport or production credentials.
type Row = Record<string, unknown>;
type Result = { data: Row[] | Row | null; error: { code: string; message: string } | null; count: number };
export function createShowcaseClient() {
  const now = new Date().toISOString();
  const origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
  const projects: Row[] = [
    { id: 'demo-office', title: 'Red de oficina Horizonte', client: 'Empresa ficticia · Horizonte', category: 'Comercial', year: '2026', description: 'Ejemplo de cableado estructurado para dos plantas, rack central y puntos certificados.', image_url: origin + '/projects/oficinas.jpg', points: 48, floors: 2, racks: 1, cable_type: 'Cat6A', features: ['Organización del rack', 'Certificación de puntos'], created_at: now },
    { id: 'demo-school', title: 'Conectividad del centro Aurora', client: 'Centro ficticio · Aurora', category: 'Educación', year: '2026', description: 'Ejemplo de red para aulas, cobertura Wi-Fi y distribución por áreas.', image_url: origin + '/tour/area-5.webp', points: 72, floors: 3, racks: 2, cable_type: 'Cat6A y fibra', features: ['Segmentación de red', 'Cobertura de aulas'], created_at: now },
    { id: 'demo-hotel', title: 'Infraestructura de hotel Mirador', client: 'Hotel ficticio · Mirador', category: 'Hotelería', year: '2025', description: 'Ejemplo de backbone y conexiones para habitaciones y zonas comunes.', image_url: origin + '/projects/residencial.jpg', points: 96, floors: 4, racks: 3, cable_type: 'Fibra óptica', features: ['Backbone vertical', 'Gabinetes por planta'], created_at: now },
  ];
  const messages: Row[] = [
    { id: 'demo-message-1', name: 'Equipo Horizonte', email: 'equipo@example.invalid', company: 'Empresa ficticia', project_type: 'Comercial', message: 'Nos gustaría cotizar la red de nuestra nueva oficina.', created_at: now, replied: false, reply_state: 'idle', attachment_path: 'contact/sample/sample.pdf', attachment_name: 'Plano de ejemplo.pdf' },
    { id: 'demo-message-2', name: 'Centro Aurora', email: 'centro@example.invalid', project_type: 'Educación', message: 'Necesitamos mejorar la cobertura Wi-Fi de las aulas.', created_at: now, replied: true, reply_state: 'sent', replied_at: now, replied_by: 'demo@example.invalid' },
  ];
  const tables: Record<string, Row[]> = { projects, contact_messages: messages };
  const user = { id: 'showcase-admin', email: 'demo@example.invalid', app_metadata: { role: 'admin' } };
  function from(table: string) {
    const predicates: ((row: Row) => boolean)[] = [];
    let operation: 'select' | 'insert' | 'update' | 'delete' = 'select';
    let payload: Row[] = []; let single = false; let head = false; let sort = '';
    function execute(): Result {
      const rows = tables[table];
      if (!rows) return { data: null, count: 0, error: { code: 'UNSUPPORTED', message: 'Operación no disponible en el ejemplo' } };
      const matching = rows.filter(row => predicates.every(test => test(row)));
      if (operation === 'insert') {
        if (payload.some(row => row.request_id && rows.some(existing => existing.request_id === row.request_id))) return { data: null, error: { code: '23505', message: 'Contacto ya guardado' }, count: 0 };
        rows.push(...payload.map(row => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), replied: false, reply_state: 'idle', ...row })));
      } else if (operation === 'update') matching.forEach(row => Object.assign(row, payload[0]));
      else if (operation === 'delete') tables[table] = rows.filter(row => !matching.includes(row));
      const result = sort ? [...matching].sort((a,b) => String(b[sort]).localeCompare(String(a[sort]))) : matching;
      return { data: head ? null : single ? structuredClone(result[0] || null) : structuredClone(result), error: null, count: matching.length };
    }
    const query = {
      select(_columns = '*', options?: { head?: boolean; count?: string }) { head = options?.head || false; return query; },
      insert(data: Row | Row[]) { operation = 'insert'; payload = Array.isArray(data) ? data : [data]; return query; },
      update(data: Row) { operation = 'update'; payload = [data]; return query; },
      delete() { operation = 'delete'; return query; },
      eq(column: string, value: unknown) { predicates.push(row => row[column] === value); return query; },
      gte(column: string, value: string) { predicates.push(row => String(row[column]) >= value); return query; },
      order(column: string) { sort = column; return query; },
      abortSignal(_signal: AbortSignal) { return query; },
      single() { single = true; return query; },
      then<T = Result, U = never>(resolve?: ((result: Result) => T | PromiseLike<T>) | null, reject?: ((error: unknown) => U | PromiseLike<U>) | null) { return Promise.resolve().then(execute).then(resolve, reject); },
    };
    return query;
  }
  return {
    from,
    auth: {
      getSession: async () => ({ data: { session: { user } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
      signInWithPassword: async () => ({ error: { message: 'El ejemplo no requiere credenciales' } }),
    },
    rpc: async (name: string, args: Record<string, unknown>) => {
      const row = tables.contact_messages.find(row => row.id === args.p_message_id);
      if (!row) return { data: false, error: null };
      if (name === 'begin_reply') {
        if (row.reply_state !== 'idle' || row.replied) return { data: false, error: null };
        Object.assign(row, { reply_state: 'sending', reply_attempt: args.p_attempt, reply_text: args.p_text, reply_attachment_path: args.p_path });
      } else if (name === 'finish_reply' || name === 'resolve_reply') {
        if (row.reply_attempt !== args.p_attempt || !['sending','uncertain'].includes(String(row.reply_state))) return { data: false, error: null };
        const sent = name === 'finish_reply' ? args.p_sent : args.p_delivered;
        Object.assign(row, { reply_state: sent ? 'sent' : name === 'finish_reply' ? 'uncertain' : 'idle', replied: Boolean(sent), replied_at: sent ? new Date().toISOString() : null, replied_by: sent ? user.email : null });
      } else return { data: null, error: { message: 'Operación no disponible en el ejemplo' } };
      return { data: true, error: null };
    },
    storage: { from: () => ({
      upload: async () => ({ data: {}, error: null }),
      createSignedUrl: async () => ({ data: { signedUrl: '/sample-quote.txt' }, error: null }),
    }) },
  };
}
