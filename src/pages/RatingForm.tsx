import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, doc, getDoc, updateDoc, serverTimestamp, getDocs, query } from 'firebase/firestore';
import { Save, ArrowLeft, Star } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment, RATING_CRITERIA, calculateGrade, getGradeLabel } from '../types';

export default function RatingForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const assessmentIdParam = searchParams.get('assessmentId');
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);

  const [formData, setFormData] = useState({
    assessmentId: assessmentIdParam || '',
    agentName: '',
    agentWhatsapp: '',
    region: '',
    department: '',
    q1Score: 0,
    q2Score: 0,
    q3Score: 0,
    q4Score: 0,
    q5Score: 0,
    q6Score: 0,
    q7Score: 0,
    q1Feedback: '',
    q2Feedback: '',
    q3Feedback: '',
    q4Feedback: '',
    q5Feedback: '',
    q6Feedback: '',
    q7Feedback: '',
    comments: '',
    ratedBy: ''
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

        // If editing existing rating
        if (id) {
          const docRef = doc(db, 'ratings', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setFormData({
              assessmentId: data.assessmentId || '',
              agentName: data.agentName || '',
              agentWhatsapp: data.agentWhatsapp || '',
              region: data.region || '',
              department: data.department || '',
              q1Score: data.q1Score || 0,
              q2Score: data.q2Score || 0,
              q3Score: data.q3Score || 0,
              q4Score: data.q4Score || 0,
              q5Score: data.q5Score || 0,
              q6Score: data.q6Score || 0,
              q7Score: data.q7Score || 0,
              q1Feedback: data.q1Feedback || '',
              q2Feedback: data.q2Feedback || '',
              q3Feedback: data.q3Feedback || '',
              q4Feedback: data.q4Feedback || '',
              q5Feedback: data.q5Feedback || '',
              q6Feedback: data.q6Feedback || '',
              q7Feedback: data.q7Feedback || '',
              comments: data.comments || '',
              ratedBy: data.ratedBy || ''
            });

            // Find and set selected assessment
            const assessment = assessmentsData.find(a => a.id === data.assessmentId);
            if (assessment) setSelectedAssessment(assessment);
          }
        } else if (assessmentIdParam) {
          const assessment = assessmentsData.find(a => a.id === assessmentIdParam);
          if (assessment) {
            setSelectedAssessment(assessment);
            setFormData(prev => ({
              ...prev,
              assessmentId: assessment.id,
              agentName: assessment.name,
              agentWhatsapp: assessment.whatsapp,
              region: assessment.region,
              department: assessment.department
            }));
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'assessments');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchData();
  }, [id, assessmentIdParam]);

  const handleAssessmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const assessmentId = e.target.value;
    const assessment = assessments.find(a => a.id === assessmentId);
    
    if (assessment) {
      setSelectedAssessment(assessment);
      setFormData(prev => ({
        ...prev,
        assessmentId: assessment.id,
        agentName: assessment.name,
        agentWhatsapp: assessment.whatsapp,
        region: assessment.region,
        department: assessment.department
      }));
    } else {
      setSelectedAssessment(null);
      setFormData(prev => ({
        ...prev,
        assessmentId: '',
        agentName: '',
        agentWhatsapp: '',
        region: '',
        department: ''
      }));
    }
  };

  const handleScoreChange = (question: string, value: number) => {
    const maxScore = RATING_CRITERIA[question as keyof typeof RATING_CRITERIA]?.maxScore || 0;
    const clampedValue = Math.min(Math.max(0, value), maxScore);
    setFormData(prev => ({
      ...prev,
      [`${question}Score`]: clampedValue
    }));
  };

  const handleFeedbackChange = (question: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [`${question}Feedback`]: value
    }));
  };

  const calculateTotals = () => {
    const totalScore = formData.q1Score + formData.q2Score + formData.q3Score + 
                      formData.q4Score + formData.q5Score + formData.q6Score + formData.q7Score;
    const maxScore = Object.values(RATING_CRITERIA).reduce((sum, q) => sum + q.maxScore, 0);
    const percentage = Math.round((totalScore / maxScore) * 100);
    const grade = calculateGrade(percentage);
    return { totalScore, maxScore, percentage, grade };
  };

  const { totalScore, maxScore, percentage, grade } = calculateTotals();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const totals = calculateTotals();
      const ratingData = {
        ...formData,
        ...totals,
        updatedAt: serverTimestamp()
      };

      if (id) {
        const docRef = doc(db, 'ratings', id);
        await updateDoc(docRef, ratingData);
      } else {
        await addDoc(collection(db, 'ratings'), {
          ...ratingData,
          createdAt: serverTimestamp()
        });
      }
      navigate('/ratings');
    } catch (error) {
      handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, id ? `ratings/${id}` : 'ratings');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <div className="text-center py-10">{t('loading')}</div>;

  return (
    <div className="p-6" dir={dir}>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/ratings')}
            className="flex items-center text-emerald-600 hover:text-emerald-800"
          >
            <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
            {t('backToRatings')}
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {id ? t('editRating') : t('newRating')}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Agent Selection */}
          <div className="bg-white shadow-md rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-4">{t('selectAgent')}</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('assessment')}</label>
                <select 
                  value={formData.assessmentId} 
                  onChange={handleAssessmentChange}
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                >
                  <option value="">{t('selectAssessment')}</option>
                  {assessments.map(a => (
                    <option key={a.id} value={a.id}>{a.name} - {t(a.region as any)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">{t('ratedBy')}</label>
                <input 
                  type="text" 
                  value={formData.ratedBy}
                  onChange={(e) => setFormData(prev => ({ ...prev, ratedBy: e.target.value }))}
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" 
                />
              </div>
            </div>

            {selectedAssessment && (
              <div className="mt-4 p-4 bg-emerald-50 rounded-lg">
                <h3 className="font-medium text-emerald-800 mb-2">{t('agentInfo')}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  <div><span className="text-gray-500">{t('name')}:</span> {selectedAssessment.name}</div>
                  <div><span className="text-gray-500">{t('whatsapp')}:</span> {selectedAssessment.whatsapp}</div>
                  <div><span className="text-gray-500">{t('region')}:</span> {t(selectedAssessment.region as any)}</div>
                  <div><span className="text-gray-500">{t('department')}:</span> {t(selectedAssessment.department as any)}</div>
                </div>
              </div>
            )}
          </div>

          {/* Score Summary Card */}
          <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium opacity-90">{t('totalScore')}</h2>
                <div className="text-4xl font-bold mt-1">{totalScore} / {maxScore}</div>
              </div>
              <div className="text-center">
                <div className="text-lg opacity-90">{t('percentage')}</div>
                <div className="text-3xl font-bold">{percentage}%</div>
              </div>
              <div className="text-center">
                <div className="text-lg opacity-90">{t('grade')}</div>
                <div className="text-3xl font-bold">{grade}</div>
                <div className="text-sm opacity-75">{getGradeLabel(grade)}</div>
              </div>
            </div>
          </div>

          {/* Rating Questions */}
          <div className="bg-white shadow-md rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-4">{t('questionRatings')}</h2>
            
            <div className="space-y-6">
              {Object.entries(RATING_CRITERIA).map(([key, criteria]) => {
                const scoreKey = `${key}Score` as keyof typeof formData;
                const feedbackKey = `${key}Feedback` as keyof typeof formData;
                const currentScore = formData[scoreKey] as number;
                
                return (
                  <div key={key} className="border rounded-lg p-4 hover:border-emerald-300 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-medium text-gray-900">{t(key as any) || criteria.label}</h3>
                        {selectedAssessment && (
                          <div className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                            <span className="font-medium">{t('agentResponse')}:</span>
                            <p className="mt-1">
                              {key === 'q1' && selectedAssessment.q1}
                              {key === 'q2' && `1. ${selectedAssessment.q2_1} | 2. ${selectedAssessment.q2_2}`}
                              {key === 'q3' && `1. ${selectedAssessment.q3_1} | 2. ${selectedAssessment.q3_2}`}
                              {key === 'q4' && `1. ${selectedAssessment.q4_1} | 2. ${selectedAssessment.q4_2} | 3. ${selectedAssessment.q4_3}`}
                              {key === 'q5' && `1. ${selectedAssessment.q5_1} | 2. ${selectedAssessment.q5_2}`}
                              {key === 'q6' && `1. ${selectedAssessment.q6_1} | 2. ${selectedAssessment.q6_2} | 3. ${selectedAssessment.q6_3}`}
                              {key === 'q7' && selectedAssessment.q7}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="text-end">
                        <span className="text-sm text-gray-500">Max: {criteria.maxScore}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Star className="h-5 w-5 text-amber-500" />
                        <input
                          type="number"
                          min="0"
                          max={criteria.maxScore}
                          value={currentScore}
                          onChange={(e) => handleScoreChange(key, parseInt(e.target.value) || 0)}
                          className="w-20 rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-center"
                        />
                        <span className="text-gray-500">/ {criteria.maxScore}</span>
                      </div>
                      
                      <div className="flex-1">
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${(currentScore / criteria.maxScore) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <input
                        type="text"
                        placeholder={t('feedbackPlaceholder')}
                        value={formData[feedbackKey] as string}
                        onChange={(e) => handleFeedbackChange(key, e.target.value)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* General Comments */}
          <div className="bg-white shadow-md rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-4">{t('generalComments')}</h2>
            <textarea
              value={formData.comments}
              onChange={(e) => setFormData(prev => ({ ...prev, comments: e.target.value }))}
              rows={4}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              placeholder={t('commentsPlaceholder')}
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/ratings')}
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
              {loading ? t('saving') : t('saveRating')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
