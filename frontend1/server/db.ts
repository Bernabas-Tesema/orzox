import crypto from 'crypto';
import { isWorkplace, workplaceFromName } from './workplace';
import {
  User,
  SupportedLanguage,
  InterpreterProfile,
  InterpretationRequest,
  Assignment,
  InterpretationSession,
  SessionParticipant,
  CompletionReport,
  PlatformNotification,
  AuditLog,
  PlatformSettings,
  Meeting,
  ServiceCategory
} from './types';

function language(
  code: string,
  name: string,
  nativeName: string,
  script: SupportedLanguage['script'],
  variants: string[] = []
): SupportedLanguage {
  return { code, name, nativeName, script, variants, isActive: true };
}

// Calls are offered only in this catalog. An interpreter must cover both sides of a request.
export const INITIAL_LANGUAGES: SupportedLanguage[] = [
  language('amh', 'Amharic', 'አማርኛ', 'Ethiopic', ['Gondar', 'Wollo', 'Shewa', 'Gojjam']),
  language('eng', 'English', 'English', 'Latin', ['International', 'Standard British', 'Standard American']),
  language('orm', 'Afaan Oromo', 'Afaan Oromoo', 'Latin', ['Oromiffa', 'Afaan Oromo', 'Central (Shewa)', 'Western (Wollega)', 'Eastern (Harar)', 'Southern (Boran)']),
  language('sid', 'Sidama', 'Sidaamu Afoo', 'Latin', ['Sidamo', 'Hawassa', 'Aleta Wondo', 'Yirgalem']),
  language('wal', 'Wolaytta', 'Wolayttatto', 'Latin', ['Wolaitta', 'Wolayttatto', 'Soddo', 'Areka', 'Boditi']),
  language('tir', 'Tigrinya', 'ትግርኛ', 'Ethiopic', ['Enderta', 'Adwa', 'Agame', 'Tembien']),
];

export function isSupportedLanguageCode(code: unknown): boolean {
  const value = String(code || '').trim().toLowerCase();
  return INITIAL_LANGUAGES.some((item) => item.code === value);
}

// Pre-seeded Users across all in-scope roles:
// - Organizations/Clients have two distinct accounts: Admin Account & Common Staff Terminal Account
// - Certified Interpreters, Supervisors, and Platform Administrators
export const INITIAL_USERS: User[] = [
  {
    id: 'usr-client-admin-1',
    email: 'admin.bekele@tikuranbessa.gov.et',
    fullName: 'Dr. Solomon Bekele (Hospital Admin)',
    role: 'client',
    clientAccountType: 'organization_admin',
    phone: '+251 91 123 4567',
    organizationName: 'Tikur Anbessa Specialized Hospital (Addis Ababa)',
    status: 'active',
    createdAt: '2026-08-10T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-client-common-1',
    email: 'triage.desk@tikuranbessa.gov.et',
    fullName: 'Triage desk',
    role: 'client',
    clientAccountType: 'common_terminal',
    phone: '+251 91 123 4599',
    organizationName: 'Tikur Anbessa Specialized Hospital (Addis Ababa)',
    status: 'active',
    createdAt: '2026-08-12T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-client-admin-2',
    email: 'admin.tadesse@moj.gov.et',
    fullName: 'Meron Tadesse, Legal Director (Court Admin)',
    role: 'client',
    clientAccountType: 'organization_admin',
    phone: '+251 92 234 5678',
    organizationName: 'Federal First Instance Court (Arada Bench)',
    status: 'active',
    createdAt: '2026-08-15T09:30:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-client-common-2',
    email: 'registry.desk@moj.gov.et',
    fullName: 'Bench Room 3 Registry (Common Staff Terminal)',
    role: 'client',
    clientAccountType: 'common_terminal',
    phone: '+251 92 234 5699',
    organizationName: 'Federal First Instance Court (Arada Bench)',
    status: 'active',
    createdAt: '2026-08-18T09:30:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-interp-1',
    email: 'chaltu.kebede@interpreters.et',
    fullName: 'Chaltu Kebede',
    role: 'interpreter',
    phone: '+251 91 555 0101',
    organizationName: 'National Accredited Interpreters Registry',
    status: 'active',
    createdAt: '2026-07-01T11:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-interp-2',
    email: 'berhane.gebre@interpreters.et',
    fullName: 'Berhane Gebremariam',
    role: 'interpreter',
    phone: '+251 91 555 0202',
    organizationName: 'Ethiopian Judicial & Medical Interpreters Corps',
    status: 'active',
    createdAt: '2026-07-05T12:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-interp-3',
    email: 'faduma.omar@interpreters.et',
    fullName: 'Faduma Omar Hassan',
    role: 'interpreter',
    phone: '+251 91 555 0303',
    organizationName: 'Eastern Horn Linguistic Services',
    status: 'active',
    createdAt: '2026-07-12T14:15:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-interp-4',
    email: 'tariku.wonche@interpreters.et',
    fullName: 'Tariku Wonche',
    role: 'interpreter',
    phone: '+251 91 555 0404',
    organizationName: 'Southern Regional Language Guild',
    status: 'active',
    createdAt: '2026-08-01T09:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-super-1',
    email: 'rahel.alemu@elip.et',
    fullName: 'Rahel Alemu',
    role: 'supervisor',
    phone: '+251 91 777 0001',
    organizationName: 'Central Operations Dispatch Centre (Addis Ababa)',
    status: 'active',
    createdAt: '2026-06-01T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'usr-admin-1',
    email: 'admin.dawit@elip.et',
    fullName: 'Dawit Mengistu',
    role: 'platform_admin',
    phone: '+251 91 888 9999',
    organizationName: 'Ministry of Innovation & Technology / ELIP Operations',
    status: 'active',
    createdAt: '2026-05-15T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
  },
];

