import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { LogIn } from 'lucide-react';
import './Login.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login, isLoading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const user = await login(email, password);
            // Redirect based on role
            if (user.role === 'customer') {
                navigate('/', { replace: true });
            } else {
                navigate('/admin', { replace: true });
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-header">
                    <h2>SILVER</h2>
                    <p>Sign In to Your Account</p>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                    {error && <div className="login-error">{error}</div>}

                    <Input
                        label="Email Address"
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                    />

                    <Input
                        label="Password"
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                    />

                    <Button type="submit" variant="primary" fullWidth disabled={isLoading} icon={LogIn}>
                        {isLoading ? 'SIGNING IN...' : 'SIGN IN'}
                    </Button>
                </form>

                <div className="login-hint" style={{ textAlign: 'center' }}>
                    <p>Don't have an account? <Link to="/signup" style={{ color: 'var(--accent-contrast)', fontWeight: 600 }}>Create Account</Link></p>
                    <p style={{ marginTop: '12px', fontSize: '0.7rem', color: 'var(--silver-400)' }}>
                        Admin: admin@silverstore.com / admin123<br />
                        Staff: staff@silverstore.com / staff123
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
