import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import AdminDashboard from './pages/AdminDashboard';
import PatientDashboard from './pages/PatientDashboard';
import SubmitClaim from './pages/SubmitClaim';
import UserManagement from './pages/admin/UserManagement';
import Reports from './pages/admin/Reports';
import DataDirectory from './pages/admin/DataDirectory';
import ClaimReview from './pages/admin/ClaimReview';
import PatientPolicies from './pages/patient/PatientPolicies';
import PatientClaims from './pages/patient/PatientClaims';
import PatientAdmissions from './pages/patient/PatientAdmissions';

// Placeholder components for other dashboards
const OfficerDashboard = () => <div>Insurance Officer Portal Content</div>;
const StaffDashboard = () => <div>Hospital Staff Portal Content</div>;

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="font-sans text-slate-800 antialiased selection:bg-secondary selection:text-white">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Admin Routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><Layout><AdminDashboard /></Layout></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><Layout><UserManagement /></Layout></ProtectedRoute>} />
            <Route path="/admin/claims" element={<ProtectedRoute allowedRoles={['admin']}><Layout><ClaimReview /></Layout></ProtectedRoute>} />
            <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Reports /></Layout></ProtectedRoute>} />

            <Route path="/admin/companies" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <DataDirectory 
                    title="Insurance Companies" 
                    description="Registered insurance providers in the system"
                    endpoint="/admin/companies"
                    columns={[
                      { header: 'ID', accessor: 'company_id' },
                      { header: 'Company Name', accessor: 'company_name' },
                      { header: 'License No', accessor: 'license_no' }
                    ]}
                  />
                </Layout>
              </ProtectedRoute>
            } />

            <Route path="/admin/hospitals" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <DataDirectory 
                    title="Hospital Facilities" 
                    description="Partnered medical facilities"
                    endpoint="/admin/hospitals"
                    columns={[
                      { header: 'ID', accessor: 'hospital_id' },
                      { header: 'Name', accessor: 'name' },
                      { header: 'License No', accessor: 'license_no' },
                      { header: 'Type', accessor: 'type' }
                    ]}
                  />
                </Layout>
              </ProtectedRoute>
            } />

            <Route path="/admin/patients" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <DataDirectory 
                    title="Patient Directory" 
                    description="Registered patients and demographics"
                    endpoint="/admin/patients"
                    columns={[
                      { header: 'ID', accessor: 'patient_id' },
                      { header: 'National ID', accessor: 'national_id' },
                      { header: 'Username', accessor: 'username' },
                      { header: 'Email', accessor: 'email' }
                    ]}
                  />
                </Layout>
              </ProtectedRoute>
            } />

            {/* Patient Routes */}
            <Route path="/patient" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <Layout><PatientDashboard /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/patient/submit-claim" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <Layout><SubmitClaim /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/patient/policies" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <Layout><PatientPolicies /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/patient/claims" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <Layout><PatientClaims /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/patient/admissions" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <Layout><PatientAdmissions /></Layout>
              </ProtectedRoute>
            } />

            {/* Officer Routes */}
            <Route path="/officer/*" element={
              <ProtectedRoute allowedRoles={['insurance_officer']}>
                <Layout>
                  <Routes>
                    <Route path="/" element={<OfficerDashboard />} />
                    <Route path="/fraud" element={<div>Fraud Monitor</div>} />
                    <Route path="/reimbursements" element={<div>Reimbursements</div>} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } />

            {/* Staff Routes */}
            <Route path="/staff/*" element={
              <ProtectedRoute allowedRoles={['hospital_staff']}>
                <Layout>
                  <Routes>
                    <Route path="/" element={<StaffDashboard />} />
                    <Route path="/new-admission" element={<div>New Admission</div>} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
