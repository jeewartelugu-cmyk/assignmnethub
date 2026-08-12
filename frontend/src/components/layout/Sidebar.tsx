import React from 'react';
import { User, UserRole, SystemSettings } from '../../../../shared/types';

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  onLogout: () => void;
  onLoginClick: () => void;
  onHomeClick: () => void;
  sidebarWidth: number;
  isOpen?: boolean;
  isMobile?: boolean;
  settings?: SystemSettings;
}

const Sidebar: React.FC<SidebarProps> = ({ user, activeTab, setActiveTab, onLogout, onLoginClick, onHomeClick, sidebarWidth, isOpen = true, isMobile = false, settings }) => {
  const isGuest = user.id === 'guest';
  const isUser = !user.role || user.role === UserRole.CUSTOMER;
  const isAdmin = user.role === UserRole.DBA;
  const isMain = user.role === UserRole.DBA && (user.adminId === 'HEAD01' || !user.collegeId);
  const isCollegeAdmin = user.role === UserRole.DBA && !!user.collegeId;
  const isWriter = user.role === UserRole.WRITER;

  const menuItems = isUser ? [
    { id: 'DASHBOARD_USER', label: 'Dashboard', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' },
    { id: 'ORDER', label: 'Place Order', icon: 'M12 4v16m8-8H4' },
    { id: 'HISTORY', label: 'My Orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { id: 'TRACKING', label: 'Order Tracking', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z' },
    { id: 'PROFILE_USER', label: 'Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { id: 'SUPPORT', label: 'Support', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'SETTINGS_USER', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z' },
  ] : [
    { 
      id: 'DASHBOARD', 
      label: isAdmin ? 'DBA Dashboard' : 'Writer Dashboard', 
      icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' 
    },
    { 
      id: 'CHAT', 
      label: 'Writer Community', 
      icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z', 
      hide: !(isWriter || isAdmin) 
    },
    { 
      id: 'ORDERS', 
      label: 'Orders', 
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' 
    },
    { 
      id: 'MY_PAYMENTS', 
      label: 'My Salary', 
      icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      hide: !isWriter
    },
    { 
      id: 'ADMIN_PAYMENTS', 
      label: 'Writer Payouts', 
      icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
      hide: !isAdmin
    },
    { 
      id: 'COLLEGES', 
      label: 'Colleges', 
      icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4', 
      hide: !isMain 
    },
    { 
      id: 'COUPONS', 
      label: 'Coupons', 
      icon: 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z',
      hide: !isMain 
    },
    { 
      id: 'ANNOUNCEMENTS', 
      label: 'Announcements', 
      icon: 'M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z', 
      hide: !isMain 
    },
    { 
      id: 'COUNTDOWN', 
      label: 'Countdown Banners', 
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', 
      hide: !isMain 
    },
    { 
      id: 'PRICING_ENGINE', 
      label: 'Pricing Engine', 
      icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', 
      hide: !isMain 
    },
    { 
      id: 'APPS', 
      label: 'Applications', 
      icon: 'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z', 
      hide: !isMain 
    },
    { 
      id: 'SUPPORT_ADMIN', 
      label: 'Customer Support', 
      icon: 'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z', 
      hide: !isMain 
    },
    { 
      id: 'SETTINGS', 
      label: 'System', 
      icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z', 
      hide: !isMain 
    },
    {
      id: 'PROFILE',
      label: 'My Profile',
      icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
      hide: isGuest || isUser
    }
  ];

  return (
    <aside 
      className={`h-screen fixed top-0 flex flex-col z-40 border-r border-slate-800 shadow-2xl transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      style={{ 
        width: `${sidebarWidth}px`, 
        backgroundColor: '#0f172a',
      }}
    >
      <div className="p-8 cursor-pointer group" onClick={onHomeClick}>
        <div className="flex items-center gap-3">
          {settings?.general?.logoUrl ? (
             <img src={settings.general.logoUrl} alt="Logo" className="h-9 object-contain rounded" />
          ) : (
            <div className="p-2 rounded-lg bg-blue-600 text-white shadow-lg shrink-0">
              <span className="font-bold text-sm leading-none">A</span>
            </div>
          )}
          <span className="text-xl font-bold tracking-tight text-white line-clamp-1">{settings?.general?.websiteName || 'AssignServiceHub'}</span>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1 mt-4 overflow-y-auto no-scrollbar">
        {menuItems.map((item) => !item.hide && (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all relative ${activeTab === item.id ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={item.icon} /></svg>
            <span className="flex-1 text-left">{item.label}</span>
            {activeTab === item.id && (
              <div className="absolute right-0 top-1 bottom-1 w-[3px] bg-white/80 rounded-l-full" />
            )}
          </button>
        ))}
        
        {isGuest && (
          <button
            onClick={onLoginClick}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-all mt-6 border border-dashed border-slate-700"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3 3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Login
          </button>
        )}
      </nav>

      <div className="p-6 border-t border-slate-800 bg-slate-900/50">
        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 mb-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{isGuest ? 'Guest User' : (user.role ?? "").replace('_',' ')}</p>
          <p className="text-sm font-bold text-white truncate">{user.name}</p>
        </div>
        {!isGuest && (
          <button onClick={onLogout} className="w-full py-2.5 text-xs font-bold text-slate-400 hover:text-red-400 hover:bg-red-400/5 rounded-lg border border-slate-700 hover:border-red-400/20 transition-all">
            Sign Out
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;