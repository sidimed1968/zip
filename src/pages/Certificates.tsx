import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { Award, Plus, Trash2, Edit, Eye, Download, Printer } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Certificate } from '../types';

export default function Certificates() {
  const { t, dir } = useLanguage();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'certificates'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Certificate[];
      setCertificates(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'certificates');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      try {
        await deleteDoc(doc(db, 'certificates', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `certificates/${id}`);
      }
    }
  };

  const handlePrint = (cert: Certificate) => {
    setPreviewCert(cert);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const getCertTypeColor = (type: string) => {
    switch (type) {
      case 'excellence':
        return 'bg-amber-100 text-amber-800';
      case 'participation':
        return 'bg-blue-100 text-blue-800';
      case 'recognition':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6">
      {/* Print Style */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #certificate-preview, #certificate-preview * {
            visibility: visible;
          }
          #certificate-preview {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('certificatesTitle')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('certificatesSubtitle')}</p>
        </div>
        <Link
          to="/certificates/new"
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
        >
          <Plus className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
          {t('newCertificate')}
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loading')}</div>
      ) : certificates.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-lg shadow border border-gray-200">
          <Award className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noCertificates')}</h3>
          <p className="mt-1 text-sm text-gray-500">{t('startCreatingCertificates')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certificates.map((cert) => (
            <div key={cert.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              {/* Certificate Preview Thumbnail */}
              <div className="h-40 bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center border-b">
                <div className="text-center">
                  <Award className="h-12 w-12 text-emerald-600 mx-auto" />
                  <div className="mt-2 text-sm font-medium text-emerald-800">{cert.title}</div>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCertTypeColor(cert.certificateType)}`}>
                    {t(cert.certificateType)}
                  </span>
                  <span className="text-xs text-gray-500">
                    {cert.createdAt?.toDate ? format(cert.createdAt.toDate(), 'yyyy/MM/dd') : ''}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 mb-1">{cert.agentName}</h3>
                <p className="text-sm text-gray-500 mb-3">
                  {t(cert.region as any)} - {t(cert.department as any)}
                </p>

                <div className={`flex gap-2 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
                  <Link
                    to={`/certificates/${cert.id}`}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 text-sm"
                  >
                    <Eye className="h-4 w-4" />
                    {t('view')}
                  </Link>
                  <Link
                    to={`/certificates/edit/${cert.id}`}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-md hover:bg-indigo-100 text-sm"
                  >
                    <Edit className="h-4 w-4" />
                    {t('edit')}
                  </Link>
                  <button
                    onClick={() => handlePrint(cert)}
                    className="flex items-center justify-center gap-1 px-3 py-2 bg-emerald-50 text-emerald-600 rounded-md hover:bg-emerald-100"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cert.id)}
                    className="flex items-center justify-center gap-1 px-3 py-2 bg-red-50 text-red-600 rounded-md hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Certificate Preview for Print */}
      {previewCert && (
        <div id="certificate-preview" className="hidden print:block">
          <CertificateTemplate certificate={previewCert} />
        </div>
      )}
    </div>
  );
}

// Certificate Template Component
export function CertificateTemplate({ certificate }: { certificate: Certificate }) {
  const { t } = useLanguage();
  
  return (
    <div className="w-full min-h-screen bg-white p-8 flex items-center justify-center">
      <div className="w-full max-w-4xl border-8 border-emerald-700 p-8 bg-gradient-to-br from-white to-emerald-50">
        {/* Decorative Corner Elements */}
        <div className="relative">
          <div className="absolute top-0 left-0 w-20 h-20 border-t-4 border-l-4 border-amber-500" />
          <div className="absolute top-0 right-0 w-20 h-20 border-t-4 border-r-4 border-amber-500" />
          <div className="absolute bottom-0 left-0 w-20 h-20 border-b-4 border-l-4 border-amber-500" />
          <div className="absolute bottom-0 right-0 w-20 h-20 border-b-4 border-r-4 border-amber-500" />
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          {/* Arabic Header */}
          <div className="mb-4" dir="rtl">
            <h1 className="text-2xl font-bold text-emerald-800 mb-1">الجمهورية الإسلامية الموريتانية</h1>
            <h2 className="text-xl font-semibold text-gray-700 mb-1">وزارة الصحة</h2>
            <h3 className="text-lg font-medium text-emerald-700">البرنامج الوطني للتثقيف الصحي</h3>
          </div>

          <div className="border-t-2 border-b-2 border-amber-500 py-2 my-4">
            {/* French Header */}
            <h1 className="text-xl font-bold text-emerald-800 mb-1">{"République Islamique de Mauritanie"}</h1>
            <h2 className="text-lg font-semibold text-gray-700 mb-1">{"Ministère de la Santé"}</h2>
            <h3 className="text-base font-medium text-emerald-700">{"Programme National d'Éducation pour la Santé"}</h3>
          </div>
        </div>

        {/* Certificate Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg">
            <Award className="h-14 w-14 text-white" />
          </div>
        </div>

        {/* Certificate Title */}
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-emerald-800 mb-2">{certificate.title}</h2>
          <div className="text-lg text-gray-600 mb-4">
            {certificate.certificateType === 'excellence' && 'Certificat d\'Excellence / شهادة التميز'}
            {certificate.certificateType === 'participation' && 'Certificat de Participation / شهادة المشاركة'}
            {certificate.certificateType === 'recognition' && 'Certificat de Reconnaissance / شهادة التقدير'}
          </div>
        </div>

        {/* Recipient */}
        <div className="text-center mb-8">
          <p className="text-lg text-gray-600 mb-2">{t('certifiedTo')}</p>
          <h3 className="text-3xl font-bold text-gray-900 border-b-2 border-amber-500 inline-block pb-2 px-8">
            {certificate.agentName}
          </h3>
        </div>

        {/* Location */}
        <div className="text-center mb-6">
          <p className="text-base text-gray-600">
            {t(certificate.region as any)} - {t(certificate.department as any)}
          </p>
        </div>

        {/* Description */}
        <div className="text-center mb-8 px-12">
          <p className="text-base text-gray-700 leading-relaxed">
            {certificate.description}
          </p>
        </div>

        {/* Custom Text */}
        {certificate.customText && (
          <div className="text-center mb-8 px-12">
            <p className="text-base text-gray-600 italic">
              {certificate.customText}
            </p>
          </div>
        )}

        {/* Date and Signature */}
        <div className="flex justify-between items-end mt-12 px-8">
          <div className="text-center">
            <p className="text-sm text-gray-500 mb-1">{t('issuedDate')}</p>
            <p className="text-base font-medium text-gray-700">{certificate.issuedDate}</p>
          </div>
          
          <div className="text-center">
            <div className="w-40 border-t-2 border-gray-400 pt-2">
              <p className="text-sm text-gray-500">{t('signature')}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-400">
            {"Programme National d'Éducation pour la Santé - Mauritanie"}
          </p>
        </div>
      </div>
    </div>
  );
}
