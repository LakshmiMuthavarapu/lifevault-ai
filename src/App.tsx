import React, { useState, useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import { useApp } from './context/useApp';
import { Sidebar } from './components/Layout/Sidebar';
import { Navbar } from './components/Layout/Navbar';

// Page components
import { Landing } from './pages/Landing';
import { Auth } from './pages/Auth';
import { Dashboard } from './pages/Dashboard';
import { Vault } from './pages/Vault';
import { UploadCenter } from './pages/UploadCenter';
import { DocumentAnalysis } from './pages/DocumentAnalysis';
import { SecurityScore } from './pages/SecurityScore';
import { Simulator } from './pages/Simulator';
import { EmergencyMode } from './pages/EmergencyMode';
import { ChatAssistant } from './pages/ChatAssistant';
import { EmergencyContacts } from './pages/EmergencyContacts';
import { AdminDashboard } from './pages/AdminDashboard';


const AppContent: React.FC = () => {
  const { user, emergencyMode } = useApp();
  const [page, setPage] = useState<string>('landing');

  // Reset to landing page when user logs out
  useEffect(() => {
    if (!user) {
      setPage('landing');
      window.location.hash = 'landing';
    }
  }, [user]);

  // Simple hash router sync to allow direct navigation/back buttons
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      // If no hash, default to landing
      const target = hash || 'landing';
      // If user not logged in, force auth for pages other than landing/auth
      if (!user && target !== 'landing' && target !== 'auth') {
        setPage('auth');
        window.location.hash = 'auth';
      } else {
        setPage(target);
        window.location.hash = target;
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    // Initial check on mount
    handleHashChange();
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user]);

  // Handler to navigate page and update hash
  const navigateTo = (nextPage: string) => {
    setPage(nextPage);
    window.location.hash = nextPage;
  };

  // Render proper page container.
  // Admin users can open the admin route, but normal app routes should still work.
  const renderPageContent = () => {
    switch (page) {
      case 'landing':
        return <Landing setPage={navigateTo} />;
      case 'auth':
        return <Auth setPage={navigateTo} />;
      case 'dashboard':
        return <Dashboard setPage={navigateTo} />;
      case 'vault':
        return <Vault />;
      case 'upload':
        return <UploadCenter setPage={navigateTo} />;
      case 'analysis':
        return <DocumentAnalysis setPage={navigateTo} />;
      case 'security':
        return <SecurityScore setPage={navigateTo} />;
      case 'simulator':
        return <Simulator />;
      case 'emergency':
        return <EmergencyMode setPage={navigateTo} />;
      case 'chat':
        return <ChatAssistant />;
      case 'contacts':
        return <EmergencyContacts />;
      case 'admin':
        return user?.role === 'admin' ? <AdminDashboard setPage={navigateTo} /> : <Landing setPage={navigateTo} />;

      default:
        return <Landing setPage={navigateTo} />;
    }
  };

  // Full-screen pages without Navbar/Sidebar
  const isFullScreenPage = page === 'landing' || page === 'auth';

  if (isFullScreenPage) {
    return <>{renderPageContent()}</>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex transition-colors duration-300">
      {/* Sidebar Navigation */}
      <Sidebar currentPage={page} setPage={navigateTo} />

      {/* Main Layout Container */}
      <div className="flex-1 flex flex-col md:pl-64 min-w-0">
        {/* Top Control Bar */}
        <Navbar currentPage={page} setPage={navigateTo} />

        {/* Dashboard Workspace */}
        <main className={`flex-1 p-6 pt-24 pb-12 transition-all duration-300 max-w-7xl w-full mx-auto
          ${emergencyMode ? 'bg-rose-950/5' : ''}`}
        >
          <div className="animate-fade-in">
            {renderPageContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
