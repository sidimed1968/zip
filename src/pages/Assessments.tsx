import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { FileText, Plus, Trash2, Edit, MapPin, Star, Eye } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment } from '../types';

export default function Assessments() {
  const { t, dir } = useLanguage();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegion, setFilterRegion] = useState('');

  const regions = ['nouakchottNord', 'nouakchottOuest', 'nouakchottSud'];

  useEffect(() => {
    const q = query(collection(db, 'assessments'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Assessment[];
      setAssessments(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'assessments');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      try {
        await deleteDoc(doc(db, 'assessments', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `assessments/${id}`);
      }
    }
  };

  const filteredAssessments = assessments.filter(a => {
    const matchesSearch = a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         a.whatsapp.includes(searchTerm);
    const matchesRegion = !filterRegion || a.region === filterRegion;
    return matchesSearch && matchesRegion;
  });

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('allAssessments')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('assessmentsSubtitle')}</p>
        </div>
        <Link
          to="/assessments/new"
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
          {t('newAssessment')}
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('search')}</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('filterByRegion')}</label>
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
            >
              <option value="">{t('allRegions')}</option>
              {regions.map(r => (
                <option key={r} value={r}>{t(r as any)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loading')}</div>
      ) : filteredAssessments.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-lg shadow border border-gray-200">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noAssessments')}</h3>
          <p className="mt-1 text-sm text-gray-500">{t('startCreating')}</p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('agent')}
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('location')}
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('whatsapp')}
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
                {filteredAssessments.map((assessment) => (
                  <tr key={assessment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                          <span className="text-emerald-700 font-medium">
                            {assessment.name?.charAt(0) || '?'}
                          </span>
                        </div>
                        <div className={`${dir === 'rtl' ? 'mr-4' : 'ml-4'}`}>
                          <div className="text-sm font-medium text-gray-900">{assessment.name}</div>
                          <div className="text-sm text-gray-500">{assessment.field || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className={`h-4 w-4 text-gray-400 ${dir === 'rtl' ? 'ml-1' : 'mr-1'}`} />
                        {t(assessment.region as any)} - {t(assessment.department as any)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {assessment.whatsapp}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {assessment.createdAt?.toDate ? format(assessment.createdAt.toDate(), 'yyyy/MM/dd') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                      <div className={`flex justify-end gap-2 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
                        <Link
                          to={`/assessments/${assessment.id}`}
                          className="text-blue-600 hover:text-blue-900 bg-blue-50 p-1.5 rounded-md"
                          title={t('view')}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/assessments/edit/${assessment.id}`}
                          className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-1.5 rounded-md"
                          title={t('edit')}
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/ratings/new?assessmentId=${assessment.id}`}
                          className="text-amber-600 hover:text-amber-900 bg-amber-50 p-1.5 rounded-md"
                          title={t('rate')}
                        >
                          <Star className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(assessment.id)}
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
        </div>
      )}

      {/* Summary */}
      <div className="mt-4 text-sm text-gray-500">
        {t('showing')} {filteredAssessments.length} {t('of')} {assessments.length} {t('assessments').toLowerCase()}
      </div>
    </div>
  );
}