// Pre-seeded Interpreter Profiles with certified language pairs and qualifications
export const INITIAL_INTERPRETERS: InterpreterProfile[] = [
  {
    id: 'int-1',
    userId: 'usr-interp-1',
    fullName: 'Chaltu Kebede',
    phone: '+251 91 555 0101',
    email: 'chaltu.kebede@interpreters.et',
    supportedLanguages: [
      { languageCode: 'orm', proficiency: 'native', pairDirection: 'bidirectional' },
      { languageCode: 'amh', proficiency: 'fluent', pairDirection: 'bidirectional' },
      { languageCode: 'eng', proficiency: 'professional', pairDirection: 'bidirectional' },
    ],
    serviceCategories: ['healthcare', 'ngo_humanitarian'],
    qualifications: [
      {
        id: 'q-1',
        title: 'Certified Medical Interpreter (Oromifa/Amharic)',
        category: 'healthcare',
        issuingBody: 'Ethiopian Medical Association & Ministry of Health',
        year: 2024,
        verified: true,
        documentRef: 'DOC-EMA-2024-984',
      },
      {
        id: 'q-2',
        title: 'Community & NGO Field Interpretation Diploma',
        category: 'ngo_humanitarian',
        issuingBody: 'Addis Ababa University Institute of Language Studies',
        year: 2022,
        verified: true,
        documentRef: 'DOC-AAU-2022-104',
      },
    ],
    verificationState: 'verified',
    availability: 'available',
    rating: 4.9,
    totalSessionsCompleted: 142,
    currentWorkstation: 'Bole Terminal Station #4',
  },
  {
    id: 'int-2',
    userId: 'usr-interp-2',
    fullName: 'Berhane Gebremariam',
    phone: '+251 91 555 0202',
    email: 'berhane.gebre@interpreters.et',
    supportedLanguages: [
      { languageCode: 'tir', proficiency: 'native', pairDirection: 'bidirectional' },
      { languageCode: 'amh', proficiency: 'native', pairDirection: 'bidirectional' },
      { languageCode: 'eng', proficiency: 'professional', pairDirection: 'bidirectional' },
    ],
    serviceCategories: ['legal_court', 'immigration'],
    qualifications: [
      {
        id: 'q-3',
        title: 'Federal Judicial Sworn Interpreter Credential',
        category: 'legal_court',
        issuingBody: 'Federal Supreme Court of Ethiopia',
        year: 2023,
        verified: true,
        documentRef: 'DOC-FSC-2023-772',
      },
      {
        id: 'q-4',
        title: 'Trauma-Informed Legal Intake Certification',
        category: 'immigration',
        issuingBody: 'International Commission of Jurists - East Africa',
        year: 2024,
        verified: true,
        documentRef: 'DOC-ICJ-2024-301',
      },
    ],
    verificationState: 'verified',
    availability: 'available',
    rating: 4.95,
    totalSessionsCompleted: 218,
    currentWorkstation: 'Judicial Coordination Hub',
  },
  {
    id: 'int-3',
    userId: 'usr-interp-3',
    fullName: 'Faduma Omar Hassan',
    phone: '+251 91 555 0303',
    email: 'faduma.omar@interpreters.et',
    supportedLanguages: [
      { languageCode: 'sid', proficiency: 'native', pairDirection: 'bidirectional' },
      { languageCode: 'amh', proficiency: 'fluent', pairDirection: 'bidirectional' },
      { languageCode: 'eng', proficiency: 'professional', pairDirection: 'bidirectional' },
    ],
    serviceCategories: ['healthcare'],
    qualifications: [
      {
        id: 'q-5',
        title: 'Refugee and Cross-Border Intake Interpreter',
        category: 'ngo_humanitarian',
        issuingBody: 'UNHCR / IOM Ethiopia Joint Training Board',
        year: 2024,
        verified: true,
        documentRef: 'DOC-UN-2024-551',
      },
      {
        id: 'q-6',
        title: 'Sidama-Amharic Clinical Communication Certificate',
        category: 'healthcare',
        issuingBody: 'Jijiga Regional Health Bureau',
        year: 2025,
        verified: true,
        documentRef: 'DOC-JRHB-2025-089',
      },
    ],
    verificationState: 'verified',
    availability: 'available',
    rating: 4.88,
    totalSessionsCompleted: 98,
    currentWorkstation: 'Eastern Sector Dispatch Desk',
  },
  {
    id: 'int-4',
    userId: 'usr-interp-4',
    fullName: 'Tariku Wonche',
    phone: '+251 91 555 0404',
    email: 'tariku.wonche@interpreters.et',
    supportedLanguages: [
      { languageCode: 'sid', proficiency: 'native', pairDirection: 'bidirectional' },
      { languageCode: 'wal', proficiency: 'fluent', pairDirection: 'bidirectional' },
      { languageCode: 'amh', proficiency: 'fluent', pairDirection: 'bidirectional' },
    ],
    serviceCategories: ['healthcare'],
    qualifications: [
      {
        id: 'q-7',
        title: 'Southern Nations Healthcare Interpreter License',
        category: 'healthcare',
        issuingBody: 'Hawassa University Comprehensive Specialized Hospital',
        year: 2023,
        verified: true,
        documentRef: 'DOC-HUCSH-2023-412',
      },
    ],
    verificationState: 'verified',
    availability: 'busy',
    rating: 4.82,
    totalSessionsCompleted: 76,
    currentWorkstation: 'Hawassa Regional Desk',
  },
];

