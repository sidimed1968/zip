import React, { useState, useEffect, useRef } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, addDoc, serverTimestamp, query, deleteDoc, doc, onSnapshot, orderBy } from 'firebase/firestore';
import { FileSpreadsheet, Upload, Download, FileText, Trash2, CheckCircle, AlertCircle, RefreshCw, Database } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment, Rating, Certificate } from '../types';
import * as XLSX from 'xlsx';

type DataType = 'assessments' | 'ratings' | 'certificates';

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export default function ImportExport() {
  const { t, dir } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [selectedType, setSelectedType] = useState<DataType>('assessments');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setError(null);
    
    // Use onSnapshot for real-time updates with better error handling
    const unsubscribeAssessments = onSnapshot(
      query(collection(db, 'assessments'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setAssessments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Assessment[]);
      },
      (err) => {
        console.error('Assessments fetch error:', err);
        setError(t('permissionError'));
      }
    );

    const unsubscribeRatings = onSnapshot(
      query(collection(db, 'ratings'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setRatings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Rating[]);
      },
      (err) => {
        console.error('Ratings fetch error:', err);
      }
    );

    const unsubscribeCertificates = onSnapshot(
      query(collection(db, 'certificates'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setCertificates(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Certificate[]);
      },
      (err) => {
        console.error('Certificates fetch error:', err);
      }
    );

    return () => {
      unsubscribeAssessments();
      unsubscribeRatings();
      unsubscribeCertificates();
    };
  }, [t]);

  const getDataCount = (type: DataType) => {
    switch (type) {
      case 'assessments':
        return assessments.length;
      case 'ratings':
        return ratings.length;
      case 'certificates':
        return certificates.length;
    }
  };

  const exportToExcel = (type: DataType) => {
    let data: any[] = [];
    let filename = '';

    switch (type) {
      case 'assessments':
        data = assessments.map(a => ({
          'ID': a.id,
          'Nom / الاسم': a.name,
          'WhatsApp': a.whatsapp,
          'Region / الولاية': a.region,
          'Departement / المقاطعة': a.department,
          'Niveau Education / المستوى الدراسي': a.educationLevel,
          'Dernier Certificat / آخر شهادة': a.lastCertificate,
          'Domaine / المجال': a.field,
          'Annees Service / سنوات الخدمة': a.yearsOfService,
          'Location': a.location,
          'Q1': a.q1,
          'Q2_1': a.q2_1,
          'Q2_2': a.q2_2,
          'Q3_1': a.q3_1,
          'Q3_2': a.q3_2,
          'Q4_1': a.q4_1,
          'Q4_2': a.q4_2,
          'Q4_3': a.q4_3,
          'Q5_1': a.q5_1,
          'Q5_2': a.q5_2,
          'Q6_1': a.q6_1,
          'Q6_2': a.q6_2,
          'Q6_3': a.q6_3,
          'Q7': a.q7,
          'Date Creation': a.createdAt?.toDate?.()?.toISOString() || ''
        }));
        filename = 'evaluations_pnes';
        break;

      case 'ratings':
        data = ratings.map(r => ({
          'ID': r.id,
          'ID Evaluation': r.assessmentId,
          'Nom Agent / اسم العامل': r.agentName,
          'WhatsApp': r.agentWhatsapp,
          'Region / الولاية': r.region,
          'Departement / المقاطعة': r.department,
          'Q1 Score': r.q1Score,
          'Q2 Score': r.q2Score,
          'Q3 Score': r.q3Score,
          'Q4 Score': r.q4Score,
          'Q5 Score': r.q5Score,
          'Q6 Score': r.q6Score,
          'Q7 Score': r.q7Score,
          'Total Score': r.totalScore,
          'Max Score': r.maxScore,
          'Pourcentage %': r.percentage,
          'Note / التقدير': r.grade,
          'Commentaires': r.comments,
          'Note par': r.ratedBy,
          'Date Creation': r.createdAt?.toDate?.()?.toISOString() || ''
        }));
        filename = 'notations_pnes';
        break;

      case 'certificates':
        data = certificates.map(c => ({
          'ID': c.id,
          'Nom Agent / اسم العامل': c.agentName,
          'Region / الولاية': c.region,
          'Departement / المقاطعة': c.department,
          'Type Certificat': c.certificateType,
          'Titre': c.title,
          'Description': c.description,
          'Texte Personnalise': c.customText,
          'Date Emission': c.issuedDate,
          'Date Creation': c.createdAt?.toDate?.()?.toISOString() || ''
        }));
        filename = 'certificats_pnes';
        break;
    }

    if (data.length === 0) {
      setError(t('noDataToExport'));
      return;
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type);

    // Auto-size columns
    const colWidths = data.length > 0 
      ? Object.keys(data[0]).map(key => ({
          wch: Math.max(key.length, ...data.map(row => String(row[key] || '').length))
        }))
      : [];
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportAllToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Assessments sheet
    const assessmentsData = assessments.map(a => ({
      'ID': a.id,
      'Nom': a.name,
      'WhatsApp': a.whatsapp,
      'Region': a.region,
      'Departement': a.department,
      'Q1': a.q1,
      'Q2_1': a.q2_1,
      'Q2_2': a.q2_2,
      'Q3_1': a.q3_1,
      'Q3_2': a.q3_2,
      'Q4_1': a.q4_1,
      'Q4_2': a.q4_2,
      'Q4_3': a.q4_3,
      'Q5_1': a.q5_1,
      'Q5_2': a.q5_2,
      'Q6_1': a.q6_1,
      'Q6_2': a.q6_2,
      'Q6_3': a.q6_3,
      'Q7': a.q7
    }));
    if (assessmentsData.length > 0) {
      const wsAssessments = XLSX.utils.json_to_sheet(assessmentsData);
      XLSX.utils.book_append_sheet(wb, wsAssessments, 'Evaluations');
    }

    // Ratings sheet
    const ratingsData = ratings.map(r => ({
      'ID': r.id,
      'Nom Agent': r.agentName,
      'Q1': r.q1Score,
      'Q2': r.q2Score,
      'Q3': r.q3Score,
      'Q4': r.q4Score,
      'Q5': r.q5Score,
      'Q6': r.q6Score,
      'Q7': r.q7Score,
      'Total': r.totalScore,
      'Pourcentage': r.percentage,
      'Note': r.grade
    }));
    if (ratingsData.length > 0) {
      const wsRatings = XLSX.utils.json_to_sheet(ratingsData);
      XLSX.utils.book_append_sheet(wb, wsRatings, 'Notations');
    }

    // Certificates sheet
    const certificatesData = certificates.map(c => ({
      'ID': c.id,
      'Nom Agent': c.agentName,
      'Type': c.certificateType,
      'Titre': c.title,
      'Date': c.issuedDate
    }));
    if (certificatesData.length > 0) {
      const wsCertificates = XLSX.utils.json_to_sheet(certificatesData);
      XLSX.utils.book_append_sheet(wb, wsCertificates, 'Certificats');
    }

    if (wb.SheetNames.length === 0) {
      setError(t('noDataToExport'));
      return;
    }

    XLSX.writeFile(wb, `pnes_export_complet_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const downloadTemplate = (type: DataType) => {
    let template: any[] = [];
    let filename = '';

    switch (type) {
      case 'assessments':
        template = [{
          'Nom': 'Exemple Nom',
          'WhatsApp': '22212345678',
          'Region': 'nouakchottNord',
          'Departement': 'darNaim',
          'Niveau Education': 'Baccalaureat',
          'Dernier Certificat': 'Licence',
          'Domaine': 'Sante',
          'Annees Service': '5',
          'Q1': '',
          'Q2_1': '',
          'Q2_2': '',
          'Q3_1': '',
          'Q3_2': '',
          'Q4_1': '',
          'Q4_2': '',
          'Q4_3': '',
          'Q5_1': '',
          'Q5_2': '',
          'Q6_1': '',
          'Q6_2': '',
          'Q6_3': '',
          'Q7': ''
        }];
        filename = 'template_evaluations';
        break;

      case 'ratings':
        template = [{
          'ID Evaluation': 'assessment_id_here',
          'Nom Agent': 'Exemple Nom',
          'WhatsApp': '22212345678',
          'Region': 'nouakchottNord',
          'Departement': 'darNaim',
          'Q1 Score': '15',
          'Q2 Score': '12',
          'Q3 Score': '10',
          'Q4 Score': '12',
          'Q5 Score': '8',
          'Q6 Score': '12',
          'Q7 Score': '8',
          'Commentaires': '',
          'Note par': 'Superviseur'
        }];
        filename = 'template_notations';
        break;

      case 'certificates':
        template = [{
          'Nom Agent': 'Exemple Nom',
          'Region': 'nouakchottNord',
          'Departement': 'darNaim',
          'Type Certificat': 'excellence',
          'Titre': 'Certificat Excellence',
          'Description': 'Pour performance exceptionnelle',
          'Texte Personnalise': '',
          'Date Emission': '2024-01-15'
        }];
        filename = 'template_certificats';
        break;
    }

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type);
    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setImportResult(null);
    setError(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [t('emptyFile')]
        });
        return;
      }

      const result: ImportResult = { success: 0, failed: 0, errors: [] };

      for (const row of jsonData as any[]) {
        try {
          let docData: any = {};

          switch (selectedType) {
            case 'assessments':
              docData = {
                name: row['Nom'] || row['name'] || '',
                whatsapp: String(row['WhatsApp'] || row['whatsapp'] || ''),
                region: row['Region'] || row['region'] || '',
                department: row['Departement'] || row['department'] || '',
                educationLevel: row['Niveau Education'] || row['educationLevel'] || '',
                lastCertificate: row['Dernier Certificat'] || row['lastCertificate'] || '',
                field: row['Domaine'] || row['field'] || '',
                yearsOfService: String(row['Annees Service'] || row['yearsOfService'] || ''),
                location: row['Location'] || row['location'] || '',
                q1: row['Q1'] || row['q1'] || '',
                q2_1: row['Q2_1'] || row['q2_1'] || '',
                q2_2: row['Q2_2'] || row['q2_2'] || '',
                q3_1: row['Q3_1'] || row['q3_1'] || '',
                q3_2: row['Q3_2'] || row['q3_2'] || '',
                q4_1: row['Q4_1'] || row['q4_1'] || '',
                q4_2: row['Q4_2'] || row['q4_2'] || '',
                q4_3: row['Q4_3'] || row['q4_3'] || '',
                q5_1: row['Q5_1'] || row['q5_1'] || '',
                q5_2: row['Q5_2'] || row['q5_2'] || '',
                q6_1: row['Q6_1'] || row['q6_1'] || '',
                q6_2: row['Q6_2'] || row['q6_2'] || '',
                q6_3: row['Q6_3'] || row['q6_3'] || '',
                q7: row['Q7'] || row['q7'] || '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
              };
              
              // Validate required fields
              if (!docData.name) {
                throw new Error(t('nameRequired'));
              }
              break;

            case 'ratings':
              const q1Score = parseInt(row['Q1 Score'] || row['q1Score']) || 0;
              const q2Score = parseInt(row['Q2 Score'] || row['q2Score']) || 0;
              const q3Score = parseInt(row['Q3 Score'] || row['q3Score']) || 0;
              const q4Score = parseInt(row['Q4 Score'] || row['q4Score']) || 0;
              const q5Score = parseInt(row['Q5 Score'] || row['q5Score']) || 0;
              const q6Score = parseInt(row['Q6 Score'] || row['q6Score']) || 0;
              const q7Score = parseInt(row['Q7 Score'] || row['q7Score']) || 0;
              const totalScore = q1Score + q2Score + q3Score + q4Score + q5Score + q6Score + q7Score;
              const maxScore = 100;
              const percentage = Math.round((totalScore / maxScore) * 100);

              docData = {
                assessmentId: row['ID Evaluation'] || row['assessmentId'] || '',
                agentName: row['Nom Agent'] || row['agentName'] || '',
                agentWhatsapp: String(row['WhatsApp'] || row['agentWhatsapp'] || ''),
                region: row['Region'] || row['region'] || '',
                department: row['Departement'] || row['department'] || '',
                q1Score,
                q2Score,
                q3Score,
                q4Score,
                q5Score,
                q6Score,
                q7Score,
                totalScore,
                maxScore,
                percentage,
                grade: percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F',
                comments: row['Commentaires'] || row['comments'] || '',
                ratedBy: row['Note par'] || row['ratedBy'] || '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
              };
              
              if (!docData.agentName) {
                throw new Error(t('agentNameRequired'));
              }
              break;

            case 'certificates':
              docData = {
                agentName: row['Nom Agent'] || row['agentName'] || '',
                region: row['Region'] || row['region'] || '',
                department: row['Departement'] || row['department'] || '',
                certificateType: row['Type Certificat'] || row['certificateType'] || 'participation',
                title: row['Titre'] || row['title'] || '',
                description: row['Description'] || row['description'] || '',
                customText: row['Texte Personnalise'] || row['customText'] || '',
                issuedDate: row['Date Emission'] || row['issuedDate'] || new Date().toISOString().split('T')[0],
                createdAt: serverTimestamp()
              };
              
              if (!docData.agentName) {
                throw new Error(t('agentNameRequired'));
              }
              break;
          }

          await addDoc(collection(db, selectedType), docData);
          result.success++;
        } catch (error) {
          result.failed++;
          const errorMsg = error instanceof Error ? error.message : String(error);
          if (!result.errors.includes(errorMsg)) {
            result.errors.push(errorMsg);
          }
        }
      }

      setImportResult(result);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      setImportResult({
        success: 0,
        failed: 1,
        errors: [errorMsg]
      });
    } finally {
      setLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteAll = async (type: DataType) => {
    if (!window.confirm(t('confirmDeleteAll'))) return;

    setLoading(true);
    setError(null);
    try {
      const snapshot = await getDocs(collection(db, type));
      const deletePromises = snapshot.docs.map(d => deleteDoc(doc(db, type, d.id)));
      await Promise.all(deletePromises);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOne = async (type: DataType, id: string) => {
    if (!window.confirm(t('confirmDelete'))) return;

    try {
      await deleteDoc(doc(db, type, id));
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      setError(errorMsg);
    }
  };

  const getCurrentData = () => {
    switch (selectedType) {
      case 'assessments':
        return assessments;
      case 'ratings':
        return ratings;
      case 'certificates':
        return certificates;
      default:
        return [];
    }
  };

  return (
    <div className="p-6" dir={dir}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('importExportTitle')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('importExportSubtitle')}</p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-700 text-sm">{error}</p>
            <p className="text-red-500 text-xs mt-1">{t('checkFirebasePermissions')}</p>
          </div>
          <button 
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-600"
          >
            &times;
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {(['assessments', 'ratings', 'certificates'] as DataType[]).map(type => (
          <div
            key={type}
            onClick={() => setSelectedType(type)}
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
              selectedType === type
                ? 'border-emerald-500 bg-emerald-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{t(type)}</h3>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{getDataCount(type)}</p>
              </div>
              <FileText className={`h-10 w-10 ${selectedType === type ? 'text-emerald-500' : 'text-gray-300'}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Section */}
        <div className="bg-white shadow-md rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Download className="h-5 w-5 text-emerald-600" />
            {t('export')}
          </h2>

          <div className="space-y-4">
            <button
              onClick={() => exportToExcel(selectedType)}
              disabled={loading || getDataCount(selectedType) === 0}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 border border-emerald-300 rounded-md text-emerald-700 bg-emerald-50 hover:bg-emerald-100 ${
                (loading || getDataCount(selectedType) === 0) ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <FileSpreadsheet className="h-5 w-5" />
              {t('exportSelected')} ({t(selectedType)})
            </button>

            <button
              onClick={exportAllToExcel}
              disabled={loading || (assessments.length === 0 && ratings.length === 0 && certificates.length === 0)}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 border border-blue-300 rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <FileSpreadsheet className="h-5 w-5" />
              {t('exportAll')}
            </button>

            <button
              onClick={() => downloadTemplate(selectedType)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              <Download className="h-5 w-5" />
              {t('downloadTemplate')} ({t(selectedType)})
            </button>
          </div>
        </div>

        {/* Import Section */}
        <div className="bg-white shadow-md rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Upload className="h-5 w-5 text-emerald-600" />
            {t('import')}
          </h2>

          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">{t('dropFile')}</p>
                <p className="text-xs text-gray-400 mt-1">{t('supportedFormats')}</p>
              </label>
            </div>

            <div className="text-center text-sm text-gray-500">
              {t('importingTo')}: <span className="font-medium text-emerald-600">{t(selectedType)}</span>
            </div>

            {loading && (
              <div className="flex items-center justify-center gap-2 text-emerald-600">
                <RefreshCw className="h-5 w-5 animate-spin" />
                {t('processing')}
              </div>
            )}

            {importResult && (
              <div className={`p-4 rounded-lg ${importResult.failed > 0 && importResult.success === 0 ? 'bg-red-50' : importResult.failed > 0 ? 'bg-yellow-50' : 'bg-green-50'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {importResult.failed > 0 && importResult.success === 0 ? (
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  ) : importResult.failed > 0 ? (
                    <AlertCircle className="h-5 w-5 text-yellow-500" />
                  ) : (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  )}
                  <span className="font-medium">
                    {t('importComplete')}
                  </span>
                </div>
                <p className="text-sm">
                  {t('success')}: {importResult.success} | {t('failed')}: {importResult.failed}
                </p>
                {importResult.errors.length > 0 && (
                  <div className="mt-2 text-xs text-red-600 max-h-24 overflow-y-auto">
                    {importResult.errors.slice(0, 5).map((err, i) => (
                      <p key={i}>{err}</p>
                    ))}
                    {importResult.errors.length > 5 && (
                      <p>... {t('andMore')} {importResult.errors.length - 5}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Data Preview / Management Section */}
      <div className="mt-6 bg-white shadow-md rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Database className="h-5 w-5 text-emerald-600" />
            {t('dataPreview')} - {t(selectedType)} ({getDataCount(selectedType)})
          </h2>
          {getDataCount(selectedType) > 0 && (
            <button
              onClick={() => handleDeleteAll(selectedType)}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              {t('deleteAll')}
            </button>
          )}
        </div>

        {getDataCount(selectedType) === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="h-12 w-12 mx-auto text-gray-300 mb-2" />
            <p>{t('noData')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-96">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  {selectedType === 'assessments' && (
                    <>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('name')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('whatsapp')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('region')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('department')}</th>
                      <th className="px-4 py-2 text-end font-medium text-gray-500">{t('actions')}</th>
                    </>
                  )}
                  {selectedType === 'ratings' && (
                    <>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('agent')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('region')}</th>
                      <th className="px-4 py-2 text-center font-medium text-gray-500">{t('score')}</th>
                      <th className="px-4 py-2 text-center font-medium text-gray-500">{t('grade')}</th>
                      <th className="px-4 py-2 text-end font-medium text-gray-500">{t('actions')}</th>
                    </>
                  )}
                  {selectedType === 'certificates' && (
                    <>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('agent')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('type')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('title')}</th>
                      <th className="px-4 py-2 text-start font-medium text-gray-500">{t('date')}</th>
                      <th className="px-4 py-2 text-end font-medium text-gray-500">{t('actions')}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {selectedType === 'assessments' && assessments.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">{item.name}</td>
                    <td className="px-4 py-2 text-gray-600">{item.whatsapp}</td>
                    <td className="px-4 py-2 text-gray-600">{t(item.region as any)}</td>
                    <td className="px-4 py-2 text-gray-600">{t(item.department as any)}</td>
                    <td className="px-4 py-2 text-end">
                      <button
                        onClick={() => handleDeleteOne('assessments', item.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {selectedType === 'ratings' && ratings.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">{item.agentName}</td>
                    <td className="px-4 py-2 text-gray-600">{t(item.region as any)}</td>
                    <td className="px-4 py-2 text-center text-gray-600">{item.totalScore}/{item.maxScore}</td>
                    <td className="px-4 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.grade === 'A+' || item.grade === 'A' ? 'bg-emerald-100 text-emerald-800' :
                        item.grade === 'B' ? 'bg-blue-100 text-blue-800' :
                        item.grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {item.grade}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-end">
                      <button
                        onClick={() => handleDeleteOne('ratings', item.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {selectedType === 'certificates' && certificates.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">{item.agentName}</td>
                    <td className="px-4 py-2 text-gray-600">{t(item.certificateType)}</td>
                    <td className="px-4 py-2 text-gray-600">{item.title}</td>
                    <td className="px-4 py-2 text-gray-600">{item.issuedDate}</td>
                    <td className="px-4 py-2 text-end">
                      <button
                        onClick={() => handleDeleteOne('certificates', item.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
