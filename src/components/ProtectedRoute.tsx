import { hasAdminRole } from '../lib/access';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
    children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
    const { user, loading, signOut } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!hasAdminRole(user)) {
        return (
            <main className="p-8 text-center">
                <h1>Acceso restringido</h1>
                <p>Tu cuenta no tiene permisos de administración.</p>
                <button onClick={() => void signOut()}>Cerrar sesión</button>
            </main>
        );
    }
    return <>{children}</>;
};

export default ProtectedRoute;
