import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { BarChart3, TrendingUp, ShieldAlert, DollarSign } from 'lucide-react';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const [repRes, utilRes] = await Promise.all([
          api.get('/admin/claims-by-insurer'),
          api.get('/admin/policy-utilization')
        ]);
        setReports(repRes.data);
        setUtilization(utilRes.data);
      } catch (error) {
        console.error('Failed to fetch reports', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <BarChart3 size={24} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Financial Reports & Analytics</h1>
          <p className="text-sm text-slate-500">System-wide metrics and breakdowns</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Claims by Insurer */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center space-x-2">
            <ShieldAlert className="text-indigo-500" size={18} />
            <h3 className="font-bold text-slate-700">Claims by Insurance Company</h3>
          </div>
          <div className="p-4">
            {loading ? <p className="text-slate-400">Loading data...</p> : (
              <div className="space-y-4">
                {reports.map((r, idx) => (
                  <div key={idx} className="p-4 border border-slate-100 rounded-lg hover:bg-slate-50">
                    <h4 className="font-bold text-slate-800">{r.company_name}</h4>
                    <div className="grid grid-cols-3 gap-4 mt-2">
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-bold">Total Claims</p>
                        <p className="text-lg font-bold text-slate-700">{r.total_claims}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-bold">Total Amount</p>
                        <p className="text-lg font-bold text-red-500">${Number(r.total_claimed).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-bold">Avg Claim</p>
                        <p className="text-lg font-bold text-slate-700">${Number(r.avg_claim).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {reports.length === 0 && <p className="text-slate-400 text-sm">No claim data available.</p>}
              </div>
            )}
          </div>
        </div>

        {/* High Utilization Alert */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center space-x-2">
            <TrendingUp className="text-orange-500" size={18} />
            <h3 className="font-bold text-slate-700">Policy Utilization Alerts</h3>
          </div>
          <div className="p-4">
            {loading ? <p className="text-slate-400">Loading data...</p> : (
              <div className="space-y-4">
                {utilization.filter(u => (u.total_claimed / u.coverage_amount) > 0.8).map((u, idx) => (
                  <div key={idx} className="p-4 border border-orange-100 bg-orange-50 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-800">{u.policy_number}</h4>
                        <p className="text-xs text-slate-600">Patient ID: {u.patient_id}</p>
                      </div>
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded">
                        High Risk
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="w-full bg-orange-200 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-red-500 h-full" 
                          style={{ width: `${Math.min((u.total_claimed / u.coverage_amount) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-xs mt-1 font-bold text-slate-600">
                        <span>${Number(u.total_claimed).toLocaleString()} Used</span>
                        <span>${Number(u.coverage_amount).toLocaleString()} Total</span>
                      </div>
                    </div>
                  </div>
                ))}
                {utilization.filter(u => (u.total_claimed / u.coverage_amount) > 0.8).length === 0 && (
                  <p className="text-slate-400 text-sm">No high-risk policies found.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