const TWO_DOMAIN_EMAILS = new Set([
  'chaltu.kebede@interpreters.et',
  'berhane.gebre@interpreters.et',
]);

/** One domain each. Only two interpreters keep two domains. */
export function limitInterpreterDomains(interpreters: InterpreterProfile[]): InterpreterProfile[] {
  const dualIds = new Set<string>();
  for (const person of interpreters) {
    if (TWO_DOMAIN_EMAILS.has(person.email.toLowerCase())) dualIds.add(person.id);
  }
  for (const person of interpreters) {
    if (dualIds.size >= 2) break;
    if (person.serviceCategories.length >= 2) dualIds.add(person.id);
  }
  return interpreters.map((person) => {
    const categories = person.serviceCategories.filter(Boolean);
    if (!dualIds.has(person.id)) {
      return { ...person, serviceCategories: [categories[0] || 'healthcare'] };
    }
    const seeded = INITIAL_INTERPRETERS.find((item) => item.email.toLowerCase() === person.email.toLowerCase());
    if (seeded && seeded.serviceCategories.length === 2 && categories.length > 2) {
      return { ...person, serviceCategories: [...seeded.serviceCategories] };
    }
    const two = categories.slice(0, 2);
    return { ...person, serviceCategories: two.length === 2 ? two : [categories[0] || 'healthcare'] };
  });
}

// Initial requests demonstrating various states per SRS Section 8
export const INITIAL_REQUESTS: InterpretationRequest[] = [
  {
    reference: 'REQ-2026-10821',
    requesterId: 'usr-client-common-1',
    requesterName: 'Dr. Solomon Bekele',
    requesterPhone: '+251 91 123 4567',
    organizationName: 'Tikur Anbessa Specialized Hospital',
    sourceLanguage: 'orm',
    targetLanguage: 'amh',
    isUnknownLanguage: false,
    serviceCategory: 'healthcare',
    urgency: 'emergency',
    modality: 'audio',
    scheduleType: 'immediate',
    status: 'assigned',
    minRoutingContext: 'Emergency triage: Patient arriving with acute respiratory trauma, primary speech Oromo only. Need urgent medical triage communication.',
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    assignedInterpreterId: 'int-1',
    assignedInterpreterName: 'Chaltu Kebede',
    activeSessionId: 'SES-9921',
  },
  {
    reference: 'REQ-2026-10822',
    requesterId: 'usr-client-common-2',
    requesterName: 'Meron Tadesse, Legal Counsel',
    requesterPhone: '+251 92 234 5678',
    organizationName: 'Federal First Instance Court (Arada Bench)',
    sourceLanguage: 'tir',
    targetLanguage: 'amh',
    isUnknownLanguage: false,
    serviceCategory: 'legal_court',
    urgency: 'high',
    modality: 'video',
    scheduleType: 'immediate',
    status: 'matching',
    minRoutingContext: 'Witness testimony examination in civil dispute. Court requires sworn interpreter for formal proceeding.',
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
  },
  {
    reference: 'REQ-2026-10823',
    requesterId: 'usr-client-3',
    requesterName: 'Khalid Ahmed, Protection Officer',
    requesterPhone: '+251 93 345 6789',
    organizationName: 'UNHCR Dollo Ado Transit Centre',
    sourceLanguage: 'orm',
    targetLanguage: 'eng',
    isUnknownLanguage: false,
    serviceCategory: 'immigration',
    urgency: 'standard',
    modality: 'phone_assisted',
    scheduleType: 'scheduled',
    scheduledTime: new Date(Date.now() + 1000 * 60 * 60 * 3).toISOString(),
    status: 'submitted',
    minRoutingContext: 'Family reunification intake verification at field tent 4. Speakerphone setup on site.',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    reference: 'REQ-2026-10824',
    requesterId: 'usr-client-admin-1',
    requesterName: 'Dr. Solomon Bekele',
    requesterPhone: '+251 91 123 4567',
    organizationName: 'Tikur Anbessa Specialized Hospital',
    sourceLanguage: 'unknown',
    targetLanguage: 'amh',
    isUnknownLanguage: true,
    unknownLanguageNotes: 'Patient arrived from rural border area; dialect unrecognized by ward staff. Family says origin is southern Oromia / Guji highland pocket. Sounds like Borana or Guji dialect variant.',
    serviceCategory: 'healthcare',
    urgency: 'emergency',
    modality: 'audio',
    scheduleType: 'immediate',
    status: 'pending_coordinator',
    minRoutingContext: 'Pediatric unit intake. Urgent need to identify exact dialect to communicate medication dosages.',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    escalatedToSupervisorAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    escalationReason: 'Unknown language intake flagged - escalated to supervisor coordinator without automated guessing per SRS FR-017 & 7.3.',
  },
  {
    reference: 'REQ-2026-10819',
    requesterId: 'usr-client-admin-2',
    requesterName: 'Meron Tadesse, Legal Counsel',
    requesterPhone: '+251 92 234 5678',
    organizationName: 'Federal First Instance Court (Arada Bench)',
    sourceLanguage: 'sid',
    targetLanguage: 'amh',
    isUnknownLanguage: false,
    serviceCategory: 'legal_court',
    urgency: 'standard',
    modality: 'audio',
    scheduleType: 'immediate',
    status: 'completed',
    minRoutingContext: 'Deposition review with plaintiff regarding contract terms.',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    assignedInterpreterId: 'int-4',
    assignedInterpreterName: 'Tariku Wonche',
    activeSessionId: 'SES-9915',
  },
  {
    reference: 'REQ-2026-10818',
    requesterId: 'usr-client-common-1',
    requesterName: 'Triage desk',
    requesterPhone: '+251 91 123 4599',
    organizationName: 'Tikur Anbessa Specialized Hospital',
    sourceLanguage: 'orm',
    targetLanguage: 'amh',
    isUnknownLanguage: false,
    serviceCategory: 'healthcare',
    urgency: 'high',
    modality: 'audio',
    scheduleType: 'immediate',
    status: 'completed',
    minRoutingContext: 'Ward round for an Oromo-speaking patient after emergency intake.',
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
    assignedInterpreterId: 'int-1',
    assignedInterpreterName: 'Chaltu Kebede',
    activeSessionId: 'SES-9910',
  },
];

