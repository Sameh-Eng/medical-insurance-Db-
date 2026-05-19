import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Search, RefreshCw } from 'lucide-react';

const PatientPolicies = () => {
  const { user } = useAuth();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        const res = await api.get(`/patients/${user.reference_id}/policies`);
        setPolicies(res.data);
      } catch (error) {
        console.error('Error fetching policies:', error);
      } finally {
        setLoading(false);
      }
    };
    if (user?.reference_id) fetchPolicies();
  }, [user]);

  const filtered = policies.filter(p =>
    p.policy_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.company_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusColors = {
    Active: 'bg-green-50 text-green-700 border-green-200',
    Expired: 'bg-red-50 text-red-700 border-red-200',
    Suspended: 'bg-yellow-50 text-yellow-700 border-yellow-200'
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">My Insurance Policies</h1>
            <p className="text-sm text-slate-500">View your active and past insurance coverage</p>
          </div>
        </div>
      </div>

      {/* Policy Cards */}
      {loading ? (
        <div className="flex justify-center py-12"><RefreshCw className="animate-spin text-secondary" size={24} /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-12 text-center">
          <ShieldCheck className="mx-auto text-slate-300 mb-3" size={40} />
          <p className="text-slate-400 font-medium">No policies found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map(policy => {
            const utilization = (policy.total_claimed / policy.coverage_amount) * 100;
            return (
              <div key={policy.policy_id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">{policy.policy_number}</h3>
                      <p className="text-sm text-slate-500">{policy.company_name}</p>
                    </div>
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${statusColors[policy.status] || ''}`}>
                      {policy.status}
                    </span>
                  </div>

                  {/* Utilization Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-500 font-medium">Coverage Used</span>
                      <span className="text-slate-700 font-bold">{utilization.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${utilization > 80 ? 'bg-red-500' : utilization > 50 ? 'bg-yellow-500' : 'bg-secondary'}`}
                        style={{ width: `${Math.min(utilization, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Coverage</p>
                      <p className="text-sm font-bold text-slate-700">${Number(policy.coverage_amount).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Claimed</p>
                      <p className="text-sm font-bold text-red-500">${Number(policy.total_claimed).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Remaining</p>
                      <p className="text-sm font-bold text-secondary">${Number(policy.remaining_coverage).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Start Date</p>
                      <p className="text-sm text-slate-600">{new Date(policy.start_date).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">End Date</p>
                      <p className="text-sm text-slate-600">{new Date(policy.end_date).toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Premium */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-bold uppercase">Monthly Premium</span>
                    <span className="text-sm font-bold text-slate-800">${Number(policy.premium_amount).toLocaleString()}/mo</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PatientPolicies;
