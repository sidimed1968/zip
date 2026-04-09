import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { ArrowLeft, Edit, Trash2, Star, MapPin, Phone, User, Briefcase, Calendar, MessageCircle } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment } from '../types';

export default function AssessmentView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssessment = async () => {
      if (!id) return;
      
      try {
        const docRef = doc(db, 'assessments', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setAssessment({ id: docSnap.id, ...docSnap.data() } as Assessment);
        } else {
          navigate('/assessments');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `assessments/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchAssessment();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!id || !window.confirm(t('confirmDelete'))) return;
    
    try {
      await deleteDoc(doc(db, 'assessments', id));
      navigate('/assessments');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `assessments/${id}`);
    }
  };

  if (loading) {
    return <div className="p-6 text-center">{t('loading')}</div>;
  }

  if (!assessment) {
    return <div className="p-6 text-center">{t('noAssessments')}</div>;
  }

  const questions = [
    { key: 'q1', label: t('q1'), value: assessment.q1 },
    { key: 'q2', label: t('q2'), value: `1. ${assessment.q2_1}\n2. ${assessment.q2_2}` },
    { key: 'q3', label: t('q3'), value: `1. ${assessment.q3_1}\n2. ${assessment.q3_2}` },
    { key: 'q4', label: t('q4'), value: `1. ${assessment.q4_1}\n2. ${assessment.q4_2}\n3. ${assessment.q4_3}` },
    { key: 'q5', label: t('q5'), value: `1. ${assessment.q5_1}\n2. ${assessment.q5_2}` },
    { key: 'q6', label: t('q6'), value: `1. ${assessment.q6_1}\n2. ${assessment.q6_2}\n3. ${assessment.q6_3}` },
    { key: 'q7', label: t('q7'), value: assessment.q7 },
  ];

  return (
    <div className="p-6" dir={dir}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/assessments')}
            className="flex items-center text-emerald-600 hover:text-emerald-800"
          >
            <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
            {t('allAssessments')}
          </button>
          <div className="flex gap-2">
            <Link
              to={`/ratings/new?assessmentId=${assessment.id}`}
              className="inline-flex items-center px-3 py-2 border border-amber-300 rounded-md text-amber-700 bg-amber-50 hover:bg-amber-100"
            >
              <Star className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
              {t('rate')}
            </Link>
            <Link
              to={`/assessments/edit/${assessment.id}`}
              className="inline-flex items-center px-3 py-2 border border-indigo-300 rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
            >
              <Edit className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
              {t('edit')}
            </Link>
            <button
              onClick={handleDelete}
              className="inline-flex items-center px-3 py-2 border border-red-300 rounded-md text-red-700 bg-red-50 hover:bg-red-100"
            >
              <Trash2 className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
              {t('delete')}
            </button>
          </div>
        </div>

        {/* Agent Info Card */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-8 text-white">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center text-3xl font-bold">
                {assessment.name?.charAt(0) || '?'}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{assessment.name}</h1>
                <p className="text-emerald-100 flex items-center gap-2 mt-1">
                  <MapPin className="h-4 w-4" />
                  {t(assessment.region as any)} - {t(assessment.department as any)}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Phone className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-gray-500">{t('whatsappField')}</p>
                  <p className="font-medium">{assessment.whatsapp}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <User className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-gray-500">{t('educationLevel')}</p>
                  <p className="font-medium">{assessment.educationLevel || '-'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Briefcase className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-gray-500">{t('field')}</p>
                  <p className="font-medium">{assessment.field || '-'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Calendar className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-gray-500">{t('yearsOfService')}</p>
                  <p className="font-medium">{assessment.yearsOfService || '-'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <MessageCircle className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-gray-500">{t('lastCertificate')}</p>
                  <p className="font-medium">{assessment.lastCertificate || '-'}</p>
                </div>
              </div>

              {assessment.createdAt && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-xs text-gray-500">{t('date')}</p>
                    <p className="font-medium">
                      {assessment.createdAt?.toDate 
                        ? format(assessment.createdAt.toDate(), 'yyyy/MM/dd HH:mm') 
                        : '-'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Questions and Responses */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 border-b pb-3 mb-4">
            {t('knowledgeQuestions')}
          </h2>

          <div className="space-y-4">
            {questions.map((q, index) => (
              <div key={q.key} className="border rounded-lg p-4 hover:border-emerald-300 transition-colors">
                <h3 className="font-medium text-gray-900 mb-2">
                  Q{index + 1}: {q.label}
                </h3>
                <div className="bg-gray-50 p-3 rounded-md">
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans">
                    {q.value || '-'}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location */}
        {assessment.location && (
          <div className="mt-6 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">{t('googleMapsLink')}</h2>
            <a 
              href={assessment.location} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline break-all"
            >
              {assessment.location}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
