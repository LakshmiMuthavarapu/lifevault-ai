import React, { useState } from 'react';
import { 
  Menu, 
  X, 
  Sun, 
  Moon, 
  ShieldAlert, 
  Bell, 
  Sparkles,
  ChevronRight,
  FolderLock,
  LogOut,
  RefreshCw,
  LayoutDashboard
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NavbarProps {
  currentPage: string;
  setPage: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, setPage }) => {
  const { 
    theme, 
    toggleTheme, 
    user, 
    logout, 
    emergencyMode, 
    setEmergencyMode, 
    alerts,
    resetAllData
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const formatPageTitle = (page: string) => {
    switch (page) {
      case 'dashboard': return 'Command Center';
      case 'vault': return 'Digital Assets Vault';
      case 'upload': return 'Document Center';
      case 'analysis': return 'AI Document Analyzer';
      case 'security': return 'Family Security Score';
      case 'simulator': return 'Future Projections Simulator';
      case 'chat': return 'LifeVault AI Assistant';
      case 'emergency': return '🚨 EMERGENCY ACTION HUB';
      case 'contacts': return 'Emergency Contacts';
      case 'admin': return 'Admin Dashboard';
      default: return page.charAt(0).toUpperCase() + page.slice(1);
    }
  };

  const criticalAlerts = alerts.filter(a => a.type === 'critical');
  const warningAlerts = alerts.filter(a => a.type === 'warning');

  const navLinks: { id: string; name: string; highlight?: boolean; adminOnly?: boolean }[] = [
    { id: 'dashboard', name: 'Dashboard' },
    { id: 'vault', name: 'Digital Vault' },
    { id: 'upload', name: 'Upload Center' },
    { id: 'contacts', name: 'Emergency Contacts' },
    { id: 'admin', name: 'Admin Dashboard', adminOnly: true }
  ];

  return (
    <>
      <header className={`h-16 w-full fixed top-0 right-0 z-40 border-b transition-all duration-300 md:pl-64
        ${emergencyMode 
          ? 'bg-rose-950/20 backdrop-blur-md border-rose-900/40 text-slate-100 shadow-lg shadow-rose-900/5' 
          : 'bg-slate-950/40 backdrop-blur-md border-slate-900/60'
        }`}
      >
        <div className="h-full px-6 flex items-center justify-between">
          {/* Left: Breadcrumbs & Path Context */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 md:hidden transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <span>LifeVault AI</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className={`font-semibold ${emergencyMode ? 'text-rose-400' : 'text-slate-300'}`}>
                {formatPageTitle(currentPage)}
              </span>
            </div>
            {/* Mobile Brand */}
            <div className="flex sm:hidden items-center gap-2">
              <FolderLock className="w-5 h-5 text-brand-500" />
              <span className="font-bold text-white text-sm">LifeVault</span>
            </div>
          </div>

          {/* Right: Controls (Notifications, Emergency Shield, User) */}
          <div className="flex items-center gap-3">

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 rounded-xl border relative transition-all duration-200
                  ${emergencyMode
                    ? 'border-rose-900/40 hover:bg-rose-950/20 text-slate-300'
                    : 'border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-white'
                  }`}
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className={`absolute top-1 right-1 w-2 h-2 rounded-full ring-2 ring-slate-950
                    ${criticalAlerts.length > 0 ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'}`} 
                  />
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 glass-card p-4 border border-slate-800/80 shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                    <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-brand-400" /> Alerts & Risks ({alerts.length})
                    </h4>
                    <button 
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-500 hover:text-slate-300 text-xs font-medium"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1 no-scrollbar">
                    {alerts.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No security alerts detected.</p>
                    ) : (
                      alerts.map(alert => (
                        <div 
                          key={alert.id} 
                          onClick={() => { setPage(alert.actionUrl === '/settings' ? 'settings' : alert.actionUrl.includes('vault') ? 'vault' : 'dashboard'); setShowNotifications(false); }}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all duration-150
                            ${alert.type === 'critical' 
                              ? 'bg-rose-500/10 border-rose-500/20 text-rose-300 hover:bg-rose-500/25' 
                              : alert.type === 'warning' 
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/25' 
                                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                            }`}
                        >
                          <p className="font-semibold leading-tight mb-1">{alert.message}</p>
                          <span className="text-[10px] underline uppercase tracking-wider font-bold opacity-80">
                            {alert.actionLabel} &rarr;
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Glowing Emergency Mode Toggle Button Hidden */}

            {/* Profile Avatar */}
            {user && (
              <div className="relative ml-1 flex items-center">
                <button
                  id="navbar-avatar-btn"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  title="View Profile"
                  className={`w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold
                             flex items-center justify-center text-xs shadow-md transition-all duration-200
                             hover:scale-105 hover:shadow-brand-500/30
                             ${showProfileMenu ? 'ring-2 ring-brand-400/50' : ''}`}
                >
                  {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </button>

                {showProfileMenu && (
                  <div className="absolute top-12 right-0 w-64 bg-[#111111] border border-[#222222] rounded-xl shadow-2xl p-4 z-50 animate-fade-in text-slate-100">
                    <div className="mb-4">
                      <p className="text-sm font-bold text-white">{user.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{user.email}</p>
                      <span className="inline-block mt-2 text-[10px] bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded font-semibold uppercase tracking-wider">
                        {user.isPremium ? 'Premium Vault' : 'Standard Vault'}
                      </span>
                    </div>
                    
                    <div className="h-px w-full bg-[#222222] my-3"></div>
                    
                    <div className="flex items-center justify-between py-2">
                      <span className="text-sm font-medium text-slate-300">Theme</span>
                      <button 
                        onClick={toggleTheme}
                        className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 hover:text-white transition-colors text-slate-400"
                        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                      >
                        {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="h-px w-full bg-[#222222] my-3"></div>

                    <button
                      onClick={() => {
                        logout();
                        setShowProfileMenu(false);
                        setPage('auth');
                        window.location.hash = 'auth';
                      }}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-colors flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>

                    <div className="h-px w-full bg-[#222222] my-3"></div>

                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to wipe all vault data? This cannot be undone.')) {
                          resetAllData();
                          setShowProfileMenu(false);
                          window.location.reload();
                        }
                      }}
                      className="w-full py-2 rounded-lg text-xs font-semibold text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-colors flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reset All Vault Data
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md md:hidden flex flex-col animate-fade-in">
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-900 bg-slate-950">
            <span className="font-bold text-white flex items-center gap-2">
              <FolderLock className="w-5 h-5 text-brand-500" /> LifeVault <span className="text-[10px] bg-brand-500/20 text-brand-400 px-1 py-0.5 rounded font-medium flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> AI</span>
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <nav className="flex-1 px-6 py-8 space-y-3 overflow-y-auto">
            {navLinks.filter(link => (user?.role === 'admin' ? (link as any).adminOnly : !(link as any).adminOnly)).map((link) => (
              <button
                key={link.id}
                onClick={() => {
                  setPage(link.id);
                  setMobileMenuOpen(false);
                  if (link.id === 'emergency') {
                    setEmergencyMode(true);
                  } else if (emergencyMode && link.id !== 'emergency') {
                    setEmergencyMode(false);
                  }
                }}
                className={`w-full flex items-center justify-between px-5 py-3.5 rounded-xl text-left font-medium transition-all duration-200
                  ${currentPage === link.id
                    ? link.highlight 
                      ? 'bg-rose-600 text-white' 
                      : 'bg-brand-600 text-white'
                    : link.highlight
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      : 'text-slate-300 hover:bg-slate-900/60'
                  }`}
              >
                <span>{link.name}</span>
                {link.highlight && <ShieldAlert className="w-4 h-4 text-rose-400 animate-pulse-slow" />}
              </button>
            ))}
          </nav>
        </div>
      )}
    </>
  );
};
