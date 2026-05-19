import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldCheck, 
  FileText, 
  Clock, 
  AlertCircle,
  PlusCircle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion } from 'framer-motion';

const PolicyCard = ({ policy }) => {
  const utilizationPercent = (policy.total_claimed / policy.coverage_amount) * 100;
  
  const statusColors = {
    Active: 'text-green-600 bg-green-50 border-green-100',
    Expired: 'text-red-600 bg-red-50 border-red-100',
    Suspended: 'text-yellow-600 bg-yellow-50 border-yellow-100'
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="font-bold text-slate-700">{policy.policy_number}</h4>
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mt-0.5">{policy.company_name}</p>
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${statusColors[policy.status] || 'text-slate-500 bg-slate-50 border-slate-100'}`}>
          {policy.status}
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-500 font-medium">Coverage Utilization</span>
            <span className="text-slate-700 font-bold">{utilizationPercent.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${utilizationPercent > 80 ? 'bg-red-500' : 'bg-secondary'}`}
              style={{ width: `${utilizationPercent}%` }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Total Claimed</p>
            <p className="text-sm font-bold text-slate-700">${Number(policy.total_claimed).toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Remaining</p>
            <p className="text-sm font-bold text-secondary">${Number(policy.remaining_coverage).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const PatientDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [policiesRes, claimsRes] = await Promise.all([
          api.get(`/patients/${user.reference_id}/policies`),
          api.get(`/patients/${user.reference_id}/claims`)
        ]);
        setPolicies(policiesRes.data);
        setClaims(claimsRes.data);
      } catch (error) {
        console.error('Error fetching patient data:', error);
      } finally {
        setLoading(false);
      }
    };
    if (user?.reference_id) fetchData();
  }, [user]);

  if (loading) return (
    <div className="h-full flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary"></div>
    </div>
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Welcome back, {user.username}</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your medical insurance policies and claims here.</p>
        </div>
        <button 
          onClick={() => {
            console.log("Button clicked! Navigating...");
            navigate('/patient/submit-claim');
          }}
          className="flex items-center space-x-2 bg-secondary hover:bg-teal-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-teal-500/30 active:scale-95"
        >
          <PlusCircle size={18} />
          <span>New Claim Request</span>
        </button>
      </header>

      <section>
        <div className="flex items-center space-x-2 mb-6">
          <ShieldCheck className="text-secondary" size={20} />
          <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Active Insurance Policies</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {policies.map(policy => (
            <PolicyCard key={policy.policy_id} policy={policy} />
          ))}
          {policies.length === 0 && (
            <div className="col-span-full bg-slate-100 border-2 border-dashed border-slate-200 rounded-xl p-12 text-center">
              <p className="text-slate-400 font-medium">No active policies found.</p>
            </div>
          )}
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <FileText className="text-blue-500" size={20} />
            <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Recent Claim History</h3>
          </div>
          <button className="text-xs font-bold text-secondary uppercase hover:underline">Download All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Claim ID</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Provider</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Amount</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {claims.map((claim) => (
                <tr key={claim.claim_id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4 text-sm font-bold text-slate-700">{claim.claim_number}</td>
                  <td className="px-6 py-4 text-sm text-slate-500 font-medium">{new Date(claim.submission_date).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm text-slate-600 font-medium">{claim.company_name}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-700">${Number(claim.claim_amount).toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {claim.status === 'Approved' && <CheckCircle2 size={16} className="text-green-500" />}
                      {claim.status === 'Rejected' && <XCircle size={16} className="text-red-500" />}
                      {claim.status === 'Pending' && <Clock size={16} className="text-yellow-500" />}
                      <span className={`text-xs font-bold ${
                        claim.status === 'Approved' ? 'text-green-600' : 
                        claim.status === 'Rejected' ? 'text-red-600' : 'text-yellow-600'
                      }`}>
                        {claim.status}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              {claims.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-medium">No claims found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default PatientDashboard;

