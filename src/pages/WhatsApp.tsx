import React, { useEffect, useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, getDocs, serverTimestamp, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { MessageCircle, Send, Trash2, Users, User, MapPin, CheckCircle, Clock, XCircle, Phone } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { Assessment, Rating, WhatsAppMessage } from '../types';

const regions = ['nouakchottNord', 'nouakchottOuest', 'nouakchottSud'];
const departmentsByRegion: Record<string, string[]> = {
  nouakchottNord: ['darNaim', 'teyarett', 'toujouonine'],
  nouakchottOuest: ['ksar', 'sebkha', 'tevraghZeina'],
  nouakchottSud: ['arafat', 'elMina', 'riyad']
};

type MessageType = 'congratulation' | 'reminder' | 'notification';
type RecipientType = 'single' | 'all' | 'region' | 'department';

export default function WhatsApp() {
  const { t, dir } = useLanguage();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [messageType, setMessageType] = useState<MessageType>('congratulation');
  const [recipientType, setRecipientType] = useState<RecipientType>('single');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const unsubscribeAssessments = onSnapshot(
      query(collection(db, 'assessments')),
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

    const unsubscribeMessages = onSnapshot(
      query(collection(db, 'whatsapp_messages'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WhatsAppMessage[]);
        setLoading(false);
      }
    );

    return () => {
      unsubscribeAssessments();
      unsubscribeRatings();
      unsubscribeMessages();
    };
  }, []);

  const getRecipients = () => {
    let recipients: Assessment[] = [];

    switch (recipientType) {
      case 'single':
        recipients = assessments.filter(a => a.id === selectedAgent);
        break;
      case 'all':
        recipients = assessments;
        break;
      case 'region':
        recipients = assessments.filter(a => a.region === selectedRegion);
        break;
      case 'department':
        recipients = assessments.filter(a => a.department === selectedDepartment);
        break;
    }

    return recipients;
  };

  const getAgentRating = (agentName: string) => {
    return ratings.find(r => r.agentName === agentName);
  };

  const generateMessage = (agent: Assessment) => {
    const rating = getAgentRating(agent.name);
    
    const templates = {
      congratulation: {
        ar: `السلام عليكم ورحمة الله وبركاته

السيد/السيدة: ${agent.name}

يسرنا في البرنامج الوطني للتثقيف الصحي أن نهنئكم على أدائكم المتميز في تقييم المعرفة بالاتصال.

${rating ? `
النتيجة: ${rating.totalScore}/${rating.maxScore} (${rating.percentage}%)
التقدير: ${rating.grade}
` : ''}

معلوماتكم:
- الولاية: ${t(agent.region as any)}
- المقاطعة: ${t(agent.department as any)}
- المجال: ${agent.field || 'غير محدد'}
- سنوات الخدمة: ${agent.yearsOfService || 'غير محدد'}

مع تمنياتنا لكم بالتوفيق والنجاح.

البرنامج الوطني للتثقيف الصحي
وزارة الصحة - الجمهورية الإسلامية الموريتانية`,
        fr: `Bonjour,

Monsieur/Madame: ${agent.name}

Le Programme National d'Éducation pour la Santé a le plaisir de vous féliciter pour votre performance dans l'évaluation des connaissances en communication.

${rating ? `
Score: ${rating.totalScore}/${rating.maxScore} (${rating.percentage}%)
Note: ${rating.grade}
` : ''}

Vos informations:
- Région: ${t(agent.region as any)}
- Département: ${t(agent.department as any)}
- Domaine: ${agent.field || 'Non spécifié'}
- Années de service: ${agent.yearsOfService || 'Non spécifié'}

Nous vous souhaitons succès et réussite.

Programme National d'Éducation pour la Santé
Ministère de la Santé - République Islamique de Mauritanie`
      },
      reminder: {
        ar: `السلام عليكم ورحمة الله وبركاته

السيد/السيدة: ${agent.name}

نذكركم بضرورة إكمال تقييم المعرفة بالاتصال في أقرب وقت ممكن.

البرنامج الوطني للتثقيف الصحي`,
        fr: `Bonjour,

Monsieur/Madame: ${agent.name}

Nous vous rappelons de compléter l'évaluation des connaissances en communication dès que possible.

Programme National d'Éducation pour la Santé`
      },
      notification: {
        ar: customMessage || 'إشعار من البرنامج الوطني للتثقيف الصحي',
        fr: customMessage || 'Notification du Programme National d\'Éducation pour la Santé'
      }
    };

    return templates[messageType];
  };

  const openWhatsApp = (phone: string, message: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const fullPhone = cleanPhone.startsWith('222') ? cleanPhone : `222${cleanPhone}`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${fullPhone}?text=${encodedMessage}`, '_blank');
  };

  const handleSendMessages = async () => {
    const recipients = getRecipients();
    if (recipients.length === 0) {
      alert(t('noRecipientsSelected'));
      return;
    }

    setSending(true);

    try {
      for (const agent of recipients) {
        const message = generateMessage(agent);
        const langMessage = message.fr; // Use French by default

        // Save message to database
        await addDoc(collection(db, 'whatsapp_messages'), {
          type: messageType,
          recipientType,
          recipients: [agent.whatsapp],
          recipientNames: [agent.name],
          message: langMessage,
          status: 'pending',
          createdAt: serverTimestamp()
        });

        // Open WhatsApp
        openWhatsApp(agent.whatsapp, langMessage);
      }

      alert(t('messagesSentSuccess'));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'whatsapp_messages');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      try {
        await deleteDoc(doc(db, 'whatsapp_messages', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `whatsapp_messages/${id}`);
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const recipients = getRecipients();

  return (
    <div className="p-6" dir={dir}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('whatsappTitle')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('whatsappSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compose Message */}
        <div className="bg-white shadow-md rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-600" />
            {t('composeMessage')}
          </h2>

          <div className="space-y-4">
            {/* Message Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('messageType')}</label>
              <div className="flex gap-2">
                {(['congratulation', 'reminder', 'notification'] as MessageType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMessageType(type)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      messageType === type
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {t(type)}
                  </button>
                ))}
              </div>
            </div>

            {/* Recipient Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('recipientType')}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRecipientType('single')}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    recipientType === 'single'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <User className="h-4 w-4" />
                  {t('singleAgent')}
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientType('all')}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    recipientType === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  {t('allAgents')}
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientType('region')}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    recipientType === 'region'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <MapPin className="h-4 w-4" />
                  {t('byRegion')}
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientType('department')}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    recipientType === 'department'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <MapPin className="h-4 w-4" />
                  {t('byDepartment')}
                </button>
              </div>
            </div>

            {/* Selection based on recipient type */}
            {recipientType === 'single' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('selectAgent')}</label>
                <select
                  value={selectedAgent}
                  onChange={(e) => setSelectedAgent(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                >
                  <option value="">{t('selectAgentPlaceholder')}</option>
                  {assessments.map(a => (
                    <option key={a.id} value={a.id}>{a.name} - {a.whatsapp}</option>
                  ))}
                </select>
              </div>
            )}

            {recipientType === 'region' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('selectRegion')}</label>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                >
                  <option value="">{t('selectRegion')}</option>
                  {regions.map(r => (
                    <option key={r} value={r}>{t(r as any)}</option>
                  ))}
                </select>
              </div>
            )}

            {recipientType === 'department' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('selectRegion')}</label>
                  <select
                    value={selectedRegion}
                    onChange={(e) => {
                      setSelectedRegion(e.target.value);
                      setSelectedDepartment('');
                    }}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                  >
                    <option value="">{t('selectRegion')}</option>
                    {regions.map(r => (
                      <option key={r} value={r}>{t(r as any)}</option>
                    ))}
                  </select>
                </div>
                {selectedRegion && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t('selectDepartment')}</label>
                    <select
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 bg-white"
                    >
                      <option value="">{t('selectDepartment')}</option>
                      {departmentsByRegion[selectedRegion]?.map(d => (
                        <option key={d} value={d}>{t(d as any)}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            {/* Custom message for notification type */}
            {messageType === 'notification' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('customMessage')}</label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={4}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                  placeholder={t('customMessagePlaceholder')}
                />
              </div>
            )}

            {/* Recipients Preview */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                {t('recipients')} ({recipients.length})
              </h3>
              {recipients.length > 0 ? (
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {recipients.slice(0, 10).map(agent => (
                    <div key={agent.id} className="flex items-center gap-2 text-sm">
                      <Phone className="h-3 w-3 text-gray-400" />
                      <span>{agent.name}</span>
                      <span className="text-gray-400">({agent.whatsapp})</span>
                    </div>
                  ))}
                  {recipients.length > 10 && (
                    <div className="text-sm text-gray-500">
                      +{recipients.length - 10} {t('more')}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">{t('noRecipientsSelected')}</p>
              )}
            </div>

            {/* Preview Button */}
            {recipients.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {showPreview ? t('hidePreview') : t('showPreview')}
              </button>
            )}

            {/* Message Preview */}
            {showPreview && recipients.length > 0 && (
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h3 className="text-sm font-medium text-emerald-800 mb-2">{t('messagePreview')}</h3>
                <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                  {generateMessage(recipients[0]).fr}
                </pre>
              </div>
            )}

            {/* Send Button */}
            <button
              type="button"
              onClick={handleSendMessages}
              disabled={sending || recipients.length === 0}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 ${
                (sending || recipients.length === 0) ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Send className="h-5 w-5" />
              {sending ? t('sending') : t('sendViaWhatsApp')}
            </button>
          </div>
        </div>

        {/* Message History */}
        <div className="bg-white shadow-md rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('messageHistory')}</h2>

          {loading ? (
            <div className="text-center py-10">{t('loading')}</div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10">
              <MessageCircle className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">{t('noMessages')}</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              {messages.map(msg => (
                <div key={msg.id} className="border rounded-lg p-4 hover:border-emerald-300 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(msg.status)}
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        msg.type === 'congratulation' ? 'bg-green-100 text-green-800' :
                        msg.type === 'reminder' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {t(msg.type)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteMessage(msg.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">{t('to')}:</span> {msg.recipientNames?.join(', ') || 'N/A'}
                  </div>
                  <div className="text-xs text-gray-400">
                    {msg.createdAt?.toDate ? format(msg.createdAt.toDate(), 'yyyy/MM/dd HH:mm') : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
