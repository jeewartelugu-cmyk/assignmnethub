
import React from 'react';
import { User, UserRole } from '../../../../shared/types';

interface NavbarProps {
  user: User;
  onLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isDark?: boolean;
  isDisabled?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ user, onLogout, activeTab, setActiveTab, isDisabled }) => {
  const isUser = user.role === UserRole.CUSTOMER;

  return (
    <nav className="bg-white border-b border-slate-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between h-20">
          <div className="flex items-center gap-3">
            <div className="bg-[#008ba3] p-1.5 rounded-lg text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13" />
              </svg>
            </div>
            <span className="text-lg font-black text-slate-800 tracking-tight">AssignServiceHub</span>
          </div>

          <div className="flex items-center gap-6">
            {!isUser && (
              <div className="hidden lg:flex flex-col items-end">
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">AI-POWERED DATABASE CLEANER</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-1">AUTO-MAINTENANCE SYSTEM ACTIVE</span>
              </div>
            )}
            {isUser && !isDisabled && (
              <div className="hidden md:flex items-center gap-2">
                <button 
                  onClick={() => setActiveTab('ORDER')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'ORDER' ? 'text-[#008ba3] bg-[#008ba3]/5' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Order
                </button>
                <button 
                  onClick={() => setActiveTab('HISTORY')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'HISTORY' ? 'text-[#008ba3] bg-[#008ba3]/5' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  History
                </button>
              </div>
            )}
            
            <button 
              onClick={onLogout}
              disabled={isDisabled}
              className="text-xs font-bold text-slate-400 hover:text-red-500 transition-colors disabled:opacity-20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
