export function attachmentPath(value: string, projectUrl: string): string {
  let path = value;
  if (/^https?:\/\//i.test(value)) {
    const url = new URL(value);
    const prefix = '/storage/v1/object/public/cotizaciones/';
    if (url.origin !== new URL(projectUrl).origin || !url.pathname.startsWith(prefix)) {
      throw new Error('El archivo no pertenece a este proyecto');
    }
    path = decodeURIComponent(url.pathname.slice(prefix.length));
  }
  if (!path || path.startsWith('/') || path.includes('\\') || path.split('/').some(p => p === '..' || p === '.') || /[?#]/.test(path) || [...path].some(c => c.charCodeAt(0) < 32)) {
    throw new Error('Ruta de archivo inválida');
  }
  return path;
}
