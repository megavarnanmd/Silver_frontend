import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SilverRateProvider } from './context/SilverRateContext';
import { CartProvider } from './context/CartContext';
import StorefrontLayout from './components/layout/StorefrontLayout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Store pages
import Home from './pages/store/Home';
import Catalog from './pages/store/Catalog';
import ProductDetail from './pages/store/ProductDetail';
import Checkout from './pages/store/Checkout';
import Account from './pages/store/Account';
import MyOrders from './pages/store/MyOrders';
import SizeGuideSystem from './pages/store/SizeGuideSystem';

// Auth
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';

// Admin pages
import Dashboard from './pages/admin/Dashboard';
import Products from './pages/admin/Products';
import Orders from './pages/admin/Orders';
import Customers from './pages/admin/Customers';
import Reports from './pages/admin/Reports';
import SizeGuideManager from './pages/admin/SizeGuideManager';

import './App.css';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SilverRateProvider>
          <CartProvider>
            <div className="app">
              <Routes>
                {/* Storefront routes */}
                <Route element={<StorefrontLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/catalog" element={<Catalog />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/account/orders" element={<MyOrders />} />
                  <Route path="/size-guide" element={<SizeGuideSystem />} />
                </Route>

                {/* Auth */}
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />

                {/* Admin routes — protected */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="products" element={<Products />} />
                  <Route path="orders" element={<Orders />} />
                  <Route path="customers" element={<Customers />} />
                  <Route
                    path="reports"
                    element={
                      <ProtectedRoute role="admin">
                        <Reports />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="size-guides" element={<SizeGuideManager />} />
                </Route>
              </Routes>
            </div>
          </CartProvider>
        </SilverRateProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
