import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const useRoleGuard = (requiredRole = null) => {
    const { isAuthenticated, user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login', { replace: true });
            return;
        }
        if (requiredRole && user?.role !== requiredRole) {
            navigate('/admin', { replace: true });
        }
    }, [isAuthenticated, user, requiredRole, navigate]);

    return { isAuthenticated, user };
};
