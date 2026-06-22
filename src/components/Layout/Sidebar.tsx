import React from 'react';
import { 
  LayoutDashboard, 
  FolderLock, 
  UploadCloud, 
  Sparkles,
  Users,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  currentPage: string;
  setPage: (page: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, setPage }) => {
  const { logout, user, emergencyMode } = useApp();

  const menuItems: { id: string; name: string; icon: any; highlight?: boolean; adminOnly?: boolean }[] = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'vault', name: 'Digital Vault', icon: FolderLock },
    { id: 'upload', name: 'Document Center', icon: UploadCloud },
    { id: 'contacts', name: 'Emergency Contacts', icon: Users },
    { id: 'admin', name: 'Admin Dashboard', icon: ShieldAlert, adminOnly: true },
  ];

  return (
    <aside className={`w-64 h-screen fixed left-0 top-0 hidden md:flex flex-col border-r transition-colors duration-300 z-30
      ${emergencyMode 
        ? 'bg-slate-950/90 border-rose-950/40 text-slate-100' 
        : 'bg-slate-950/50 backdrop-blur-md border-slate-900/80 text-slate-400'
      }`}
    >
      {/* Brand Header */}
      <div className={`p-6 border-b flex items-center gap-3 transition-colors duration-300
        ${emergencyMode ? 'border-rose-950/40' : 'border-slate-900/80'}`}
      >
        <div className={`p-2 rounded-lg ${emergencyMode ? 'bg-rose-500/20 text-rose-400' : 'bg-brand-500/20 text-brand-400'}`}>
          <FolderLock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white leading-none tracking-wide flex items-center gap-1.5">
            LifeVault <span className="text-xs bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> AI</span>
          </h1>
          <p className="text-[10px] text-slate-500 mt-1 uppercase font-semibold tracking-wider">Legacy Protection</p>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto no-scrollbar">
{menuItems.filter(item => (user?.role === 'admin' ? item.adminOnly : !item.adminOnly)).map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          
          let btnClass = "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ";
          
          if (item.highlight) {
            btnClass += isActive
              ? "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 animate-pulse-slow"
              : "text-rose-400 hover:bg-rose-950/30 hover:text-rose-300 border border-rose-500/20 bg-rose-500/5 animate-pulse-slow";
          } else {
            btnClass += isActive
              ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20"
              : `hover:bg-slate-900/80 hover:text-white ${emergencyMode ? 'hover:bg-rose-950/25 hover:text-slate-100' : ''}`;
          }

          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={btnClass}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110
                ${isActive ? 'text-white' : item.highlight ? 'text-rose-400' : 'text-slate-400 group-hover:text-white'}`} 
              />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
