import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      // Role-based redirect
      if (user.role_name === 'admin') navigate('/admin');
      else if (user.role_name === 'patient') navigate('/patient');
      else if (user.role_name === 'insurance_officer') navigate('/officer');
      else if (user.role_name === 'hospital_staff') navigate('/staff');
      else navigate('/');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-xl shadow-xl overflow-hidden border border-slate-200"
      >
        <div className="bg-primary p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10">
             <ShieldCheck size={200} className="absolute -top-10 -right-10 text-white" />
          </div>
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary mb-4">
              <ShieldCheck className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">MedClaim Pro</h1>
            <p className="text-slate-300 text-sm mt-1">Clinical Administration Portal</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100 flex items-center">
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Username</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <User size={18} />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-secondary focus:border-transparent transition-all outline-none text-slate-700"
                placeholder="Enter your username"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Password</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-secondary focus:border-transparent transition-all outline-none text-slate-700"
                placeholder="Enter your password"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center text-slate-600">
              <input type="checkbox" className="rounded border-slate-300 text-secondary mr-2 focus:ring-secondary" />
              Remember me
            </label>
            <Link to="/forgot-password" virtual_path="/forgot-password"  className="text-secondary font-semibold hover:underline">Forgot Access?</Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-secondary hover:bg-teal-600 text-white font-bold py-3 rounded-lg shadow-lg shadow-teal-500/20 transition-all transform active:scale-[0.98] disabled:opacity-70"
          >
            {loading ? 'Authenticating...' : 'Login to System'}
          </button>

          <div className="text-center pt-2">
             <p className="text-sm text-slate-500">
               New patient? <Link to="/signup" className="text-secondary font-bold hover:underline">Register Here</Link>
             </p>
             <p className="text-xs text-slate-400 mt-4">
               Access requires authorized medical credentials. <br />
               Contact System Admin for assistance.
             </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default Login;
