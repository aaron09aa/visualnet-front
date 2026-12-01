export type ReplyResult = 'sent' | 'blocked' | 'uncertain';

// A provider timeout can mean delivery succeeded. Never retry that send automatically.
export async function deliverReply(actions: {
  claim: () => Promise<boolean>;
  send: () => Promise<unknown>;
  finish: (sent: boolean) => Promise<boolean>;
}): Promise<ReplyResult> {
  if (!await actions.claim()) return 'blocked';
  try {
    await actions.send();
  } catch {
    try { await actions.finish(false); } catch { /* durable claim remains locked */ }
    return 'uncertain';
  }
  try { return await actions.finish(true) ? 'sent' : 'uncertain'; }
  catch { return 'uncertain'; }
}

export async function submitContactOnce(actions: {
  insert: () => Promise<{ code?: string; message?: string } | null>;
  notify: () => Promise<unknown>;
}): Promise<'notified' | 'saved' | 'duplicate'> {
  const error = await actions.insert();
  if (error?.code === '23505') return 'duplicate';
  if (error) throw new Error(error.message || 'No se pudo guardar el mensaje');
  try { await actions.notify(); return 'notified'; }
  catch { return 'saved'; }
}
