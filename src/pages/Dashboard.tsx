import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { format } from 'date-fns';
import { FileText, Plus, Trash2, Edit, MapPin } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

interface Assessment {
  id: string;
  name: string;
  region: string;
  department: string;
  field: string;
  createdAt: any;
}

export default function Dashboard() {
  const { t, language, toggleLanguage, dir } = useLanguage();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'assessments'));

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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-emerald-50 border-b border-emerald-100 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-emerald-800 font-medium text-sm sm:text-base">
            {t('headerTitle5')}
          </h2>
        </div>
      </div>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">
              {t('allAssessments')}
            </h1>
            <Link
              to="/assessment/new"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
            >
              <Plus className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 -mr-1' : 'mr-2 -ml-1'}`} />
              {t('newAssessment')}
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-10">{t('loading')}</div>
          ) : assessments.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-lg shadow border border-gray-200">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noAssessments')}</h3>
              <p className="mt-1 text-sm text-gray-500">{t('startCreating')}</p>
            </div>
          ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <ul className="divide-y divide-gray-200">
                {assessments.map((assessment) => (
                  <li key={assessment.id}>
                    <div className="px-4 py-4 sm:px-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <p className="text-sm font-medium text-emerald-600 truncate">
                            {assessment.name}
                          </p>
                          <div className="mt-2 flex items-center text-sm text-gray-500">
                            <MapPin className={`flex-shrink-0 h-4 w-4 text-gray-400 ${dir === 'rtl' ? 'ml-1.5' : 'mr-1.5'}`} />
                            <p>
                              {t(assessment.region as any)} - {t(assessment.department as any)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className={`flex space-x-2 mb-2 ${dir === 'rtl' ? 'space-x-reverse' : ''}`}>
                            <Link
                              to={`/assessment/${assessment.id}`}
                              className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-1.5 rounded-md"
                              title={t('edit')}
                            >
                              <Edit className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => handleDelete(assessment.id)}
                              className="text-red-600 hover:text-red-900 bg-red-50 p-1.5 rounded-md"
                              title={t('delete')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="text-xs text-gray-500">
                            {assessment.createdAt?.toDate ? format(assessment.createdAt.toDate(), 'yyyy/MM/dd HH:mm') : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
