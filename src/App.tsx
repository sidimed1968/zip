import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './LanguageContext';
import Layout from './components/Layout';

// Pages
import DashboardHome from './pages/DashboardHome';
import Assessments from './pages/Assessments';
import AssessmentForm from './pages/AssessmentForm';
import Ratings from './pages/Ratings';
import RatingForm from './pages/RatingForm';
import WhatsApp from './pages/WhatsApp';
import Certificates from './pages/Certificates';
import CertificateForm from './pages/CertificateForm';
import ImportExport from './pages/ImportExport';
import AssessmentView from './pages/AssessmentView';
import RatingView from './pages/RatingView';
import CertificateView from './pages/CertificateView';

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <Router>
          <Layout>
            <Routes>
              {/* Dashboard */}
              <Route path="/" element={<DashboardHome />} />

              {/* Assessments CRUD */}
              <Route path="/assessments" element={<Assessments />} />
              <Route path="/assessments/new" element={<AssessmentForm />} />
              <Route path="/assessments/:id" element={<AssessmentView />} />
              <Route path="/assessments/edit/:id" element={<AssessmentForm />} />

              {/* Ratings CRUD */}
              <Route path="/ratings" element={<Ratings />} />
              <Route path="/ratings/new" element={<RatingForm />} />
              <Route path="/ratings/:id" element={<RatingView />} />
              <Route path="/ratings/edit/:id" element={<RatingForm />} />

              {/* WhatsApp */}
              <Route path="/whatsapp" element={<WhatsApp />} />

              {/* Certificates CRUD */}
              <Route path="/certificates" element={<Certificates />} />
              <Route path="/certificates/new" element={<CertificateForm />} />
              <Route path="/certificates/:id" element={<CertificateView />} />
              <Route path="/certificates/edit/:id" element={<CertificateForm />} />

              {/* Import/Export */}
              <Route path="/import-export" element={<ImportExport />} />

              {/* Legacy routes for backward compatibility */}
              <Route path="/assessment/new" element={<AssessmentForm />} />
              <Route path="/assessment/:id" element={<AssessmentForm />} />
            </Routes>
          </Layout>
        </Router>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