// Initial Sessions
export const INITIAL_SESSIONS: InterpretationSession[] = [
  {
    id: 'SES-9921',
    requestReference: 'REQ-2026-10821',
    sessionToken: 'SES-TOKEN-e89a24cf',
    status: 'ready_to_join',
    communicationMode: 'audio',
    lowBandwidthMode: true,
    recordingEnabled: false,
    durationSeconds: 0,
    interpreterId: 'int-1',
    interpreterName: 'Chaltu Kebede',
    clientId: 'usr-client-1',
    clientName: 'Dr. Solomon Bekele',
    organizationName: 'Tikur Anbessa Specialized Hospital',
    sourceLanguage: 'orm',
    targetLanguage: 'amh',
    serviceCategory: 'healthcare',
    connectionHealth: 'optimal',
    authorizedParticipantIds: ['usr-client-1', 'usr-interp-1'],
  },
  {
    id: 'SES-9915',
    requestReference: 'REQ-2026-10819',
    sessionToken: 'SES-TOKEN-completed-773a',
    status: 'completed',
    communicationMode: 'audio',
    lowBandwidthMode: true,
    recordingEnabled: false,
    startedAt: new Date(Date.now() - 1000 * 60 * 165).toISOString(),
    endedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    durationSeconds: 2700,
    interpreterId: 'int-4',
    interpreterName: 'Tariku Wonche',
    clientId: 'usr-client-2',
    clientName: 'Meron Tadesse, Legal Counsel',
    organizationName: 'Federal First Instance Court',
    sourceLanguage: 'sid',
    targetLanguage: 'amh',
    serviceCategory: 'legal_court',
    connectionHealth: 'optimal',
    authorizedParticipantIds: ['usr-client-2', 'usr-interp-4'],
  },
];

// Initial Assignments
export const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asg-901',
    requestReference: 'REQ-2026-10821',
    interpreterId: 'int-1',
    interpreterName: 'Chaltu Kebede',
    assignedAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    expiresAt: new Date(Date.now() + 1000 * 60 * 2).toISOString(),
    response: 'accepted',
    respondedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    outcome: 'accepted',
  },
];

