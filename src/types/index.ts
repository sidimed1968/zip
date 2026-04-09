export interface Assessment {
  id: string;
  name: string;
  region: string;
  department: string;
  field: string;
  whatsapp: string;
  educationLevel: string;
  lastCertificate: string;
  yearsOfService: string;
  location: string;
  q1: string;
  q2_1: string;
  q2_2: string;
  q3_1: string;
  q3_2: string;
  q4_1: string;
  q4_2: string;
  q4_3: string;
  q5_1: string;
  q5_2: string;
  q6_1: string;
  q6_2: string;
  q6_3: string;
  q7: string;
  createdAt: any;
  updatedAt?: any;
}

export interface Rating {
  id: string;
  assessmentId: string;
  agentName: string;
  agentWhatsapp: string;
  region: string;
  department: string;
  q1Score: number;
  q2Score: number;
  q3Score: number;
  q4Score: number;
  q5Score: number;
  q6Score: number;
  q7Score: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  grade: string;
  comments: string;
  ratedBy: string;
  createdAt: any;
  updatedAt?: any;
}

export interface Certificate {
  id: string;
  assessmentId?: string;
  ratingId?: string;
  agentName: string;
  region: string;
  department: string;
  certificateType: 'excellence' | 'participation' | 'recognition';
  title: string;
  description: string;
  issuedDate: string;
  customText?: string;
  logoUrl?: string;
  createdAt: any;
}

export interface WhatsAppMessage {
  id: string;
  type: 'congratulation' | 'reminder' | 'notification';
  recipientType: 'single' | 'all' | 'region' | 'department';
  recipients: string[];
  recipientNames: string[];
  message: string;
  status: 'pending' | 'sent' | 'failed';
  sentAt?: any;
  createdAt: any;
}

export interface QuestionRating {
  questionId: string;
  score: number;
  maxScore: number;
  feedback?: string;
}

export const RATING_CRITERIA = {
  q1: { maxScore: 20, label: 'Q1 - Definition communication' },
  q2: { maxScore: 15, label: 'Q2 - Approches communication' },
  q3: { maxScore: 15, label: 'Q3 - Strategies communication' },
  q4: { maxScore: 15, label: 'Q4 - Techniques interpersonnelles' },
  q5: { maxScore: 10, label: 'Q5 - Types supports' },
  q6: { maxScore: 15, label: 'Q6 - Capacites animateur' },
  q7: { maxScore: 10, label: 'Q7 - Etapes changement' },
};

export const GRADE_SCALE = [
  { min: 90, grade: 'A+', label: 'Excellent' },
  { min: 80, grade: 'A', label: 'Tres Bien' },
  { min: 70, grade: 'B', label: 'Bien' },
  { min: 60, grade: 'C', label: 'Assez Bien' },
  { min: 50, grade: 'D', label: 'Passable' },
  { min: 0, grade: 'F', label: 'Insuffisant' },
];

export function calculateGrade(percentage: number): string {
  for (const scale of GRADE_SCALE) {
    if (percentage >= scale.min) {
      return scale.grade;
    }
  }
  return 'F';
}

export function getGradeLabel(grade: string): string {
  const found = GRADE_SCALE.find(s => s.grade === grade);
  return found ? found.label : 'Non note';
}
