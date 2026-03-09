import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, role = null, allowedRoles = null }) => {
    const { isAuthenticated, user, isLoading } = useAuth();

    // Wait for auth state to load before redirecting
    if (isLoading) return null;

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Block customers from admin routes entirely
    if (user?.role === 'customer') {
        return <Navigate to="/" replace />;
    }

    // Check for specific role (e.g., role="admin" for reports page)
    if (role && user?.role !== role) {
        return <Navigate to="/admin" replace />;
    }

    // Check against a list of allowed roles
    if (allowedRoles && !allowedRoles.includes(user?.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;
