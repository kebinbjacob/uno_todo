import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

export const AdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initialized, initialize } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    if (!initialized) {
      void initialize();
    }
  }, [initialized, initialize]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-boutique-surface">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 rounded-full border-2 border-rose-accent border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-medium text-boutique-muted">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};
