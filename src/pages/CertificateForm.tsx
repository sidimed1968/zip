import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, doc, getDoc, updateDoc, serverTimestamp, getDocs, query } from 'firebase/firestore';
import { Save, ArrowLeft, Award, Upload, Eye } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment, Rating, Certificate } from '../types';
import { CertificateTemplate } from './Certificates';

const certificateTypes = ['excellence', 'participation', 'recognition'] as const;

export default function CertificateForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const ratingIdParam = searchParams.get('ratingId');
  const assessmentIdParam = searchParams.get('assessmentId');
  const navigate = useNavigate();
  const { t, dir, language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<Omit<Certificate, 'id' | 'createdAt'>>({
    assessmentId: assessmentIdParam || '',
    ratingId: ratingIdParam || '',
    agentName: '',
    region: '',
    department: '',
    certificateType: 'excellence',
    title: language === 'ar' ? 'شهادة تقدير' : 'Certificat de Reconnaissance',
    description: '',
    issuedDate: new Date().toISOString().split('T')[0],
    customText: '',
    logoUrl: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all assessments
        const assessmentsSnapshot = await getDocs(query(collection(db, 'assessments')));
        const assessmentsData = assessmentsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Assessment[];
        setAssessments(assessmentsData);

        // Fetch all ratings
        const ratingsSnapshot = await getDocs(query(collection(db, 'ratings')));
        const ratingsData = ratingsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Rating[];
        setRatings(ratingsData);

        // If editing existing certificate
        if (id) {
          const docRef = doc(db, 'certificates', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setFormData({
              assessmentId: data.assessmentId || '',
              ratingId: data.ratingId || '',
              agentName: data.agentName || '',
              region: data.region || '',
              department: data.department || '',
              certificateType: data.certificateType || 'excellence',
              title: data.title || '',
              description: data.description || '',
              issuedDate: data.issuedDate || new Date().toISOString().split('T')[0],
              customText: data.customText || '',
              logoUrl: data.logoUrl || ''
            });
          }
        } else if (ratingIdParam) {
          // Pre-fill from rating
          const rating = ratingsData.find(r => r.id === ratingIdParam);
          if (rating) {
            setFormData(prev => ({
              ...prev,
              ratingId: rating.id,
              agentName: rating.agentName,
              region: rating.region,
              department: rating.department,
              description: generateDescription(rating)
            }));
          }
        } else if (assessmentIdParam) {
          // Pre-fill from assessment
          const assessment = assessmentsData.find(a => a.id === assessmentIdParam);
          if (assessment) {
            setFormData(prev => ({
              ...prev,
              assessmentId: assessment.id,
              agentName: assessment.name,
              region: assessment.region,
              department: assessment.department
            }));
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'certificates');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchData();
  }, [id, ratingIdParam, assessmentIdParam, language]);

  const generateDescription = (rating: Rating) => {
    if (language === 'ar') {
      return `بناءً على أدائه المتميز في تقييم المعرفة بالاتصال، حيث حصل على ${rating.totalScore}/${rating.maxScore} نقطة (${rating.percentage}%) وتقدير ${rating.grade}.`;
    }
    return `Pour sa performance remarquable dans l'évaluation des connaissances en communication, ayant obtenu ${rating.totalScore}/${rating.maxScore} points (${rating.percentage}%) avec la mention ${rating.grade}.`;
  };

  const handleAssessmentChange = (assessmentId: string) => {
    const assessment = assessments.find(a => a.id === assessmentId);
    if (assessment) {
      setFormData(prev => ({
        ...prev,
        assessmentId: assessment.id,
        agentName: assessment.name,
        region: assessment.region,
        department: assessment.department
      }));
    }
  };

  const handleRatingChange = (ratingId: string) => {
    const rating = ratings.find(r => r.id === ratingId);
    if (rating) {
      setFormData(prev => ({
        ...prev,
        ratingId: rating.id,
        agentName: rating.agentName,
        region: rating.region,
        department: rating.department,
        description: generateDescription(rating)
      }));
    }
  };

  const handleTypeChange = (type: typeof certificateTypes[number]) => {
    const titles = {
      excellence: {
        ar: 'شهادة التميز',
        fr: "Certificat d'Excellence"
      },
      participation: {
        ar: 'شهادة المشاركة',
        fr: 'Certificat de Participation'
      },
      recognition: {
        ar: 'شهادة التقدير',
        fr: 'Certificat de Reconnaissance'
      }
    };

    setFormData(prev => ({
      ...prev,
      certificateType: type,
      title: language === 'ar' ? titles[type].ar : titles[type].fr
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (id) {
        const docRef = doc(db, 'certificates', id);
        await updateDoc(docRef, {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'certificates'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      navigate('/certificates');
    } catch (error) {
      handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, id ? `certificates/${id}` : 'certificates');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <div className="text-center py-10">{t('loading')}</div>;

  const previewCertificate: Certificate = {
    id: 'preview',
    ...formData,
    createdAt: null
  };

  return (
    <div className="p-6" dir={dir}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/certificates')}
            className="flex items-center text-emerald-600 hover:text-emerald-800"
          >
            <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
            {t('backToCertificates')}
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {id ? t('editCertificate') : t('newCertificate')}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Agent Selection */}
            <div className="bg-white shadow-md rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('selectAgent')}</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('fromRating')}</label>
                  <select 
                    value={formData.ratingId || ''} 
                    onChange={(e) => handleRatingChange(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                  >
                    <option value="">{t('selectRating')}</option>
                    {ratings.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.agentName} - {r.grade} ({r.percentage}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-center text-gray-400 text-sm">{t('or')}</div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('fromAssessment')}</label>
                  <select 
                    value={formData.assessmentId || ''} 
                    onChange={(e) => handleAssessmentChange(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                  >
                    <option value="">{t('selectAssessment')}</option>
                    {assessments.map(a => (
                      <option key={a.id} value={a.id}>{a.name} - {t(a.region as any)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('agentNameManual')}</label>
                  <input 
                    type="text" 
                    value={formData.agentName}
                    onChange={(e) => setFormData(prev => ({ ...prev, agentName: e.target.value }))}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Certificate Type */}
            <div className="bg-white shadow-md rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('certificateType')}</h2>
              
              <div className="grid grid-cols-3 gap-3">
                {certificateTypes.map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeChange(type)}
                    className={`p-4 rounded-lg border-2 text-center transition-all ${
                      formData.certificateType === type
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Award className={`h-8 w-8 mx-auto mb-2 ${
                      type === 'excellence' ? 'text-amber-500' :
                      type === 'participation' ? 'text-blue-500' :
                      'text-emerald-500'
                    }`} />
                    <span className="text-sm font-medium">{t(type)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Certificate Content */}
            <div className="bg-white shadow-md rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('certificateContent')}</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('certificateTitle')}</label>
                  <input 
                    type="text" 
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('description')}</label>
                  <textarea 
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('customText')}</label>
                  <textarea 
                    value={formData.customText}
                    onChange={(e) => setFormData(prev => ({ ...prev, customText: e.target.value }))}
                    rows={2}
                    placeholder={t('customTextPlaceholder')}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('issuedDate')}</label>
                  <input 
                    type="date" 
                    value={formData.issuedDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, issuedDate: e.target.value }))}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('customLogo')}</label>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <Upload className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                    {t('uploadLogo')}
                  </button>
                  {formData.logoUrl && (
                    <div className="mt-2">
                      <img src={formData.logoUrl} alt="Logo" className="h-16 object-contain" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <Eye className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {showPreview ? t('hidePreview') : t('showPreview')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/certificates')}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Save className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {loading ? t('saving') : t('saveCertificate')}
              </button>
            </div>
          </form>

          {/* Preview */}
          <div className={`${showPreview ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-gray-100 rounded-lg p-4 sticky top-4">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 text-center">{t('preview')}</h2>
              <div className="transform scale-50 origin-top">
                <CertificateTemplate certificate={previewCertificate} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
