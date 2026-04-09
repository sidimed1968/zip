import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Save, ArrowLeft, MapPin } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

const regions = ['nouakchottNord', 'nouakchottOuest', 'nouakchottSud'];
const departmentsByRegion: Record<string, string[]> = {
  nouakchottNord: ['darNaim', 'teyarett', 'toujouonine'],
  nouakchottOuest: ['ksar', 'sebkha', 'tevraghZeina'],
  nouakchottSud: ['arafat', 'elMina', 'riyad']
};

export default function AssessmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!!id);
  const [formData, setFormData] = useState({
    region: '',
    department: '',
    name: '',
    whatsapp: '',
    educationLevel: '',
    lastCertificate: '',
    field: '',
    yearsOfService: '',
    location: '',
    q1: '',
    q2_1: '',
    q2_2: '',
    q3_1: '',
    q3_2: '',
    q4_1: '',
    q4_2: '',
    q4_3: '',
    q5_1: '',
    q5_2: '',
    q6_1: '',
    q6_2: '',
    q6_3: '',
    q7: ''
  });

  useEffect(() => {
    if (id) {
      const fetchAssessment = async () => {
        try {
          const docRef = doc(db, 'assessments', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setFormData(docSnap.data() as any);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `assessments/${id}`);
        } finally {
          setInitialLoading(false);
        }
      };
      fetchAssessment();
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData({ ...formData, region: e.target.value, department: '' });
  };

  const handleLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData({
            ...formData,
            location: `${position.coords.latitude}, ${position.coords.longitude}`
          });
        },
        (error) => {
          console.error("Error getting location: ", error);
          alert(t('locationError'));
        }
      );
    } else {
      alert(t('locationNotSupported'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (id) {
        const docRef = doc(db, 'assessments', id);
        await updateDoc(docRef, {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'assessments'), {
          ...formData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      navigate('/assessments');
    } catch (error) {
      handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, id ? `assessments/${id}` : 'assessments');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <div className="text-center py-10">{t('loading')}</div>;

  return (
    <div className="p-6" dir={dir}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/assessments')}
            className="flex items-center text-emerald-600 hover:text-emerald-800"
          >
            <ArrowLeft className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2 rotate-180' : 'mr-2'}`} />
            {t('backToDashboard')}
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {id ? t('editAssessment') : t('newAssessment')}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6 space-y-6">
          {/* Personal Info Section */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">{t('personalInfo')}</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('region')}</label>
                <select name="region" value={formData.region} onChange={handleRegionChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white">
                  <option value="">{t('selectRegion')}</option>
                  {regions.map(r => (
                    <option key={r} value={r}>{t(r as any)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('department')}</label>
                <select name="department" value={formData.department} onChange={handleChange} required disabled={!formData.region} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white disabled:bg-gray-100 disabled:text-gray-500">
                  <option value="">{t('selectDepartment')}</option>
                  {formData.region && departmentsByRegion[formData.region]?.map(d => (
                    <option key={d} value={d}>{t(d as any)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('name')}</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('whatsappField')}</label>
                <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('educationLevel')}</label>
                <input type="text" name="educationLevel" value={formData.educationLevel} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('lastCertificate')}</label>
                <input type="text" name="lastCertificate" value={formData.lastCertificate} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('field')}</label>
                <input type="text" name="field" value={formData.field} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('yearsOfService')}</label>
                <input type="number" name="yearsOfService" value={formData.yearsOfService} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">{t('myLocation')}</label>
              <div className="mt-1 flex rounded-md shadow-sm">
                <input type="text" name="location" value={formData.location} onChange={handleChange} className={`flex-1 min-w-0 block w-full px-3 py-2 focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm border-gray-300 ${dir === 'rtl' ? 'rounded-l-md' : 'rounded-r-md rounded-l-none'}`} placeholder={t('googleMapsLink')} />
                <button type="button" onClick={handleLocation} className={`inline-flex items-center px-3 py-2 border border-gray-300 bg-gray-50 text-gray-500 text-sm hover:bg-gray-100 ${dir === 'rtl' ? 'rounded-r-md border-l-0' : 'rounded-l-md border-r-0'}`}>
                  <MapPin className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Knowledge Assessment Section */}
          <div className="space-y-6 pt-6 border-t">
            <h2 className="text-xl font-semibold text-gray-800">{t('knowledgeQuestions')}</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">1. {t('q1')}</label>
              <textarea name="q1" value={formData.q1} onChange={handleChange} rows={3} className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 mt-1 block w-full sm:text-sm border border-gray-300 rounded-md" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">2. {t('q2')}</label>
              <div className="space-y-2">
                <input type="text" name="q2_1" value={formData.q2_1} onChange={handleChange} placeholder="1." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q2_2" value={formData.q2_2} onChange={handleChange} placeholder="2." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">3. {t('q3')}</label>
              <div className="space-y-2">
                <input type="text" name="q3_1" value={formData.q3_1} onChange={handleChange} placeholder="1." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q3_2" value={formData.q3_2} onChange={handleChange} placeholder="2." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">4. {t('q4')}</label>
              <div className="space-y-2">
                <input type="text" name="q4_1" value={formData.q4_1} onChange={handleChange} placeholder="1." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q4_2" value={formData.q4_2} onChange={handleChange} placeholder="2." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q4_3" value={formData.q4_3} onChange={handleChange} placeholder="3." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">5. {t('q5')}</label>
              <div className="space-y-2">
                <input type="text" name="q5_1" value={formData.q5_1} onChange={handleChange} placeholder="1." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q5_2" value={formData.q5_2} onChange={handleChange} placeholder="2." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">6. {t('q6')}</label>
              <div className="space-y-2">
                <input type="text" name="q6_1" value={formData.q6_1} onChange={handleChange} placeholder="1." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q6_2" value={formData.q6_2} onChange={handleChange} placeholder="2." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
                <input type="text" name="q6_3" value={formData.q6_3} onChange={handleChange} placeholder="3." className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 rounded-md" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">7. {t('q7')}</label>
              <textarea name="q7" value={formData.q7} onChange={handleChange} rows={3} className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 mt-1 block w-full sm:text-sm border border-gray-300 rounded-md" />
            </div>
          </div>

          <div className="pt-5">
            <div className={`flex justify-end gap-3 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
              <button
                type="button"
                onClick={() => navigate('/assessments')}
                className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Save className={`h-5 w-5 ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} />
                {loading ? t('saving') : t('saveAssessment')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
