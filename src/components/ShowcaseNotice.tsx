import { Link } from 'react-router-dom';
import '../showcase.css';

export default function ShowcaseNotice() {
  return <aside className="showcase-notice" aria-label="Entorno de ejemplo">
    <div><strong>Visual Net · Producto completo de ejemplo</strong><p>Interfaz real, datos ficticios. Cambios solo en esta pestaña; recargar restablece el ejemplo. Archivos, enlaces, chat y correos son simulados.</p></div>
    <nav aria-label="Recorrido del producto"><Link to="/">Sitio</Link><Link to="/admin">Panel</Link><Link to="/admin/mensajes">Consultas</Link><a href="/">Salir del ejemplo</a></nav>
  </aside>;
}
