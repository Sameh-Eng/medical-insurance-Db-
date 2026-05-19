import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { ClipboardList, CheckCircle2, XCircle, Clock, Search, RefreshCw, DollarSign, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ClaimReview = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewAction, setReviewAction] = useState('');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const params = filter ? `?status=${filter}` : '';
      const res = await api.get(`/admin/claims${params}`);
      setClaims(res.data);
    } catch (error) {
      console.error('Failed to fetch claims', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, [filter]);

  const handleReview = async (claimId) => {
    setSubmitting(true);
    try {
      await api.post(`/admin/claims/${claimId}/review`, {
        decision: reviewAction,
        approved_amount: reviewAction === 'Approved' ? parseFloat(approvedAmount) : 0,
        rejection_reason: reviewAction === 'Rejected' ? rejectionReason : ''
      });
      setReviewingId(null);
      setReviewAction('');
      setApprovedAmount('');
      setRejectionReason('');
      fetchClaims();
    } catch (error) {
      alert(error.response?.data?.message || 'Error reviewing claim');
    } finally {
      setSubmitting(false);
    }
  };

  const openReview = (claimId, action) => {
    setReviewingId(claimId);
    setReviewAction(action);
    setApprovedAmount('');
    setRejectionReason('');
  };

  const filteredClaims = claims.filter(c =>
    c.claim_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.national_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusIcon = (status) => {
    switch (status) {
      case 'Approved': return <CheckCircle2 size={16} className="text-green-500" />;
      case 'Rejected': return <XCircle size={16} className="text-red-500" />;
      default: return <Clock size={16} className="text-yellow-500" />;
    }
  };

  const statusBadge = (status) => {
    const styles = {
      Pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      Approved: 'bg-green-50 text-green-700 border-green-200',
      Rejected: 'bg-red-50 text-red-700 border-red-200'
    };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${styles[status] || ''}`}>
        {statusIcon(status)}
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <ClipboardList size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Claim Review Center</h1>
            <p className="text-sm text-slate-500">Approve or reject patient insurance claims</p>
          </div>
        </div>
        <button onClick={fetchClaims} className="flex items-center gap-2 text-sm font-bold text-secondary hover:text-teal-700 transition-colors">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center bg-slate-50">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by claim #, patient, or national ID..."
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm w-full focus:ring-2 focus:ring-secondary outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {['', 'Pending', 'Approved', 'Rejected'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors border ${
                  filter === f
                    ? 'bg-secondary text-white border-secondary'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {f || 'All'}
              </button>
            ))}
          </div>
          <span className="text-sm font-bold text-slate-500">{filteredClaims.length} claims</span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Claim #</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Insurer</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="p-8 text-center"><RefreshCw className="animate-spin inline-block text-secondary" /></td></tr>
              ) : filteredClaims.length === 0 ? (
                <tr><td colSpan="7" className="p-12 text-center text-slate-400">No claims found.</td></tr>
              ) : filteredClaims.map(claim => (
                <React.Fragment key={claim.claim_id}>
                  <tr className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-slate-700">{claim.claim_number}</td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-bold text-slate-700">{claim.patient_name}</p>
                        <p className="text-xs text-slate-400">NID: {claim.national_id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{claim.company_name}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800">${Number(claim.claim_amount).toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{new Date(claim.submission_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4">{statusBadge(claim.status)}</td>
                    <td className="px-6 py-4 text-right">
                      {claim.status === 'Pending' ? (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openReview(claim.claim_id, 'Approved')}
                            className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-bold hover:bg-green-100 transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openReview(claim.claim_id, 'Rejected')}
                            className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Reviewed</span>
                      )}
                    </td>
                  </tr>

                  {/* Inline review form */}
                  <AnimatePresence>
                    {reviewingId === claim.claim_id && (
                      <tr>
                        <td colSpan="7" className="p-0">
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className={`p-6 border-t-2 ${reviewAction === 'Approved' ? 'border-green-400 bg-green-50/50' : 'border-red-400 bg-red-50/50'}`}>
                              <div className="flex items-center gap-3 mb-4">
                                {reviewAction === 'Approved' ? (
                                  <DollarSign className="text-green-600" size={20} />
                                ) : (
                                  <AlertTriangle className="text-red-600" size={20} />
                                )}
                                <h4 className="font-bold text-slate-800">
                                  {reviewAction === 'Approved' ? 'Approve Claim' : 'Reject Claim'} — {claim.claim_number}
                                </h4>
                              </div>

                              {reviewAction === 'Approved' ? (
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-slate-500 uppercase">Approved Amount ($)</label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    max={claim.claim_amount}
                                    value={approvedAmount}
                                    onChange={(e) => setApprovedAmount(e.target.value)}
                                    placeholder={`Max: $${Number(claim.claim_amount).toLocaleString()}`}
                                    className="w-full max-w-xs p-2.5 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-400 outline-none"
                                    required
                                  />
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-slate-500 uppercase">Rejection Reason</label>
                                  <textarea
                                    rows="2"
                                    value={rejectionReason}
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    placeholder="Provide a reason for rejecting this claim..."
                                    className="w-full p-2.5 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none"
                                    required
                                  />
                                </div>
                              )}

                              <div className="flex gap-3 mt-4">
                                <button
                                  onClick={() => handleReview(claim.claim_id)}
                                  disabled={submitting || (reviewAction === 'Approved' && !approvedAmount) || (reviewAction === 'Rejected' && !rejectionReason)}
                                  className={`px-6 py-2 rounded-lg text-sm font-bold text-white transition-colors disabled:opacity-50 ${
                                    reviewAction === 'Approved'
                                      ? 'bg-green-600 hover:bg-green-700'
                                      : 'bg-red-600 hover:bg-red-700'
                                  }`}
                                >
                                  {submitting ? 'Processing...' : `Confirm ${reviewAction === 'Approved' ? 'Approval' : 'Rejection'}`}
                                </button>
                                <button
                                  onClick={() => setReviewingId(null)}
                                  className="px-6 py-2 rounded-lg text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClaimReview;
