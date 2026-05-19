import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { HeartPulse, RefreshCw, Building2, Stethoscope, Calendar } from 'lucide-react';

const PatientAdmissions = () => {
  const { user } = useAuth();
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdmissions = async () => {
      try {
        const res = await api.get(`/patients/${user.reference_id}/admissions`);
        setAdmissions(res.data);
      } catch (error) {
        console.error('Error fetching admissions:', error);
      } finally {
        setLoading(false);
      }
    };
    if (user?.reference_id) fetchAdmissions();
  }, [user]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <HeartPulse size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Hospital Admissions</h1>
            <p className="text-sm text-slate-500">Your medical visit and treatment history</p>
          </div>
        </div>
      </div>

      {/* Admission Cards */}
      {loading ? (
        <div className="flex justify-center py-12"><RefreshCw className="animate-spin text-secondary" size={24} /></div>
      ) : admissions.length === 0 ? (
        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-12 text-center">
          <HeartPulse className="mx-auto text-slate-300 mb-3" size={40} />
          <p className="text-slate-400 font-medium">No admission records found.</p>
          <p className="text-slate-300 text-sm mt-1">Your hospital visits will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {admissions.map(adm => (
            <div key={adm.admission_id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Header Bar */}
              <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Building2 size={16} className="text-slate-400" />
                  <span className="font-bold text-sm text-slate-700">{adm.hospital_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                    adm.discharge_date 
                      ? 'bg-green-50 text-green-700 border-green-200' 
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}>
                    {adm.discharge_date ? 'Discharged' : 'In Treatment'}
                  </span>
                </div>
              </div>

              <div className="p-6">
                {/* Diagnosis */}
                <div className="mb-4">
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Diagnosis</p>
                  <p className="text-slate-800 font-medium">{adm.diagnosis}</p>
                </div>

                {/* Treatment */}
                {adm.treatment && (
                  <div className="mb-4">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Treatment</p>
                    <p className="text-slate-600 text-sm">{adm.treatment}</p>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Stethoscope size={14} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Doctor</p>
                      <p className="text-sm font-medium text-slate-700">{adm.doctor_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Admitted</p>
                      <p className="text-sm font-medium text-slate-700">{new Date(adm.admission_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Discharged</p>
                      <p className="text-sm font-medium text-slate-700">
                        {adm.discharge_date ? new Date(adm.discharge_date).toLocaleDateString() : 'Ongoing'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientAdmissions;
