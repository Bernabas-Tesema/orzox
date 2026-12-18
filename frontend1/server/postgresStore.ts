import pg from 'pg';
import { db, INITIAL_INTERPRETERS, INITIAL_LANGUAGES, INITIAL_REQUESTS, INITIAL_SESSIONS, INITIAL_USERS, isSupportedLanguageCode, isUsablePasswordRecord, limitInterpreterDomains } from './db';
import type { InterpreterProfile, InterpretationRequest, InterpretationSession, User } from './types';

const { Pool } = pg;

const poolOptions = {
  connectionTimeoutMillis: 8000,
  query_timeout: 60000,
  statement_timeout: 60000,
};
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, ...poolOptions })
  : new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: String(process.env.DB_PASSWORD ?? ''),
      database: process.env.DB_NAME || 'orzo_db',
      ...poolOptions,
    });

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let persistRunning = false;
let persistDirty = false;
let connected = false;

async function widenPortalColumns(client: pg.PoolClient) {
  const statements = [
    'ALTER TABLE api_language ALTER COLUMN code TYPE varchar(32)',
    'ALTER TABLE api_language ALTER COLUMN script TYPE varchar(32)',
    'ALTER TABLE api_account ALTER COLUMN phone TYPE varchar(80)',
    'ALTER TABLE api_account ALTER COLUMN password_hash TYPE varchar(512)',
    'ALTER TABLE api_account ALTER COLUMN organization_name TYPE varchar(240)',
    'ALTER TABLE api_interpreter ALTER COLUMN phone TYPE varchar(80)',
    'ALTER TABLE api_interpretationrequest ALTER COLUMN reference TYPE varchar(64)',
    'ALTER TABLE api_interpretationrequest ALTER COLUMN active_session_id TYPE varchar(64)',
    'ALTER TABLE api_interpretationrequest ALTER COLUMN source_language TYPE varchar(32)',
    'ALTER TABLE api_interpretationrequest ALTER COLUMN target_language TYPE varchar(32)',
    'ALTER TABLE api_interpretationrequest ALTER COLUMN requester_phone TYPE varchar(80)',
    'ALTER TABLE api_interpretationsession ALTER COLUMN id TYPE varchar(64)',
    'ALTER TABLE api_interpretationsession ALTER COLUMN request_reference TYPE varchar(64)',
    'ALTER TABLE api_interpretationsession ALTER COLUMN session_token TYPE varchar(160)',
    'ALTER TABLE api_interpretationsession ALTER COLUMN source_language TYPE varchar(32)',
    'ALTER TABLE api_interpretationsession ALTER COLUMN target_language TYPE varchar(32)',
  ];
  for (const sql of statements) {
    try {
      await client.query(sql);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Column widen skipped (${message}): ${sql}`);
    }
  }
}

function applyEnvAdminPassword() {
  const email = String(process.env.PLATFORM_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.PLATFORM_ADMIN_PASSWORD || '');
  if (!email || !password.trim()) return;
  let user = db.users.find((account) => account.email.toLowerCase() === email);
  if (!user) {
    user = {
      id: 'usr-platform-env',
      email,
      fullName: 'Platform Administrator',
      role: 'platform_admin',
      phone: '',
      organizationName: 'ORZO',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    console.log(`Created platform administrator ${email} from .env.`);
  }
  db.importPasswords({ [user.id]: password });
}

function iso(value: unknown): string {
  if (!value) return new Date().toISOString();
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function mapUser(row: Record<string, unknown>): User {
  const accountType = String(row.client_account_type || '');
  return {
    id: String(row.id),
    email: String(row.email || '').trim(),
    fullName: String(row.full_name),
    role: row.role as User['role'],
    clientAccountType: accountType ? (accountType as User['clientAccountType']) : undefined,
    phone: String(row.phone || ''),
    organizationName: String(row.organization_name || ''),
    status: (row.status as User['status']) || 'active',
    createdAt: iso(row.created_at),
  };
}

function mapLanguages(raw: unknown): InterpreterProfile['supportedLanguages'] {
  const items = asArray<unknown>(raw);
  return items.map((item) => {
    if (typeof item === 'string') {
      return { languageCode: item, proficiency: 'professional' as const, pairDirection: 'bidirectional' as const };
    }
    const record = item as InterpreterProfile['supportedLanguages'][number];
    return {
      languageCode: record.languageCode,
      proficiency: record.proficiency || 'professional',
      pairDirection: record.pairDirection || 'bidirectional',
    };
  });
}

function mapRequest(row: Record<string, unknown>): InterpretationRequest {
  return {
    reference: String(row.reference),
    requesterId: String(row.requester_id || ''),
    requesterName: String(row.requester_name || ''),
    requesterPhone: String(row.requester_phone || ''),
    organizationName: String(row.organization_name || ''),
    sourceLanguage: String(row.source_language || 'amh'),
    targetLanguage: String(row.target_language || 'amh'),
    isUnknownLanguage: Boolean(row.is_unknown_language),
    unknownLanguageNotes: row.unknown_language_notes ? String(row.unknown_language_notes) : undefined,
    serviceCategory: String(row.service_category || 'healthcare') as InterpretationRequest['serviceCategory'],
    urgency: String(row.urgency || 'standard') as InterpretationRequest['urgency'],
    modality: String(row.modality || 'audio') as InterpretationRequest['modality'],
    scheduleType: String(row.schedule_type || 'immediate') as InterpretationRequest['scheduleType'],
    scheduledTime: row.scheduled_time ? String(row.scheduled_time) : undefined,
    status: String(row.status || 'submitted') as InterpretationRequest['status'],
    minRoutingContext: String(row.min_routing_context || ''),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    assignedInterpreterId: row.assigned_interpreter_id ? String(row.assigned_interpreter_id) : undefined,
    assignedInterpreterName: row.assigned_interpreter_name ? String(row.assigned_interpreter_name) : undefined,
    activeSessionId: row.active_session_id ? String(row.active_session_id) : undefined,
    cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : undefined,
    escalationReason: row.escalation_reason ? String(row.escalation_reason) : undefined,
  };
}

function mapSession(row: Record<string, unknown>, requests: InterpretationRequest[]): InterpretationSession {
  const request = requests.find((item) => item.reference === row.request_reference);
  return {
    id: String(row.id),
    requestReference: String(row.request_reference || ''),
    sessionToken: String(row.session_token || ''),
    status: String(row.status || 'created') as InterpretationSession['status'],
    communicationMode: String(row.communication_mode || 'audio') as InterpretationSession['communicationMode'],
    lowBandwidthMode: row.low_bandwidth_mode !== false,
    recordingEnabled: Boolean(row.recording_enabled),
    durationSeconds: Number(row.duration_seconds || 0),
    interpreterId: request?.assignedInterpreterId,
    interpreterName: row.interpreter_name ? String(row.interpreter_name) : undefined,
    clientId: request?.requesterId || '',
    clientName: String(row.client_name || ''),
    organizationName: String(row.organization_name || ''),
    sourceLanguage: String(row.source_language || 'amh'),
    targetLanguage: String(row.target_language || 'amh'),
    serviceCategory: String(row.service_category || 'healthcare') as InterpretationSession['serviceCategory'],
    connectionHealth: (row.connection_health as InterpretationSession['connectionHealth']) || 'optimal',
    authorizedParticipantIds: request?.requesterId ? [request.requesterId] : [],
  };
}

async function loadDocuments(client: pg.PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS portal_document (
      key TEXT PRIMARY KEY,
      payload JSONB NOT NULL
    )
  `);
  const result = await client.query('SELECT key, payload FROM portal_document');
  const docs = new Map(result.rows.map((row) => [String(row.key), row.payload]));
  if (docs.has('assignments')) db.assignments = docs.get('assignments');
  if (docs.has('completions')) db.completions = docs.get('completions');
  if (docs.has('notifications')) db.notifications = docs.get('notifications');
  if (docs.has('auditLogs')) db.auditLogs = docs.get('auditLogs');
  if (docs.has('settings')) db.settings = { ...db.settings, ...docs.get('settings') };
  if (docs.has('sessionParticipants')) db.sessionParticipants = docs.get('sessionParticipants');
  db.importPasswords(docs.get('passwords'));
  db.importPasswordPolicy(docs.get('passwordPolicy'));
  db.importWorkplaces(docs.get('workplaces'));
  db.importRemovedOrganizations(docs.get('removedOrganizations'));
}

export async function connectPortalDatabase(): Promise<boolean> {
  let client: pg.PoolClient;
  try {
    client = await pool.connect();
  } catch (error) {
    console.error('PostgreSQL connection failed. The portal is using its built-in records.', error);
    db.ensureDemoAccess();
    return false;
  }

  try {
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS qualifications JSONB NOT NULL DEFAULT '[]'::jsonb`);
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS total_sessions_completed INTEGER NOT NULL DEFAULT 0`);
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS workstation TEXT NOT NULL DEFAULT ''`);
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT ''`);
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS preferred_mode TEXT NOT NULL DEFAULT 'audio'`);
    await client.query(`ALTER TABLE api_interpreter ADD COLUMN IF NOT EXISTS about_note TEXT NOT NULL DEFAULT ''`);
    await widenPortalColumns(client);

    const accounts = await client.query('SELECT * FROM api_account');
    if (accounts.rowCount === 0) {
      console.warn('PostgreSQL orzo_db has no accounts. The portal is using its built-in records.');
      applyEnvAdminPassword();
      db.ensureDemoAccess();
      return false;
    }

    const interpreters = await client.query('SELECT * FROM api_interpreter');
    const requests = await client.query('SELECT * FROM api_interpretationrequest');
    const sessions = await client.query('SELECT * FROM api_interpretationsession');

    const users = accounts.rows.map((row) => mapUser(row));
    for (const supervisor of INITIAL_USERS.filter((user) => user.role === 'supervisor')) {
      if (!users.some((user) => user.role === 'supervisor' || user.email === supervisor.email)) {
        users.push(supervisor);
      }
    }

    const allowedCodes = INITIAL_LANGUAGES.map((language) => language.code);
    await client.query(
      `UPDATE api_language SET is_active = false WHERE NOT (code = ANY($1::text[]))`,
      [allowedCodes],
    );
    for (const language of INITIAL_LANGUAGES) {
      await client.query(
        `INSERT INTO api_language (code, name, native_name, script, variants, is_active)
         VALUES ($1,$2,$3,$4,$5::jsonb,true)
         ON CONFLICT (code) DO UPDATE SET
           name = EXCLUDED.name,
           native_name = EXCLUDED.native_name,
           script = EXCLUDED.script,
           variants = EXCLUDED.variants,
           is_active = true`,
        [language.code, language.name, language.nativeName, language.script, JSON.stringify(language.variants || [])],
      );
    }
    db.languages = INITIAL_LANGUAGES.map((language) => ({ ...language, variants: [...(language.variants || [])] }));

    const profiles: InterpreterProfile[] = interpreters.rows.map((row) => {
      const email = String(row.email || '').toLowerCase();
      let user = users.find((item) => item.email.toLowerCase() === email);
      if (!user) {
        user = {
          id: String(row.id),
          email,
          fullName: String(row.full_name),
          role: 'interpreter',
          phone: String(row.phone || ''),
          organizationName: 'National Accredited Interpreters Registry',
          status: 'active',
          createdAt: new Date().toISOString(),
        };
        users.push(user);
      }
      const rich = INITIAL_INTERPRETERS.find((item) => item.id === row.id || item.email.toLowerCase() === email);
      const storedLanguages = mapLanguages(row.languages);
      const storedQualifications = asArray<InterpreterProfile['qualifications'][number]>(row.qualifications);
      const storedCategories = asArray<InterpreterProfile['serviceCategories'][number]>(row.categories);
      return {
        id: String(row.id),
        userId: user.id,
        fullName: String(row.full_name),
        phone: String(row.phone || ''),
        email,
        supportedLanguages: (storedLanguages.length ? storedLanguages : rich?.supportedLanguages || [])
          .filter((item) => isSupportedLanguageCode(item.languageCode)),
        serviceCategories: storedCategories.length ? storedCategories : rich?.serviceCategories || [],
        qualifications: storedQualifications.length ? storedQualifications : rich?.qualifications || [],
        verificationState: row.verification_state || rich?.verificationState || 'verified',
        availability: row.availability || rich?.availability || 'offline',
        rating: Number(row.rating || rich?.rating || 0),
        totalSessionsCompleted: Number(row.total_sessions_completed || rich?.totalSessionsCompleted || 0),
        currentWorkstation: row.workstation ? String(row.workstation) : rich?.currentWorkstation,
        photoUrl: row.photo_url ? String(row.photo_url) : undefined,
        preferredMode: row.preferred_mode === 'video' ? 'video' : 'audio',
        aboutNote: row.about_note ? String(row.about_note) : '',
      };
    });

    const dbRequests = requests.rows.map((row) => mapRequest(row));
    const requestRefs = new Set(dbRequests.map((request) => request.reference));
    db.requests = [...dbRequests, ...INITIAL_REQUESTS.filter((request) => !requestRefs.has(request.reference))];

    const dbSessions = sessions.rows.map((row) => mapSession(row, db.requests));
    const sessionIds = new Set(dbSessions.map((session) => session.id));
    db.sessions = [...dbSessions, ...INITIAL_SESSIONS.filter((session) => !sessionIds.has(session.id))];
    db.users = users.filter((user, index, list) => list.findIndex((item) => item.email.toLowerCase() === user.email.toLowerCase()) === index);
    db.interpreters = limitInterpreterDomains(profiles.length ? profiles : [...INITIAL_INTERPRETERS]);

    if (db.currentUserId && !db.users.some((user) => user.id === db.currentUserId)) {
      db.currentUserId = null;
    }

    await loadDocuments(client);
    const removedSeedRequests = new Set(
      INITIAL_REQUESTS
        .filter((request) => db.isOrganizationRemoved(request.organizationName))
        .map((request) => request.reference),
    );
    const storedRequestRefs = new Set(dbRequests.map((request) => request.reference));
    db.requests = db.requests.filter(
      (request: InterpretationRequest) => !removedSeedRequests.has(request.reference) || storedRequestRefs.has(request.reference),
    );
    const removedSeedSessions = new Set(
      INITIAL_SESSIONS
        .filter((session) => db.isOrganizationRemoved(session.organizationName) || removedSeedRequests.has(session.requestReference))
        .map((session) => session.id),
    );
    const storedSessionIds = new Set(dbSessions.map((session) => session.id));
    db.sessions = db.sessions.filter(
      (session: InterpretationSession) => !removedSeedSessions.has(session.id) || storedSessionIds.has(session.id),
    );
    if (
      db.settings.systemBannerNotice ===
      'Platform operational across Addis Ababa, Oromia, Tigray, Somali, and Sidama regional health & judicial hubs.'
    ) {
      db.settings.systemBannerNotice = '';
    }
    for (const row of accounts.rows) {
      const storedPassword = String(row.password_hash || '');
      const email = String(row.email || '').trim().toLowerCase();
      const user = db.users.find((item) => item.email.trim().toLowerCase() === email);
      if (!user) continue;
      if (row.must_change_password === true) db.importPasswordPolicy([user.id]);
      if (!isUsablePasswordRecord(storedPassword)) continue;
      const rowId = String(row.id);
      if (rowId === user.id || !db.hasPassword(user.id)) {
        db.importPasswords({ [user.id]: storedPassword });
      }
    }
    applyEnvAdminPassword();
    db.ensureDemoAccess();
    connected = true;
    console.log(
      `Portal connected to PostgreSQL ${process.env.DB_NAME || 'orzo_db'}: ${db.users.length} accounts, ${db.requests.length} requests, ${db.interpreters.length} interpreters.`,
    );
    try {
      await persistPortalDatabase(client);
    } catch (error) {
      console.error('Portal data loaded. The first database save will retry on the next change.', error);
    }
    return true;
  } catch (error) {
    console.error('PostgreSQL connection failed. The portal is using its built-in records.', error);
    applyEnvAdminPassword();
    db.ensureDemoAccess();
    return false;
  } finally {
    client.release();
  }
}

async function upsertRows(client: pg.PoolClient, sql: string, rows: unknown[]) {
  if (rows.length === 0) return;
  await client.query(sql, [JSON.stringify(rows)]);
}

async function deleteRowsNotIn(client: pg.PoolClient, table: string, column: string, ids: string[]) {
  if ((table === 'api_account' || table === 'api_interpreter') && ids.length === 0) return;
  await client.query(`DELETE FROM ${table} WHERE NOT (${column} = ANY($1::text[]))`, [ids]);
}

async function persistPortalDatabase(existing?: pg.PoolClient) {
  if (!connected) return;
  const client = existing || (await pool.connect());
  try {
    await client.query('BEGIN');
    const passwords = db.exportPasswords();
    await upsertRows(
      client,
      `INSERT INTO api_account (id, email, full_name, role, client_account_type, phone, organization_name, status, password_hash, must_change_password, created_at)
       SELECT id, email, full_name, role, client_account_type, phone, organization_name, status, password_hash, must_change_password, created_at
       FROM jsonb_to_recordset($1::jsonb) AS x(
         id text, email text, full_name text, role text, client_account_type text, phone text,
         organization_name text, status text, password_hash text, must_change_password boolean, created_at timestamptz
       )
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         full_name = EXCLUDED.full_name,
         role = EXCLUDED.role,
         client_account_type = EXCLUDED.client_account_type,
         phone = EXCLUDED.phone,
         organization_name = EXCLUDED.organization_name,
         status = EXCLUDED.status,
         must_change_password = EXCLUDED.must_change_password,
         password_hash = CASE
           WHEN EXCLUDED.password_hash <> '' THEN EXCLUDED.password_hash
           ELSE api_account.password_hash
         END`,
      db.users.map((user) => ({
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        role: user.role,
        client_account_type: user.clientAccountType || '',
        phone: user.phone || '',
        organization_name: user.organizationName || 'ORZO',
        status: user.status,
        password_hash: passwords[user.id] || '',
        must_change_password: Boolean(db.requiresPasswordChange(user.id)),
        created_at: user.createdAt || new Date().toISOString(),
      })),
    );
    await upsertRows(
      client,
      `INSERT INTO api_language (code, name, native_name, script, variants, is_active)
       SELECT code, name, native_name, script, variants, is_active
       FROM jsonb_to_recordset($1::jsonb) AS x(
         code text, name text, native_name text, script text, variants jsonb, is_active boolean
       )
       ON CONFLICT (code) DO UPDATE SET
         name = EXCLUDED.name,
         native_name = EXCLUDED.native_name,
         script = EXCLUDED.script,
         variants = EXCLUDED.variants,
         is_active = EXCLUDED.is_active`,
      db.languages.map((language) => ({
        code: language.code,
        name: language.name,
        native_name: language.nativeName,
        script: language.script,
        variants: language.variants || [],
        is_active: Boolean(language.isActive),
      })),
    );
    await upsertRows(
      client,
      `INSERT INTO api_interpreter (
         id, full_name, phone, email, languages, categories, availability, verification_state, rating,
         qualifications, total_sessions_completed, workstation, photo_url, preferred_mode, about_note
       )
       SELECT id, full_name, phone, email, languages, categories, availability, verification_state, rating,
              qualifications, total_sessions_completed, workstation, photo_url, preferred_mode, about_note
       FROM jsonb_to_recordset($1::jsonb) AS x(
         id text, full_name text, phone text, email text, languages jsonb, categories jsonb,
         availability text, verification_state text, rating numeric, qualifications jsonb,
         total_sessions_completed integer, workstation text, photo_url text, preferred_mode text, about_note text
       )
       ON CONFLICT (id) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         phone = EXCLUDED.phone,
         email = EXCLUDED.email,
         languages = EXCLUDED.languages,
         categories = EXCLUDED.categories,
         availability = EXCLUDED.availability,
         verification_state = EXCLUDED.verification_state,
         rating = EXCLUDED.rating,
         qualifications = EXCLUDED.qualifications,
         total_sessions_completed = EXCLUDED.total_sessions_completed,
         workstation = EXCLUDED.workstation,
         photo_url = EXCLUDED.photo_url,
         preferred_mode = EXCLUDED.preferred_mode,
         about_note = EXCLUDED.about_note`,
      db.interpreters.map((interpreter) => ({
        id: interpreter.id,
        full_name: interpreter.fullName,
        phone: interpreter.phone || '',
        email: interpreter.email,
        languages: interpreter.supportedLanguages,
        categories: interpreter.serviceCategories,
        availability: interpreter.availability,
        verification_state: interpreter.verificationState,
        rating: interpreter.rating,
        qualifications: interpreter.qualifications || [],
        total_sessions_completed: interpreter.totalSessionsCompleted || 0,
        workstation: interpreter.currentWorkstation || '',
        photo_url: interpreter.photoUrl || '',
        preferred_mode: interpreter.preferredMode === 'video' ? 'video' : 'audio',
        about_note: interpreter.aboutNote || '',
      })),
    );
    await upsertRows(
      client,
      `INSERT INTO api_interpretationrequest (
         reference, requester_id, requester_name, requester_phone, organization_name,
         source_language, target_language, is_unknown_language, unknown_language_notes,
         service_category, urgency, modality, schedule_type, scheduled_time, status,
         min_routing_context, created_at, updated_at, assigned_interpreter_id,
         assigned_interpreter_name, active_session_id, cancellation_reason, escalation_reason
       )
       SELECT reference, requester_id, requester_name, requester_phone, organization_name,
              source_language, target_language, is_unknown_language, unknown_language_notes,
              service_category, urgency, modality, schedule_type, scheduled_time, status,
              min_routing_context, created_at, updated_at, assigned_interpreter_id,
              assigned_interpreter_name, active_session_id, cancellation_reason, escalation_reason
       FROM jsonb_to_recordset($1::jsonb) AS x(
         reference text, requester_id text, requester_name text, requester_phone text, organization_name text,
         source_language text, target_language text, is_unknown_language boolean, unknown_language_notes text,
         service_category text, urgency text, modality text, schedule_type text, scheduled_time timestamptz, status text,
         min_routing_context text, created_at timestamptz, updated_at timestamptz, assigned_interpreter_id text,
         assigned_interpreter_name text, active_session_id text, cancellation_reason text, escalation_reason text
       )
       ON CONFLICT (reference) DO UPDATE SET
         status = EXCLUDED.status,
         updated_at = EXCLUDED.updated_at,
         assigned_interpreter_id = EXCLUDED.assigned_interpreter_id,
         assigned_interpreter_name = EXCLUDED.assigned_interpreter_name,
         active_session_id = EXCLUDED.active_session_id,
         source_language = EXCLUDED.source_language,
         target_language = EXCLUDED.target_language,
         is_unknown_language = EXCLUDED.is_unknown_language,
         unknown_language_notes = EXCLUDED.unknown_language_notes,
         service_category = EXCLUDED.service_category,
         urgency = EXCLUDED.urgency,
         modality = EXCLUDED.modality,
         schedule_type = EXCLUDED.schedule_type,
         scheduled_time = EXCLUDED.scheduled_time,
         min_routing_context = EXCLUDED.min_routing_context,
         cancellation_reason = EXCLUDED.cancellation_reason,
         escalation_reason = EXCLUDED.escalation_reason`,
      db.requests.map((request) => ({
        reference: request.reference,
        requester_id: request.requesterId,
        requester_name: request.requesterName,
        requester_phone: request.requesterPhone || '',
        organization_name: request.organizationName || 'ORZO',
        source_language: request.sourceLanguage,
        target_language: request.targetLanguage,
        is_unknown_language: Boolean(request.isUnknownLanguage),
        unknown_language_notes: request.unknownLanguageNotes || '',
        service_category: request.serviceCategory,
        urgency: request.urgency,
        modality: request.modality,
        schedule_type: request.scheduleType,
        scheduled_time: request.scheduledTime || null,
        status: request.status,
        min_routing_context: request.minRoutingContext || '',
        created_at: request.createdAt,
        updated_at: request.updatedAt,
        assigned_interpreter_id: request.assignedInterpreterId || null,
        assigned_interpreter_name: request.assignedInterpreterName || null,
        active_session_id: request.activeSessionId || null,
        cancellation_reason: request.cancellationReason || null,
        escalation_reason: request.escalationReason || null,
      })),
    );
    await upsertRows(
      client,
      `INSERT INTO api_interpretationsession (
         id, request_reference, session_token, status, communication_mode, low_bandwidth_mode,
         recording_enabled, duration_seconds, interpreter_name, client_name, organization_name,
         source_language, target_language, service_category, connection_health,
         authorized_participant_ids
       )
       SELECT id, request_reference, session_token, status, communication_mode, low_bandwidth_mode,
              recording_enabled, duration_seconds, interpreter_name, client_name, organization_name,
              source_language, target_language, service_category, connection_health,
              authorized_participant_ids
       FROM jsonb_to_recordset($1::jsonb) AS x(
         id text, request_reference text, session_token text, status text, communication_mode text,
         low_bandwidth_mode boolean, recording_enabled boolean, duration_seconds integer,
         interpreter_name text, client_name text, organization_name text, source_language text,
         target_language text, service_category text, connection_health text, authorized_participant_ids jsonb
       )
       ON CONFLICT (id) DO UPDATE SET
         status = EXCLUDED.status,
         communication_mode = EXCLUDED.communication_mode,
         low_bandwidth_mode = EXCLUDED.low_bandwidth_mode,
         recording_enabled = EXCLUDED.recording_enabled,
         duration_seconds = EXCLUDED.duration_seconds,
         interpreter_name = EXCLUDED.interpreter_name,
         client_name = EXCLUDED.client_name,
         source_language = EXCLUDED.source_language,
         target_language = EXCLUDED.target_language,
         service_category = EXCLUDED.service_category,
         connection_health = EXCLUDED.connection_health,
         authorized_participant_ids = EXCLUDED.authorized_participant_ids`,
      db.sessions.map((session) => ({
        id: session.id,
        request_reference: session.requestReference,
        session_token: session.sessionToken || `SES-TOKEN-${session.id}`,
        status: session.status,
        communication_mode: session.communicationMode,
        low_bandwidth_mode: Boolean(session.lowBandwidthMode),
        recording_enabled: Boolean(session.recordingEnabled),
        duration_seconds: session.durationSeconds || 0,
        interpreter_name: session.interpreterName || '',
        client_name: session.clientName || 'Client',
        organization_name: session.organizationName || 'ORZO',
        source_language: session.sourceLanguage,
        target_language: session.targetLanguage,
        service_category: session.serviceCategory,
        connection_health: session.connectionHealth,
        authorized_participant_ids: session.authorizedParticipantIds || [],
      })),
    );
    const documents: Record<string, unknown> = {
      assignments: db.assignments,
      completions: db.completions,
      notifications: db.notifications,
      auditLogs: db.auditLogs,
      settings: db.settings,
      sessionParticipants: db.sessionParticipants,
      passwords: db.exportPasswords(),
      passwordPolicy: db.exportPasswordPolicy(),
      workplaces: db.exportWorkplaces(),
      removedOrganizations: db.exportRemovedOrganizations(),
    };
    await upsertRows(
      client,
      `INSERT INTO portal_document (key, payload)
       SELECT key, payload
       FROM jsonb_to_recordset($1::jsonb) AS x(key text, payload jsonb)
       ON CONFLICT (key) DO UPDATE SET payload = EXCLUDED.payload`,
      Object.entries(documents).map(([key, payload]) => ({ key, payload })),
    );
    await deleteRowsNotIn(client, 'api_account', 'id', db.users.map((user) => user.id));
    await deleteRowsNotIn(client, 'api_interpreter', 'id', db.interpreters.map((person) => person.id));
    await deleteRowsNotIn(client, 'api_interpretationrequest', 'reference', db.requests.map((request) => request.reference));
    await deleteRowsNotIn(client, 'api_interpretationsession', 'id', db.sessions.map((session) => session.id));
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    console.error('Failed to save portal data to PostgreSQL:', error);
    throw error;
  } finally {
    if (!existing) client.release();
  }
}

async function drainPortalPersist() {
  if (persistRunning) return;
  persistRunning = true;
  try {
    while (persistDirty) {
      persistDirty = false;
      await persistPortalDatabase();
    }
  } catch (error) {
    console.error('Portal persist failed:', error);
  } finally {
    persistRunning = false;
    if (persistDirty) schedulePortalPersist();
  }
}

export function schedulePortalPersist() {
  if (!connected) return;
  persistDirty = true;
  if (persistRunning || persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void drainPortalPersist();
  }, 400);
}

export function flushPortalPersist() {
  schedulePortalPersist();
  return Promise.resolve();
}
