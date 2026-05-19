import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FileText, Send, AlertCircle, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const SubmitClaim = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    policy_id: '',
    claim_amount: '',
    claim_description: ''
  });

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        const res = await api.get(`/patients/${user.reference_id}/policies`);
        setPolicies(res.data);
        if (res.data.length > 0) {
          setFormData(prev => ({ ...prev, policy_id: res.data[0].policy_id }));
        }
      } catch (err) {
        setError('Failed to load policies');
      } finally {
        setLoading(false);
      }
    };
    fetchPolicies();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/patients/claims/submit', {
        patient_id: user.reference_id,
        ...formData
      });
      navigate('/patient');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit claim');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading policies...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <button 
        onClick={() => navigate('/patient')}
        className="flex items-center text-slate-500 hover:text-slate-700 mb-6 transition-colors"
      >
        <ArrowLeft size={18} className="mr-2" />
        Back to Dashboard
      </button>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
      >
        <div className="bg-primary p-6 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
              <FileText size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Submit New Claim</h2>
              <p className="text-slate-400 text-sm">Request reimbursement for medical expenses</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-start space-x-3 border border-red-100">
              <AlertCircle size={20} className="shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Select Policy</label>
            <select
              value={formData.policy_id}
              onChange={(e) => setFormData({...formData, policy_id: e.target.value})}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-slate-700"
              required
            >
              {policies.map(p => (
                <option key={p.policy_id} value={p.policy_id}>
                  {p.policy_number} - {p.company_name} (Remaining: ${Number(p.remaining_coverage).toLocaleString()})
                </option>
              ))}
              {policies.length === 0 && <option disabled>No active policies available</option>}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Claim Amount ($)</label>
            <input
              type="number"
              step="0.01"
              value={formData.claim_amount}
              onChange={(e) => setFormData({...formData, claim_amount: e.target.value})}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-slate-700"
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Description / Medical Reason</label>
            <textarea
              rows="4"
              value={formData.claim_description}
              onChange={(e) => setFormData({...formData, claim_description: e.target.value})}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-slate-700"
              placeholder="Please describe the medical service or reason for this claim..."
              required
            ></textarea>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={submitting || policies.length === 0}
              className="w-full bg-secondary hover:bg-teal-600 text-white font-bold py-4 rounded-lg shadow-lg shadow-teal-500/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {submitting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Send size={18} />
                  <span>Submit Claim Request</span>
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-400 mt-4">
              By submitting, you certify that the information provided is accurate and corresponds to valid medical expenses.
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default SubmitClaim;
