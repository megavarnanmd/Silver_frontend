import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authAPI } from '../utils/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Restore session from localStorage on mount
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            authAPI.me()
                .then(data => setUser({ ...data.user, token }))
                .catch(() => localStorage.removeItem('token'))
                .finally(() => setIsLoading(false));
        } else {
            setIsLoading(false);
        }
    }, []);

    const login = useCallback(async (email, password) => {
        setIsLoading(true);
        try {
            const data = await authAPI.login(email, password);
            localStorage.setItem('token', data.token);
            setUser({ ...data.user, token: data.token });
            return data.user;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const register = useCallback(async ({ name, email, password, phone }) => {
        setIsLoading(true);
        try {
            const data = await authAPI.register({ name, email, password, phone });
            localStorage.setItem('token', data.token);
            setUser({ ...data.user, token: data.token });
            return data.user;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('token');
        setUser(null);
    }, []);

    const isAdmin = user?.role === 'admin';
    const isStaff = user?.role === 'staff';
    const isCustomer = user?.role === 'customer';
    const isAuthenticated = !!user;

    return (
        <AuthContext.Provider value={{ user, isAuthenticated, isAdmin, isStaff, isCustomer, isLoading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
