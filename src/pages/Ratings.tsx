import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { Star, Plus, Trash2, Edit, Eye, MapPin, Award } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Rating, getGradeLabel } from '../types';

export default function Ratings() {
  const { t, dir } = useLanguage();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'ratings'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Rating[];
      setRatings(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'ratings');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      try {
        await deleteDoc(doc(db, 'ratings', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `ratings/${id}`);
      }
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+':
      case 'A':
        return 'bg-emerald-100 text-emerald-800';
      case 'B':
        return 'bg-blue-100 text-blue-800';
      case 'C':
        return 'bg-yellow-100 text-yellow-800';
      case 'D':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-red-100 text-red-800';
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('ratingsTitle')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('ratingsSubtitle')}</p>
        </div>
        <Link
          to="/ratings/new"
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
        >
          <Plus className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
          {t('newRating')}
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loading')}</div>
      ) : ratings.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-lg shadow border border-gray-200">
          <Star className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noRatings')}</h3>
          <p className="mt-1 text-sm text-gray-500">{t('startRating')}</p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('agent')}
                </th>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('location')}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('score')}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('grade')}
                </th>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('date')}
                </th>
                <th className="px-6 py-3 text-end text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {ratings.map((rating) => (
                <tr key={rating.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <span className="text-emerald-700 font-medium">
                          {rating.agentName?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div className={`${dir === 'rtl' ? 'mr-4' : 'ml-4'}`}>
                        <div className="text-sm font-medium text-gray-900">{rating.agentName}</div>
                        <div className="text-sm text-gray-500">{rating.agentWhatsapp}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-500">
                      <MapPin className={`h-4 w-4 text-gray-400 ${dir === 'rtl' ? 'ml-1' : 'mr-1'}`} />
                      {t(rating.region as any)} - {t(rating.department as any)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm font-semibold text-gray-900">
                      {rating.totalScore} / {rating.maxScore}
                    </div>
                    <div className="text-xs text-gray-500">{rating.percentage}%</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getGradeColor(rating.grade)}`}>
                      {rating.grade} - {getGradeLabel(rating.grade)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {rating.createdAt?.toDate ? format(rating.createdAt.toDate(), 'yyyy/MM/dd') : ''}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                    <div className={`flex justify-end gap-2 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
                      <Link
                        to={`/ratings/${rating.id}`}
                        className="text-blue-600 hover:text-blue-900 bg-blue-50 p-1.5 rounded-md"
                        title={t('view')}
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        to={`/ratings/edit/${rating.id}`}
                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-1.5 rounded-md"
                        title={t('edit')}
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                      <Link
                        to={`/certificates/new?ratingId=${rating.id}`}
                        className="text-amber-600 hover:text-amber-900 bg-amber-50 p-1.5 rounded-md"
                        title={t('createCertificate')}
                      >
                        <Award className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(rating.id)}
                        className="text-red-600 hover:text-red-900 bg-red-50 p-1.5 rounded-md"
                        title={t('delete')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
