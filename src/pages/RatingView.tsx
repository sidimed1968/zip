import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { ArrowLeft, Edit, Trash2, Award, MapPin, Phone, Star, TrendingUp } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Rating, RATING_CRITERIA, getGradeLabel } from '../types';

export default function RatingView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [rating, setRating] = useState<Rating | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRating = async () => {
      if (!id) return;
      
      try {
        const docRef = doc(db, 'ratings', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setRating({ id: docSnap.id, ...docSnap.data() } as Rating);
        } else {
          navigate('/ratings');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `ratings/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchRating();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!id || !window.confirm(t('confirmDelete'))) return;
    
    try {
      await deleteDoc(doc(db, 'ratings', id));
      navigate('/ratings');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `ratings/${id}`);
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+':
      case 'A':
        return 'from-emerald-500 to-emerald-600';
      case 'B':
        return 'from-blue-500 to-blue-600';
      case 'C':
        return 'from-yellow-500 to-yellow-600';
      case 'D':
        return 'from-orange-500 to-orange-600';
      default:
        return 'from-red-500 to-red-600';
    }
  };

  if (loading) {
    return <div className="p-6 text-center">{t('loading')}</div>;
  }

  if (!rating) {
    return <div className="p-6 text-center">{t('noRatings')}</div>;
  }

  const scores = [
    { key: 'q1', score: rating.q1Score, max: RATING_CRITERIA.q1.maxScore, label: t('q1') },
    { key: 'q2', score: rating.q2Score, max: RATING_CRITERIA.q2.maxScore, label: t('q2') },
    { key: 'q3', score: rating.q3Score, max: RATING_CRITERIA.q3.maxScore, label: t('q3') },
    { key: 'q4', score: rating.q4Score, max: RATING_CRITERIA.q4.maxScore, label: t('q4') },
    { key: 'q5', score: rating.q5Score, max: RATING_CRITERIA.q5.maxScore, label: t('q5') },
    { key: 'q6', score: rating.q6Score, max: RATING_CRITERIA.q6.maxScore, label: t('q6') },
    { key: 'q7', score: rating.q7Score, max: RATING_CRITERIA.q7.maxScore, label: t('q7') },
  ];

  return (
    <div className="p-6" dir={dir}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/ratings')}
            className="flex items-center text-emerald-600 hover:text-emerald-800"
          >
            <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
            {t('backToRatings')}
          </button>
          <div className="flex gap-2">
            <Link
              to={`/certificates/new?ratingId=${rating.id}`}
              className="inline-flex items-center px-3 py-2 border border-amber-300 rounded-md text-amber-700 bg-amber-50 hover:bg-amber-100"
            >
              <Award className={`h-4 w-4 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
              {t('createCertificate')}
            </Link>
            <Link
              to={`/ratings/edit/${rating.id}`}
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

        {/* Score Summary Card */}
        <div className={`bg-gradient-to-r ${getGradeColor(rating.grade)} rounded-lg shadow-lg p-6 text-white mb-6`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold">{rating.agentName?.charAt(0) || '?'}</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold">{rating.agentName}</h1>
                <p className="text-white/80 flex items-center gap-2 mt-1">
                  <MapPin className="h-4 w-4" />
                  {t(rating.region as any)} - {t(rating.department as any)}
                </p>
                <p className="text-white/80 flex items-center gap-2 mt-1">
                  <Phone className="h-4 w-4" />
                  {rating.agentWhatsapp}
                </p>
              </div>
            </div>

            <div className="text-end">
              <div className="text-5xl font-bold">{rating.grade}</div>
              <div className="text-lg text-white/90">{getGradeLabel(rating.grade)}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/20">
            <div className="text-center">
              <div className="text-3xl font-bold">{rating.totalScore}</div>
              <div className="text-white/80 text-sm">{t('totalScore')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{rating.maxScore}</div>
              <div className="text-white/80 text-sm">Max Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{rating.percentage}%</div>
              <div className="text-white/80 text-sm">{t('percentage')}</div>
            </div>
          </div>
        </div>

        {/* Detailed Scores */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 border-b pb-3 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            {t('questionRatings')}
          </h2>

          <div className="space-y-4">
            {scores.map((s, index) => {
              const percentage = (s.score / s.max) * 100;
              return (
                <div key={s.key} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">
                      Q{index + 1}: {s.label}
                    </h3>
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-amber-500" />
                      <span className="font-bold text-gray-900">{s.score}</span>
                      <span className="text-gray-400">/ {s.max}</span>
                    </div>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        percentage >= 80 ? 'bg-emerald-500' :
                        percentage >= 60 ? 'bg-blue-500' :
                        percentage >= 40 ? 'bg-yellow-500' :
                        'bg-red-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="text-end mt-1 text-sm text-gray-500">
                    {Math.round(percentage)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Comments */}
        {rating.comments && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">{t('generalComments')}</h2>
            <p className="text-gray-700 whitespace-pre-wrap">{rating.comments}</p>
          </div>
        )}

        {/* Meta Info */}
        <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-500">
          <div className="flex flex-wrap gap-4">
            <div>
              <span className="font-medium">{t('ratedBy')}:</span> {rating.ratedBy || '-'}
            </div>
            <div>
              <span className="font-medium">{t('date')}:</span>{' '}
              {rating.createdAt?.toDate 
                ? format(rating.createdAt.toDate(), 'yyyy/MM/dd HH:mm') 
                : '-'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
