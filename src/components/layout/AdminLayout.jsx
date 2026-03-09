import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import RateTicker from '../silver-rate/RateTicker';
import './AdminLayout.css';

const AdminLayout = () => {
    return (
        <div className="admin-layout">
            <RateTicker />
            <div className="admin-body">
                <Sidebar />
                <main className="admin-main">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
