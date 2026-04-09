import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { ArrowLeft, Edit, Trash2, Printer, Download, Award } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Certificate } from '../types';
import { CertificateTemplate } from './Certificates';

export default function CertificateView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchCertificate = async () => {
      if (!id) return;
      
      try {
        const docRef = doc(db, 'certificates', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setCertificate({ id: docSnap.id, ...docSnap.data() } as Certificate);
        } else {
          navigate('/certificates');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `certificates/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchCertificate();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!id || !window.confirm(t('confirmDelete'))) return;
    
    try {
      await deleteDoc(doc(db, 'certificates', id));
      navigate('/certificates');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `certificates/${id}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="p-6 text-center">{t('loading')}</div>;
  }

  if (!certificate) {
    return <div className="p-6 text-center">{t('noCertificates')}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100" dir={dir}>
      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #certificate-print-area, #certificate-print-area * {
            visibility: visible;
          }
          #certificate-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            margin: 0;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header - No Print */}
      <div className="no-print bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/certificates')}
              className="flex items-center text-emerald-600 hover:text-emerald-800"
            >
              <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
              {t('backToCertificates')}
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="inline-flex items-center px-4 py-2 border border-emerald-300 rounded-md text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
              >
                <Printer className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {t('preview')}
              </button>
              <Link
                to={`/certificates/edit/${certificate.id}`}
                className="inline-flex items-center px-4 py-2 border border-indigo-300 rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
              >
                <Edit className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {t('edit')}
              </Link>
              <button
                onClick={handleDelete}
                className="inline-flex items-center px-4 py-2 border border-red-300 rounded-md text-red-700 bg-red-50 hover:bg-red-100"
              >
                <Trash2 className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Certificate Info - No Print */}
      <div className="no-print max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
              <Award className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{certificate.title}</h1>
              <p className="text-gray-500">{t(certificate.certificateType)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500">{t('agent')}</p>
              <p className="font-medium">{certificate.agentName}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500">{t('location')}</p>
              <p className="font-medium">
                {t(certificate.region as any)} - {t(certificate.department as any)}
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500">{t('issuedDate')}</p>
              <p className="font-medium">{certificate.issuedDate}</p>
            </div>
          </div>

          {certificate.description && (
            <div className="mt-4 p-3 bg-emerald-50 rounded-lg">
              <p className="text-xs text-emerald-600 mb-1">{t('description')}</p>
              <p className="text-emerald-800">{certificate.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Certificate Preview - This gets printed */}
      <div id="certificate-print-area" ref={printRef} className="pb-8">
        <CertificateTemplate certificate={certificate} />
      </div>
    </div>
  );
}
