import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { format } from 'date-fns';
import { 
  ClipboardList, 
  Star, 
  Award, 
  MessageCircle, 
  TrendingUp, 
  Users, 
  MapPin,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment, Rating, Certificate, getGradeLabel } from '../types';

export default function DashboardHome() {
  const { t, dir } = useLanguage();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAssessments = onSnapshot(
      query(collection(db, 'assessments'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setAssessments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Assessment[]);
      }
    );

    const unsubscribeRatings = onSnapshot(
      query(collection(db, 'ratings'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setRatings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Rating[]);
      }
    );

    const unsubscribeCertificates = onSnapshot(
      query(collection(db, 'certificates'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setCertificates(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Certificate[]);
        setLoading(false);
      }
    );

    return () => {
      unsubscribeAssessments();
      unsubscribeRatings();
      unsubscribeCertificates();
    };
  }, []);

  // Calculate stats
  const stats = {
    totalAssessments: assessments.length,
    totalRatings: ratings.length,
    totalCertificates: certificates.length,
    averageScore: ratings.length > 0 
      ? Math.round(ratings.reduce((sum, r) => sum + r.percentage, 0) / ratings.length) 
      : 0,
    excellentCount: ratings.filter(r => r.grade === 'A+' || r.grade === 'A').length,
    byRegion: {
      nouakchottNord: assessments.filter(a => a.region === 'nouakchottNord').length,
      nouakchottOuest: assessments.filter(a => a.region === 'nouakchottOuest').length,
      nouakchottSud: assessments.filter(a => a.region === 'nouakchottSud').length,
    }
  };

  const recentAssessments = assessments.slice(0, 5);
  const topRatings = [...ratings].sort((a, b) => b.percentage - a.percentage).slice(0, 5);

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  if (loading) {
    return <div className="p-6 text-center">{t('loading')}</div>;
  }

  return (
    <div className="p-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg p-6 mb-6 text-white">
        <h1 className="text-2xl font-bold mb-2">{t('welcomeTitle')}</h1>
        <p className="opacity-90">{t('welcomeSubtitle')}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Link to="/assessments" className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">{t('totalAssessments')}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalAssessments}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
              <ClipboardList className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
        </Link>

        <Link to="/ratings" className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">{t('totalRatings')}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalRatings}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
              <Star className="h-6 w-6 text-amber-600" />
            </div>
          </div>
        </Link>

        <Link to="/certificates" className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">{t('totalCertificates')}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalCertificates}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <Award className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </Link>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">{t('averageScore')}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.averageScore}%</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Distribution by Region */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          {t('distributionByRegion')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(stats.byRegion).map(([region, count]) => (
            <div key={region} className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">{t(region as any)}</span>
                <span className="text-lg font-bold text-emerald-600">{count}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{ width: `${stats.totalAssessments > 0 ? (count / stats.totalAssessments) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Assessments */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">{t('recentAssessments')}</h2>
            <Link to="/assessments" className="text-sm text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              {t('viewAll')}
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
          
          {recentAssessments.length === 0 ? (
            <p className="text-gray-500 text-center py-4">{t('noAssessments')}</p>
          ) : (
            <div className="space-y-3">
              {recentAssessments.map(assessment => (
                <Link 
                  key={assessment.id}
                  to={`/assessments/${assessment.id}`}
                  className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                        <span className="text-emerald-700 text-sm font-medium">
                          {assessment.name?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{assessment.name}</p>
                        <p className="text-xs text-gray-500">{t(assessment.region as any)}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">
                      {assessment.createdAt?.toDate 
                        ? format(assessment.createdAt.toDate(), 'MM/dd') 
                        : '-'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top Performers */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">{t('topPerformers')}</h2>
            <Link to="/ratings" className="text-sm text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              {t('viewAll')}
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
          
          {topRatings.length === 0 ? (
            <p className="text-gray-500 text-center py-4">{t('noRatings')}</p>
          ) : (
            <div className="space-y-3">
              {topRatings.map((rating, index) => (
                <div 
                  key={rating.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-white ${
                      index === 0 ? 'bg-amber-500' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-amber-700' :
                      'bg-gray-300'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{rating.agentName}</p>
                      <p className="text-xs text-gray-500">{t(rating.region as any)}</p>
                    </div>
                  </div>
                  <div className="text-end">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                      rating.grade === 'A+' || rating.grade === 'A' ? 'bg-emerald-100 text-emerald-800' :
                      rating.grade === 'B' ? 'bg-blue-100 text-blue-800' :
                      rating.grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {rating.grade} ({rating.percentage}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('quickActions')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            to="/assessments/new"
            className="flex flex-col items-center p-4 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
          >
            <ClipboardList className="h-8 w-8 text-emerald-600 mb-2" />
            <span className="text-sm font-medium text-emerald-800">{t('newAssessment')}</span>
          </Link>
          <Link
            to="/ratings/new"
            className="flex flex-col items-center p-4 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors"
          >
            <Star className="h-8 w-8 text-amber-600 mb-2" />
            <span className="text-sm font-medium text-amber-800">{t('newRating')}</span>
          </Link>
          <Link
            to="/certificates/new"
            className="flex flex-col items-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Award className="h-8 w-8 text-blue-600 mb-2" />
            <span className="text-sm font-medium text-blue-800">{t('newCertificate')}</span>
          </Link>
          <Link
            to="/whatsapp"
            className="flex flex-col items-center p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
          >
            <MessageCircle className="h-8 w-8 text-green-600 mb-2" />
            <span className="text-sm font-medium text-green-800">{t('sendMessage')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
