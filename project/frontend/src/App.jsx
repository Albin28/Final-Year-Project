import React, { useContext, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './pages/shared/Login';
import Register from './pages/shared/Register';
import Dashboard from './pages/shared/Dashboard';
import Inventory from './pages/manager/Inventory';
import PurchaseOrders from './pages/manager/PurchaseOrders';
import POS from './pages/cashier/POS';
import Invoice from './pages/cashier/Invoice';
import Accounts from './pages/admin/Accounts';
import FinancialAnalytics from './pages/admin/FinancialAnalytics';
import QRSettings from './pages/admin/QRSettings';
import AuditLogs from './pages/admin/AuditLogs';
import Sidebar from './components/Sidebar';
import TopHeaderNav from './components/TopHeaderNav';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { token, user } = useContext(AuthContext);
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="app-container">
      <TopHeaderNav onMenuClick={() => setDrawerOpen((prev) => !prev)} />
      <div className="app-body">
        <Sidebar isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <div className="main-content">
          {children}
        </div>
      </div>
    </div>
  );
};

const PublicRoute = ({ children }) => {
  const { token } = useContext(AuthContext);
  if (token) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Shared */}
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

      {/* Manager Mode */}
      <Route path="/inventory" element={<ProtectedRoute allowedRoles={['manager']}><Inventory /></ProtectedRoute>} />
      <Route path="/po" element={<ProtectedRoute allowedRoles={['manager']}><PurchaseOrders /></ProtectedRoute>} />

      {/* Cashier Mode */}
      <Route path="/pos" element={<ProtectedRoute allowedRoles={['cashier']}><POS /></ProtectedRoute>} />
      <Route path="/invoice/:billId" element={<ProtectedRoute allowedRoles={['cashier']}><Invoice /></ProtectedRoute>} />

      {/* Admin Mode */}
      <Route path="/analytics" element={<ProtectedRoute allowedRoles={['admin']}><FinancialAnalytics /></ProtectedRoute>} />
      <Route path="/accounts" element={<ProtectedRoute allowedRoles={['admin']}><Accounts /></ProtectedRoute>} />
      <Route path="/qr-settings" element={<ProtectedRoute allowedRoles={['admin']}><QRSettings /></ProtectedRoute>} />
      <Route path="/audit" element={<ProtectedRoute allowedRoles={['admin']}><AuditLogs /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
