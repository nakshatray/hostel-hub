import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Bed, 
  AlertCircle, 
  CreditCard, 
  Bell, 
  Utensils, 
  User, 
  LogOut 
} from 'lucide-react';

const ICONS = {
  dashboard: LayoutDashboard,
  applications: FileText,
  rooms: Bed,
  complaints: AlertCircle,
  fees: CreditCard,
  notifications: Bell,
  mess: Utensils,
  profile: User,
  room: Bed,
  residents: User
};

function Sidebar({ activeTab, setActiveTab, tabs, title, user }) {
  const navigate = useNavigate();

  return (
    <div className="w-72 glass-card rounded-none p-6 flex flex-col shrink-0">
      <div className="mb-10">
        <h1 className="text-3xl font-black text-brand-600 truncate">{title}</h1>
        <p className="text-slate-500 text-sm mt-1 truncate">{user?.name || user?.email}</p>
      </div>

      <div className="space-y-2 flex-1">
        {tabs.map((tab) => {
          const Icon = ICONS[tab] || LayoutDashboard;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all duration-300 flex items-center gap-3
                ${activeTab === tab
                  ? 'bg-brand-600 text-white shadow-lg'
                  : 'hover:bg-slate-200 text-slate-700'
                }`}
            >
              <Icon size={20} />
              <span className="capitalize">
                {tab === 'mess' ? 'Mess Menu' : tab === 'residents' ? 'All Residents' : tab}
              </span>
            </button>
          );
        })}
      </div>

      <button
        onClick={() => {
          localStorage.clear();
          navigate('/');
        }}
        className="btn-secondary mt-auto flex items-center justify-center gap-2"
      >
        <LogOut size={18} />
        Logout
      </button>
    </div>
  );
}

export default Sidebar;
