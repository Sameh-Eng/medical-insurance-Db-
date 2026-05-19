import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { 
  ClipboardList, 
  Clock, 
  ShieldAlert, 
  CreditCard,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  PlusCircle,
  FileText,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion } from 'framer-motion';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, color }) => (
  <motion.div 
    whileHover={{ y: -5 }}
    className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        <h3 className="text-2xl font-bold text-slate-700 mt-1">{value}</h3>
      </div>
      <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
        <Icon className={color.replace('bg-', 'text-')} size={20} />
      </div>
    </div>
    <div className="mt-4 flex items-center space-x-2">
      {trend === 'up' ? (
        <span className="flex items-center text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">
          <ArrowUpRight size={14} className="mr-1" />
          {trendValue}
        </span>
      ) : (
        <span className="flex items-center text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full">
          <ArrowDownRight size={14} className="mr-1" />
          {trendValue}
        </span>
      )}
      <span className="text-xs text-slate-400">vs last month</span>
    </div>
  </motion.div>
);

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activePolicies: 0,
    pendingClaims: 0,
    openFraudFlags: 0,
    totalReimbursed: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, activityRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/recent-activity')
        ]);
        setStats(statsRes.data);
        setRecentActivity(activityRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="h-full flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary"></div>
    </div>
  );

  const statusIcon = (status) => {
    switch (status) {
      case 'Approved': return <CheckCircle2 size={16} className="text-green-500" />;
      case 'Rejected': return <XCircle size={16} className="text-red-500" />;
      default: return <Clock size={16} className="text-yellow-500" />;
    }
  };

  const timeSince = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Active Policies" 
          value={stats.activePolicies} 
          icon={ClipboardList} 
          trend="up" 
          trendValue="12%" 
          color="bg-blue-500"
        />
        <StatCard 
          title="Pending Claims" 
          value={stats.pendingClaims} 
          icon={Clock} 
          trend="down" 
          trendValue="5%" 
          color="bg-yellow-500"
        />
        <StatCard 
          title="Fraud Alerts" 
          value={stats.openFraudFlags} 
          icon={ShieldAlert} 
          trend="up" 
          trendValue="2%" 
          color="bg-red-500"
        />
        <StatCard 
          title="Total Reimbursed" 
          value={`$${Number(stats.totalReimbursed).toLocaleString()}`} 
          icon={CreditCard} 
          trend="up" 
          trendValue="8%" 
          color="bg-secondary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
           <div className="flex justify-between items-center mb-6">
             <h3 className="font-bold text-slate-700">Quick Actions</h3>
           </div>
           <div className="grid grid-cols-3 gap-4">
              <button 
                onClick={() => navigate('/admin/users')}
                className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors group"
              >
                <PlusCircle className="text-secondary mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold text-slate-600">Register User</span>
              </button>
              <button 
                onClick={() => navigate('/admin/claims')}
                className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors group"
              >
                <ClipboardList className="text-amber-500 mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold text-slate-600">Review Claims</span>
              </button>
              <button 
                onClick={() => navigate('/admin/reports')}
                className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors group"
              >
                <FileText className="text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold text-slate-600">Reports</span>
              </button>
           </div>
        </div>

        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
           <div className="flex justify-between items-center mb-6">
             <h3 className="font-bold text-slate-700">Recent Claims Activity</h3>
             <button 
               onClick={() => navigate('/admin/claims')}
               className="text-xs font-bold text-secondary uppercase hover:underline"
             >
               View All
             </button>
           </div>
           <div className="space-y-4">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">No recent claim activity.</p>
              ) : recentActivity.map(item => (
                <div key={item.claim_id} className="flex items-center space-x-4 p-3 hover:bg-slate-50 rounded-lg transition-colors cursor-default">
                  <div className="w-10 h-10 rounded bg-slate-100 flex items-center justify-center">
                    {statusIcon(item.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-700 truncate">
                      {item.claim_number} — ${Number(item.claim_amount).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">
                      {item.patient_name} • NID: ****{item.national_id?.slice(-4)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs font-bold ${
                      item.status === 'Approved' ? 'text-green-600' :
                      item.status === 'Rejected' ? 'text-red-600' : 'text-yellow-600'
                    }`}>{item.status}</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{timeSince(item.submission_date)}</p>
                  </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