// Initial Completion Reports
export const INITIAL_COMPLETIONS: CompletionReport[] = [
  {
    id: 'cmp-501',
    sessionId: 'SES-9915',
    requestReference: 'REQ-2026-10819',
    interpreterId: 'int-4',
    interpreterName: 'Tariku Wonche',
    outcome: 'completed',
    durationMinutes: 45,
    issueCode: 'none',
    notes: 'Deposition statement interpreted accurately between Sidama speaker and presiding attorney. No dialect barriers encountered.',
    reviewStatus: 'standard',
    clientFeedback: {
      rating: 5,
      comment: 'Very professional legal terminology handling and clear acoustic connection.',
      submittedAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: 'cmp-500',
    sessionId: 'SES-9910',
    requestReference: 'REQ-2026-10818',
    interpreterId: 'int-1',
    interpreterName: 'Chaltu Kebede',
    outcome: 'completed',
    durationMinutes: 32,
    issueCode: 'none',
    notes: 'Completed bedside interpretation for medication instructions.',
    reviewStatus: 'standard',
    clientFeedback: {
      rating: 5,
      comment: 'Clear and calm during the ward round. The patient understood every instruction.',
      submittedAt: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
  },
];

// Initial Platform Settings
export const INITIAL_SETTINGS: PlatformSettings = {
  assignmentTimeoutSeconds: 45,
  maxAutoRetries: 3,
  emergencyPriorityBypass: true,
  allowDirectRecording: false, // strictly false per SRS FR-016 & 7.4
  maintenanceMode: false,
  telecomLowBandwidthPreset: true, // optimized for Ethio Telecom / Safaricom Ethiopia 3G/4G stability
  systemBannerNotice: '',
};

// Initial Notifications
export const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'notif-1',
    recipientId: 'usr-interp-1',
    recipientRole: 'interpreter',
    title: 'Emergency Healthcare Request Assigned',
    message: 'New request REQ-2026-10821: Oromo to Amharic at Tikur Anbessa Hospital.',
    channel: 'in_app',
    status: 'delivered',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    actionUrl: '/interpreter',
  },
  {
    id: 'notif-2',
    recipientId: 'usr-super-1',
    recipientRole: 'supervisor',
    title: 'Unknown Language Escalation Alert',
    message: 'REQ-2026-10824 flagged as unknown language from Tikur Anbessa pediatric unit. Coordinator review required.',
    channel: 'in_app',
    status: 'delivered',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    actionUrl: '/supervisor',
  },
];

// Initial Audit Logs (Strictly preserving non-tamperable security events per SRS FR-066 & 7.5)
export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-001',
    correlationId: 'cor-88192a-01',
    actorId: 'usr-admin-1',
    actorName: 'Dawit Mengistu',
    actorRole: 'platform_admin',
    action: 'INTERPRETER_QUALIFICATION_VERIFIED',
    resourceType: 'interpreter_profile',
    resourceId: 'int-1',
    result: 'success',
    timestamp: '2026-08-01T10:14:22Z',
    securityMetadata: {
      ip: '197.156.104.12',
      userAgent: 'ELIP-Console/1.0',
      note: 'Verified Medical credential against Ethiopian Medical Association registry',
    },
  },
  {
    id: 'aud-002',
    correlationId: 'cor-88192a-02',
    actorId: 'usr-client-1',
    actorName: 'Dr. Solomon Bekele',
    actorRole: 'client',
    action: 'REQUEST_SUBMITTED',
    resourceType: 'interpretation_request',
    resourceId: 'REQ-2026-10821',
    result: 'success',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    securityMetadata: {
      ip: '197.156.98.54',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      note: 'Urgency: emergency; Category: healthcare',
    },
  },
  {
    id: 'aud-003',
    correlationId: 'cor-88192a-03',
    actorId: 'system',
    actorName: 'Dispatch Engine',
    actorRole: 'platform_admin',
    action: 'INTERPRETER_MATCHED_AND_ASSIGNED',
    resourceType: 'assignment',
    resourceId: 'asg-901',
    result: 'success',
    timestamp: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    securityMetadata: {
      note: 'Interpreter Chaltu Kebede matched based on native Oromo, healthcare cert, and live availability.',
    },
  },
  {
    id: 'aud-004',
    correlationId: 'cor-88192a-04',
    actorId: 'usr-client-1',
    actorName: 'Dr. Solomon Bekele',
    actorRole: 'client',
    action: 'UNKNOWN_LANGUAGE_ESCALATED',
    resourceType: 'interpretation_request',
    resourceId: 'REQ-2026-10824',
    result: 'success',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    securityMetadata: {
      note: 'Flagged as unknown language; routed directly to supervisor workspace per safety protocol.',
    },
  },
];

