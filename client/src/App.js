import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { checkAuth } from './store/slices/authSlice';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import Shops from './pages/Shops';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Finances from './pages/Finances';
import Employees from './pages/Employees';
import Expenses from './pages/Expenses';
import Integrations from './pages/Integrations';
import Companies from './pages/Companies';

function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated && !loading) {
      dispatch(checkAuth());
    }
  }, [dispatch, isAuthenticated, loading]);

  // Only show loading if we're actually checking auth and not authenticated
  if (loading && !isAuthenticated) {
    return <div>Loading...</div>;
  }
  return isAuthenticated ? children : <Navigate to="/login" state={{ from: location }} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="companies" element={<Companies />} />
        <Route path="shops" element={<Shops />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="sales" element={<Sales />} />
        <Route path="finances" element={<Finances />} />
        <Route path="employees" element={<Employees />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="integrations" element={<Integrations />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppRoutes />
    </Provider>
  );
}

export default App;
