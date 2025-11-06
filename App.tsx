import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import SettingsPage from './components/SettingsPage';
import Header from './components/Header';
import ResetPasswordForm from './components/ResetPasswordForm';

const AuthenticatedApp: React.FC = () => {
  const [currentView, setCurrentView] = useState<'dashboard' | 'settings'>('dashboard');

  useEffect(() => {
    console.log('currentView is now:', currentView);
  }, [currentView]);

  return (
    <div className="container mx-auto px-4 py-8">
      <Header onNavigate={setCurrentView} />
      {currentView === 'dashboard' && <Dashboard />}
      {currentView === 'settings' && <SettingsPage onNavigateBack={() => setCurrentView('dashboard')} />}
    </div>
  );
};


function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen aurora-background flex items-center justify-center">
        <div className="text-white text-xl animate-pulse">Loading TimeVault...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="h-screen overflow-y-auto">
        <div className="relative z-10">
          <Routes>
            <Route path="/reset-password" element={<ResetPasswordForm />} />
            <Route path="/" element={isAuthenticated ? <AuthenticatedApp /> : <AuthPage />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