export function organizationKey(name: string) {
  return name.toLowerCase().replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

// In-Memory Database store instance with getter and mutation methods
class DatabaseStore {
  languages: SupportedLanguage[] = [...INITIAL_LANGUAGES];
  users: User[] = [...INITIAL_USERS];
  interpreters: InterpreterProfile[] = limitInterpreterDomains([...INITIAL_INTERPRETERS]);
  requests: InterpretationRequest[] = [...INITIAL_REQUESTS];
  assignments: Assignment[] = [...INITIAL_ASSIGNMENTS];
  sessions: InterpretationSession[] = [...INITIAL_SESSIONS];
  sessionParticipants: SessionParticipant[] = [];
  meetings: Meeting[] = [];
  completions: CompletionReport[] = [...INITIAL_COMPLETIONS];
  notifications: PlatformNotification[] = [...INITIAL_NOTIFICATIONS];
  auditLogs: AuditLog[] = [...INITIAL_AUDIT_LOGS];
  settings: PlatformSettings = { ...INITIAL_SETTINGS };

  // Passwords for accounts created by a platform admin, plus the built-in demo accounts.
  private passwords = new Map<string, string>();

  private interpreterSeen = new Map<string, number>();

  // Current active user session (simulates the authenticated context)
  currentUserId: string | null = 'usr-client-admin-1';

  noteInterpreterPresence(userId: string) {
    this.interpreterSeen.set(userId, Date.now());
  }

  refreshInterpreterPresence() {
    // Availability is controlled exclusively by the interpreter (ON/OFF toggle).
  }

  markInterpreterOffline(userId: string) {
    this.interpreterSeen.delete(userId);
  }

  private webSessions = new Map<string, string>();

  openWebSession(userId: string): string {
    const token = crypto.randomBytes(24).toString('hex');
    this.webSessions.set(token, userId);
    return token;
  }

  userForWebSession(token?: string | null): User | null {
    if (!token) return null;
    const userId = this.webSessions.get(token);
    if (!userId) return null;
    return this.users.find((user) => user.id === userId) || null;
  }

  closeWebSession(token?: string | null): User | null {
    if (!token) return null;
    const userId = this.webSessions.get(token);
    this.webSessions.delete(token);
    if (!userId) return null;
    const stillSignedIn = [...this.webSessions.values()].includes(userId);
    const user = this.users.find((item) => item.id === userId) || null;
    if (!stillSignedIn && user?.role === 'interpreter') this.markInterpreterOffline(userId);
    return user;
  }

  getCurrentUser(): User | null {
    if (!this.currentUserId) return null;
    const user = this.users.find(u => u.id === this.currentUserId);
    return user || null;
  }

  setCurrentUser(userId: string): User {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    this.currentUserId = userId;
    this.logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'USER_ROLE_SWITCH',
      resourceType: 'user_session',
      resourceId: user.id,
      result: 'success',
      securityMetadata: { note: `Switched active role perspective to ${user.role}` },
    });
    return user;
  }

  logout(): void {
    if (this.currentUserId) {
      const user = this.users.find(u => u.id === this.currentUserId);
      if (user) {
        this.logAudit({
          actorId: user.id,
          actorName: user.fullName,
          actorRole: user.role,
          action: 'USER_LOGOUT',
          resourceType: 'user_session',
          resourceId: user.id,
          result: 'success',
          securityMetadata: { note: 'User session logged out' },
        });
      }
    }
    this.currentUserId = null;
  }

  logAudit(entry: Omit<AuditLog, 'id' | 'correlationId' | 'timestamp'>) {
    const newLog: AuditLog = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      correlationId: `cor-${Math.random().toString(36).substring(2, 10)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.auditLogs.unshift(newLog);
    // keep maximum 500 audit logs in memory
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
    return newLog;
  }

  createNotification(notif: Omit<PlatformNotification, 'id' | 'createdAt'>) {
    const item: PlatformNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      ...notif,
    };
    this.notifications.unshift(item);
    return item;
  }

  notifyUser(userId: string, notif: Omit<PlatformNotification, 'id' | 'createdAt' | 'recipientId' | 'recipientRole'>) {
    const user = this.users.find((item) => item.id === userId);
    if (!user) return null;
    return this.createNotification({
      ...notif,
      recipientId: user.id,
      recipientRole: user.role,
    });
  }

  notifyRole(role: User['role'], notif: Omit<PlatformNotification, 'id' | 'createdAt' | 'recipientId' | 'recipientRole'>) {
    return this.users
      .filter((user) => user.role === role && user.status === 'active')
      .map((user) => this.notifyUser(user.id, notif))
      .filter(Boolean);
  }

  private mustChangePassword = new Set<string>();
  private organizationWorkplaces: Record<string, ServiceCategory> = {};
  private removedOrganizationKeys = new Set<string>();

  hasPassword(userId: string): boolean {
    const stored = this.passwords.get(userId);
    return Boolean(stored && isUsablePasswordRecord(stored));
  }

  checkPassword(userId: string, password: string): boolean {
    const stored = this.passwords.get(userId);
    const attempt = String(password || '');
    if (typeof stored !== 'string' || !stored || !attempt || !isUsablePasswordRecord(stored)) return false;
    if (stored.startsWith('pbkdf2_sha256$')) return verifyDjangoPbkdf2(attempt, stored);
    return stored === attempt;
  }

  requiresPasswordChange(userId: string): boolean {
    return this.mustChangePassword.has(userId);
  }

  rememberPassword(userId: string, password: string, temporary = false) {
    this.passwords.set(userId, hashPassword(password));
    if (temporary) this.mustChangePassword.add(userId);
    else this.mustChangePassword.delete(userId);
  }

  changePassword(userId: string, currentPassword: string, nextPassword: string) {
    if (!this.checkPassword(userId, currentPassword)) {
      throw new Error('The current password is not correct.');
    }
    const next = String(nextPassword || '');
    if (next.length < 8) throw new Error('Use at least 8 characters.');
    if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) {
      throw new Error('Use at least one letter and one number.');
    }
    if (next === currentPassword) {
      throw new Error('Choose a password that is different from the temporary one.');
    }
    this.rememberPassword(userId, next, false);
  }

  exportPasswordPolicy(): string[] {
    return [...this.mustChangePassword];
  }

  importPasswordPolicy(ids: unknown) {
    if (!Array.isArray(ids)) return;
    for (const id of ids) {
      if (typeof id === 'string' && id) this.mustChangePassword.add(id);
    }
  }

  exportWorkplaces(): Record<string, ServiceCategory> {
    return { ...this.organizationWorkplaces };
  }

  importWorkplaces(value: unknown) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const saved: Record<string, ServiceCategory> = {};
    for (const [name, workplace] of Object.entries(value as Record<string, unknown>)) {
      if (typeof workplace === 'string' && isWorkplace(workplace)) saved[name] = workplace;
    }
    this.organizationWorkplaces = saved;
    for (const user of this.users) {
      const workplace = saved[user.organizationName.trim().toLowerCase()];
      if (workplace) user.workplace = workplace;
    }
  }

  setOrganizationWorkplace(organizationName: string, workplace: ServiceCategory) {
    const key = organizationName.trim().toLowerCase();
    this.organizationWorkplaces[key] = workplace;
    for (const user of this.users) {
      if (user.organizationName.trim().toLowerCase() === key) user.workplace = workplace;
    }
  }

  workplaceFor(organizationName: string): ServiceCategory {
    const key = organizationName.trim().toLowerCase();
    return this.organizationWorkplaces[key] || workplaceFromName(organizationName);
  }

  createOrganizationAccounts(input: {
    organizationName: string;
    adminName: string;
    adminEmail: string;
    adminPassword: string;
    deskName: string;
    deskEmail: string;
    deskPassword: string;
    phone?: string;
    workplace?: ServiceCategory;
  }): { admin: User; desk: User } {
    const adminEmail = input.adminEmail.trim().toLowerCase();
    const deskEmail = input.deskEmail.trim().toLowerCase();
    if (adminEmail === deskEmail) {
      throw new Error('The organization admin and the triage desk need two different email addresses.');
    }
    const taken = this.users.some((user) => {
      const email = user.email.toLowerCase();
      return email === adminEmail || email === deskEmail;
    });
    if (taken) {
      throw new Error('That email is already registered. The earlier account was saved, so use a different email or share the temporary password you already chose.');
    }

    const now = new Date().toISOString();
    const phone = input.phone?.trim() || '';
    const organizationName = input.organizationName.trim();
    const workplace = input.workplace && isWorkplace(input.workplace)
      ? input.workplace
      : workplaceFromName(organizationName);
    this.organizationWorkplaces[organizationName.toLowerCase()] = workplace;
    const admin: User = {
      id: `usr-org-admin-${Date.now()}`,
      email: adminEmail,
      fullName: input.adminName.trim(),
      role: 'client',
      clientAccountType: 'organization_admin',
      phone,
      organizationName,
      workplace,
      status: 'active',
      createdAt: now,
    };
    const desk: User = {
      id: `usr-org-desk-${Date.now()}`,
      email: deskEmail,
      fullName: input.deskName.trim(),
      role: 'client',
      clientAccountType: 'common_terminal',
      phone,
      organizationName,
      workplace,
      status: 'active',
      createdAt: now,
    };
    this.users.push(admin, desk);
    this.rememberPassword(admin.id, input.adminPassword, true);
    this.rememberPassword(desk.id, input.deskPassword, true);
    return { admin, desk };
  }

  createInterpreterAccount(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    languages: string[];
    categories: ServiceCategory[];
  }): { user: User; profile: InterpreterProfile } {
    const email = input.email.trim().toLowerCase();
    const taken = this.users.some((user) => user.email.toLowerCase() === email)
      || this.interpreters.some((person) => person.email.toLowerCase() === email);
    if (taken) {
      throw new Error('An account with that email already exists.');
    }

    const now = new Date().toISOString();
    const user: User = {
      id: `usr-interp-${Date.now()}`,
      email,
      fullName: input.fullName.trim(),
      role: 'interpreter',
      phone: input.phone?.trim() || '',
      organizationName: 'National Accredited Interpreters Registry',
      status: 'active',
      createdAt: now,
    };
    const profile: InterpreterProfile = {
      id: `int-${Date.now()}`,
      userId: user.id,
      fullName: user.fullName,
      phone: user.phone,
      email,
      supportedLanguages: input.languages.map((languageCode) => ({
        languageCode,
        proficiency: 'professional' as const,
        pairDirection: 'bidirectional' as const,
      })),
      serviceCategories: input.categories,
      qualifications: [],
      verificationState: 'verified',
      availability: 'available',
      rating: 4.8,
      totalSessionsCompleted: 0,
    };
    this.users.push(user);
    this.interpreters.push(profile);
    this.rememberPassword(user.id, input.password, true);
    return { user, profile };
  }

  createSupervisorAccount(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }): User {
    const email = input.email.trim().toLowerCase();
    if (this.users.some((user) => user.email.toLowerCase() === email)) {
      throw new Error('An account with that email already exists.');
    }
    const user: User = {
      id: `usr-super-${Date.now()}`,
      email,
      fullName: input.fullName.trim(),
      role: 'supervisor',
      phone: input.phone?.trim() || '',
      organizationName: 'ORZO Dispatch',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    this.rememberPassword(user.id, input.password, true);
    return user;
  }

  exportPasswords(): Record<string, string> {
    return Object.fromEntries(this.passwords);
  }

  importPasswords(record: Record<string, string> | null | undefined) {
    if (!record) return;
    for (const [userId, password] of Object.entries(record)) {
      if (userId && typeof password === 'string' && password) this.passwords.set(userId, password);
    }
  }

  /**
   * Built-in desks such as triage sign in with orzo.
   * A leftover hash must not keep that password from working.
   * Other built-in accounts get orzo only when no real password was stored.
   */
  ensureDemoAccess() {
    const demoEmails = new Set(INITIAL_USERS.map((user) => user.email.toLowerCase()));
    const deskEmails = new Set(
      INITIAL_USERS
        .filter((user) => user.clientAccountType === 'common_terminal')
        .map((user) => user.email.toLowerCase()),
    );
    for (const seed of INITIAL_USERS) {
      if (seed.clientAccountType !== 'common_terminal') continue;
      if (this.isOrganizationRemoved(seed.organizationName)) continue;
      if (this.users.some((user) => user.email.trim().toLowerCase() === seed.email.toLowerCase())) continue;
      this.users.push({ ...seed });
    }
    for (const user of this.users) {
      const email = user.email.trim().toLowerCase();
      if (!demoEmails.has(email)) continue;
      if (user.role === 'client' && this.isOrganizationRemoved(user.organizationName || '')) continue;
      if (deskEmails.has(email)) {
        if (!this.checkPassword(user.id, 'orzo')) this.rememberPassword(user.id, 'orzo', false);
        continue;
      }
      if (this.hasPassword(user.id)) continue;
      this.rememberPassword(user.id, 'orzo', false);
    }
  }

  removeAccounts(userIds: string[]) {
    const ids = new Set(userIds);
    this.users = this.users.filter((user) => !ids.has(user.id));
    this.interpreters = this.interpreters.filter((person) => !ids.has(person.userId));
    for (const id of ids) {
      this.passwords.delete(id);
      this.mustChangePassword.delete(id);
    }
  }

  isOrganizationRemoved(name: string) {
    return this.removedOrganizationKeys.has(organizationKey(name || ''));
  }

  exportRemovedOrganizations(): string[] {
    return [...this.removedOrganizationKeys];
  }

  importRemovedOrganizations(value: unknown) {
    if (!Array.isArray(value)) return;
    for (const item of value) {
      if (typeof item === 'string' && item) this.removedOrganizationKeys.add(item);
    }
  }

  forgetOrganization(organizationName: string) {
    const key = organizationKey(organizationName);
    if (!key) return null;
    const members = this.users.filter(
      (user) => user.role === 'client' && organizationKey(user.organizationName || '') === key,
    );
    const memberIds = new Set(members.map((user) => user.id));
    const requestRefs = new Set(
      this.requests
        .filter((request) => organizationKey(request.organizationName || '') === key || memberIds.has(request.requesterId))
        .map((request) => request.reference),
    );
    if (memberIds.size === 0 && requestRefs.size === 0) return null;

    this.removedOrganizationKeys.add(key);
    const sessionIds = new Set(
      this.sessions
        .filter((session) => requestRefs.has(session.requestReference) || organizationKey(session.organizationName || '') === key)
        .map((session) => session.id),
    );
    this.requests = this.requests.filter((request) => !requestRefs.has(request.reference));
    this.sessions = this.sessions.filter((session) => !sessionIds.has(session.id));
    this.assignments = this.assignments.filter((item) => !requestRefs.has(item.requestReference));
    this.completions = this.completions.filter((item) => !requestRefs.has(item.requestReference));
    this.sessionParticipants = this.sessionParticipants.filter(
      (item) => !sessionIds.has(item.sessionId) && !memberIds.has(item.userId),
    );
    this.notifications = this.notifications.filter((item) => {
      if (memberIds.has(item.recipientId)) return false;
      const blob = `${item.title} ${item.message} ${item.actionUrl || ''}`;
      for (const reference of requestRefs) {
        if (blob.includes(reference)) return false;
      }
      return true;
    });
    this.meetings = this.meetings.flatMap((meeting) => {
      if (memberIds.has(meeting.creatorId)) return [];
      const participants = meeting.participants.filter((person) => !memberIds.has(person.accountId));
      if (participants.length === 0) return [];
      return [{ ...meeting, participants }];
    });
    for (const stored of Object.keys(this.organizationWorkplaces)) {
      if (organizationKey(stored) === key) delete this.organizationWorkplaces[stored];
    }
    for (const [token, userId] of this.webSessions) {
      if (memberIds.has(userId)) this.webSessions.delete(token);
    }
    if (this.currentUserId && memberIds.has(this.currentUserId)) this.currentUserId = null;
    this.removeAccounts([...memberIds]);
    return { accounts: memberIds.size, requests: requestRefs.size, sessions: sessionIds.size };
  }
}

export function isUsablePasswordRecord(value: string): boolean {
  if (!value) return false;
  if (!value.startsWith('pbkdf2_')) return true;
  return djangoHashShape(value);
}

function djangoHashShape(encoded: string): boolean {
  const parts = encoded.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1 || !parts[2]) return false;
  const hash = Buffer.from(parts[3], 'base64');
  return hash.length >= 32 && parts[3].length >= 40;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('base64url');
  const iterations = 260000;
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256').toString('base64');
  return `pbkdf2_sha256$${iterations}$${salt}$${hash}`;
}

function verifyDjangoPbkdf2(password: string, encoded: string): boolean {
  if (!djangoHashShape(encoded)) return false;
  const [, iterationText, salt, encodedHash] = encoded.split('$');
  const expected = Buffer.from(encodedHash, 'base64');
  const actual = crypto.pbkdf2Sync(password, salt, Number(iterationText), expected.length, 'sha256');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export const db = new DatabaseStore();
db.ensureDemoAccess();
