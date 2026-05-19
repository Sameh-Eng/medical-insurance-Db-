import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  HeartPulse, 
  Building2, 
  Stethoscope, 
  BarChart3, 
  LogOut, 
  ShieldAlert, 
  FileText, 
  CreditCard,
  PlusCircle,
  ClipboardList
} from 'lucide-react';

const SidebarItem = ({ to, icon: Icon, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center space-x-3 px-6 py-3 transition-all ${
        isActive 
          ? 'bg-secondary/10 text-secondary border-l-4 border-secondary' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'
      }`
    }
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </NavLink>
);

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getSidebarItems = () => {
    if (!user) return [];
    
    switch (user.role_name) {
      case 'admin':
        return [
          { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
          { to: '/admin/users', icon: Users, label: 'User Management' },
          { to: '/admin/claims', icon: ClipboardList, label: 'Claim Review' },
          { to: '/admin/patients', icon: HeartPulse, label: 'Patients' },
          { to: '/admin/companies', icon: Building2, label: 'Insurers' },
          { to: '/admin/hospitals', icon: Stethoscope, label: 'Facilities' },
          { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
        ];
      case 'patient':
        return [
          { to: '/patient', icon: LayoutDashboard, label: 'My Portal' },
          { to: '/patient/policies', icon: ClipboardList, label: 'My Policies' },
          { to: '/patient/claims', icon: FileText, label: 'My Claims' },
          { to: '/patient/admissions', icon: HeartPulse, label: 'Admissions' },
        ];
      case 'insurance_officer':
        return [
          { to: '/officer', icon: LayoutDashboard, label: 'Pending Claims' },
          { to: '/officer/fraud', icon: ShieldAlert, label: 'Fraud Monitor' },
          { to: '/officer/reimbursements', icon: CreditCard, label: 'Reimbursements' },
        ];
      case 'hospital_staff':
        return [
          { to: '/staff', icon: ClipboardList, label: 'Admissions' },
          { to: '/staff/new-admission', icon: PlusCircle, label: 'New Admission' },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-primary text-white flex flex-col fixed inset-y-0 left-0">
        <div className="p-8 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center">
              <ShieldAlert size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">MedClaim Pro</span>
          </div>
          <div className="mt-4 flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">{user?.role_name?.replace('_', ' ')}</span>
          </div>
        </div>

        <nav className="flex-1 mt-6">
          {getSidebarItems().map((item) => (
            <SidebarItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="p-6 border-t border-slate-800">
          <button 
            onClick={handleLogout}
            className="flex items-center space-x-3 text-slate-400 hover:text-white transition-colors w-full px-4 py-2"
          >
            <LogOut size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-slate-700 capitalize">
            {location.pathname.split('/').pop() || 'Dashboard'}
          </h2>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-bold text-slate-700">{user?.username}</p>
              <p className="text-xs text-slate-400">{user?.email || 'Authorized User'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-500 font-bold">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
