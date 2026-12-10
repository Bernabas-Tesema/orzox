import { db } from './db';
import {
  InterpretationRequest,
  InterpreterProfile,
  Assignment,
  InterpretationSession,
  UrgencyLevel
} from './types';

/**
 * Finds eligible interpreters based on SRS FR-028 & FR-029:
 * 1. Verified status required (unverified/suspended interpreters excluded per FR-013)
 * 2. Availability status must be 'available'
 * 3. Exact language pair: the interpreter must have both the caller language and the staff language
 * 4. Qualification in service category preferred/required for high stakes (e.g. healthcare, legal_court)
 */
export function findEligibleInterpreters(request: InterpretationRequest): {
  interpreter: InterpreterProfile;
  score: number;
  matchReasons: string[];
}[] {
  if (request.isUnknownLanguage) {
    // Per FR-017 & FR-018: Never guess or auto-match unknown languages. Must route to coordinator.
    return [];
  }

  const results: { interpreter: InterpreterProfile; score: number; matchReasons: string[] }[] = [];

  for (const interpreter of db.interpreters) {
    // Check verification status
    if (interpreter.verificationState !== 'verified') {
      continue;
    }

    // Check availability. An interpreter inside a group call is not free for a one-to-one call.
    if (interpreter.availability !== 'available' || interpreterUserInGroupCall(interpreter.userId)) {
      continue;
    }

    let score = 0;
    const matchReasons: string[] = [];

    // Both sides of the requested pair are required. One language is not enough.
    const hasSource = interpreter.supportedLanguages.find(
      l => l.languageCode.toLowerCase() === request.sourceLanguage.toLowerCase()
    );

    if (!interpreterCoversLanguagePair(interpreter, request.sourceLanguage, request.targetLanguage)) {
      continue;
    }

    score += 50;
    matchReasons.push(`Certified pair: ${request.sourceLanguage.toUpperCase()} <-> ${request.targetLanguage.toUpperCase()}`);

    // Proficiency bonus
    if (hasSource?.proficiency === 'native') {
      score += 20;
      matchReasons.push('Native speaker proficiency');
    } else if (hasSource?.proficiency === 'fluent') {
      score += 10;
    }

    // Service category match required
    const hasCategoryExperience = interpreter.serviceCategories.includes(request.serviceCategory);
    if (!hasCategoryExperience) {
      continue;
    }
    score += 15;
    matchReasons.push(`Domain expertise in ${request.serviceCategory.replace('_', ' ')}`);

    const categoryQualification = interpreter.qualifications.find(
      q => q.category === request.serviceCategory && q.verified
    );

    if (categoryQualification) {
      score += 25;
      matchReasons.push(`Verified credential: ${categoryQualification.title}`);
    } else if (['healthcare', 'legal_court'].includes(request.serviceCategory) && request.urgency !== 'emergency') {
      // In non-emergency high-stakes, prioritize credentialed interpreters
      score -= 10;
    }

    if (interpreter.preferredMode && interpreter.preferredMode === request.modality) {
      score += 8;
      matchReasons.push('Preferred call mode matches this request');
    }

    const feedbackCount = db.completions.filter(
      (item) => item.interpreterId === interpreter.id && item.clientFeedback
    ).length;
    score += Math.round(interpreter.rating * 40);
    score += Math.min(40, feedbackCount * 8);
    matchReasons.push(`Rating ${interpreter.rating.toFixed(1)} from ${feedbackCount} client review${feedbackCount === 1 ? '' : 's'}`);

    results.push({ interpreter, score, matchReasons });
  }

  results.sort((a, b) => {
    const byRating = b.interpreter.rating - a.interpreter.rating;
    if (byRating !== 0) return byRating;
    const byScore = b.score - a.score;
    if (byScore !== 0) return byScore;
    return a.interpreter.fullName.localeCompare(b.interpreter.fullName);
  });
  return results;
}

function requesterWindowOpen(request: InterpretationRequest) {
  const ringSeconds = db.settings.assignmentTimeoutSeconds || 45;
  const attempts = Math.max(db.settings.maxAutoRetries || 3, 1);
  const waitMs = ringSeconds * attempts * 1000;
  return Date.now() < new Date(request.createdAt).getTime() + waitMs;
}

function alreadyTried(requestReference: string, interpreterId: string) {
  return db.assignments.some(
    (item) => item.requestReference === requestReference
      && item.interpreterId === interpreterId
      && item.outcome !== 'pending',
  );
}

function alreadyRinging(requestReference: string, interpreterId: string) {
  return db.assignments.some(
    (item) => item.requestReference === requestReference
      && item.interpreterId === interpreterId
      && item.outcome === 'pending',
  );
}

/** A call rings only for an interpreter who has both the from-language and the to-language. */
export function interpreterCoversLanguagePair(
  interpreter: InterpreterProfile,
  sourceLanguage: string,
  targetLanguage: string,
): boolean {
  const source = String(sourceLanguage || '').trim().toLowerCase();
  const target = String(targetLanguage || '').trim().toLowerCase();
  if (!source || !target || source === 'unknown' || target === 'unknown' || source === target) return false;
  const codes = new Set(interpreter.supportedLanguages.map((item) => item.languageCode.toLowerCase()));
  return codes.has(source) && codes.has(target);
}

function servesDomain(interpreter: InterpreterProfile, request: InterpretationRequest) {
  if (interpreter.verificationState !== 'verified') return false;
  if (!interpreter.serviceCategories.includes(request.serviceCategory)) return false;
  if (request.isUnknownLanguage) return false;
  return interpreterCoversLanguagePair(interpreter, request.sourceLanguage, request.targetLanguage);
}

/** A one-to-one call requires this interpreter's domain and both the from-language and the to-language. */
export function interpreterMatchesRequest(interpreter: InterpreterProfile, request: InterpretationRequest) {
  return servesDomain(interpreter, request);
}

function domainInterpreters(request: InterpretationRequest) {
  return db.interpreters.filter((interpreter) => servesDomain(interpreter, request));
}

/** True while this person has joined a group call that is still going. */
export function interpreterUserInGroupCall(userId: string) {
  return db.meetings.some((meeting) =>
    meeting.status === 'active'
    && meeting.participants.some((person) => person.accountId === userId && person.status === 'joined'),
  );
}

/** Drop this interpreter from any ringing one-to-one call and offer that call to the others. */
export function shiftCallsOffGroupInterpreter(userId: string) {
  const interpreter = db.interpreters.find((item) => item.userId === userId);
  if (!interpreter) return;
  const references = new Set<string>();
  db.assignments = db.assignments.filter((item) => {
    if (item.interpreterId !== interpreter.id || item.outcome !== 'pending') return true;
    references.add(item.requestReference);
    return false;
  });
  for (const reference of references) {
    const request = db.requests.find((item) => item.reference === reference);
    if (!request || ['in_session', 'completed', 'cancelled'].includes(request.status)) continue;
    dispatchRequest(reference);
  }
}

/** Every free interpreter in this domain and language pair, highest rating first. Offline and busy interpreters are skipped. */
function interpretersToRing(request: InterpretationRequest) {
  return findEligibleInterpreters(request)
    .map((item) => item.interpreter)
    .filter((interpreter) =>
      !interpreter.activeSessionId
      && !alreadyTried(request.reference, interpreter.id)
      && !alreadyRinging(request.reference, interpreter.id),
    );
}

function ringInterpreter(req: InterpretationRequest, candidate: InterpreterProfile, session: InterpretationSession | undefined, reason: string) {
  if (!interpreterMatchesRequest(candidate, req)) return null;
  const timeoutSec = db.settings.assignmentTimeoutSeconds || 45;
  const assignment: Assignment = {
    id: `asg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    requestReference: req.reference,
    interpreterId: candidate.id,
    interpreterName: candidate.fullName,
    assignedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + timeoutSec * 1000).toISOString(),
    outcome: 'pending',
  };
  db.assignments.push(assignment);
  if (session) {
    session.status = 'awaiting_acceptance';
    if (!session.authorizedParticipantIds.includes(candidate.userId)) {
      session.authorizedParticipantIds.push(candidate.userId);
    }
  }
  db.notifyUser(candidate.userId, {
    title: `New Interpretation Assignment (${req.urgency.toUpperCase()})`,
    message: `${reason} Request ${req.reference}: ${req.sourceLanguage.toUpperCase()} to ${req.targetLanguage.toUpperCase()} for ${req.organizationName}. Please accept within ${timeoutSec} seconds.`,
    channel: 'in_app',
    status: 'delivered',
    read: false,
    actionUrl: '/interpreter',
  });
  db.logAudit({
    actorId: 'system',
    actorName: 'Dispatch Engine',
    actorRole: 'platform_admin',
    action: 'ASSIGNMENT_DISPATCHED',
    resourceType: 'assignment',
    resourceId: assignment.id,
    result: 'success',
    securityMetadata: { note: reason },
  });
  return assignment;
}

function openSearchingSession(req: InterpretationRequest, reason: string) {
  req.status = 'matching';
  req.assignedInterpreterId = undefined;
  req.assignedInterpreterName = undefined;
  req.escalationReason = reason;
  req.updatedAt = new Date().toISOString();
  let session = db.sessions.find((item) => item.requestReference === req.reference);
  if (!session) {
    session = {
      id: `SES-${Date.now().toString().slice(-4)}`,
      requestReference: req.reference,
      sessionToken: `SES-TOKEN-${Math.random().toString(36).substring(2, 10)}`,
      status: 'searching',
      communicationMode: req.modality,
      lowBandwidthMode: db.settings.telecomLowBandwidthPreset,
      recordingEnabled: false,
      durationSeconds: 0,
      interpreterId: undefined,
      interpreterName: undefined,
      clientId: req.requesterId,
      clientName: req.requesterName,
      organizationName: req.organizationName,
      sourceLanguage: req.sourceLanguage,
      targetLanguage: req.targetLanguage,
      serviceCategory: req.serviceCategory,
      connectionHealth: 'optimal',
      authorizedParticipantIds: [req.requesterId],
    };
    db.sessions.push(session);
  } else if (['awaiting_acceptance', 'created', 'searching'].includes(session.status)) {
    session.status = 'searching';
    session.interpreterId = undefined;
    session.interpreterName = undefined;
  }
  req.activeSessionId = session.id;
  return session;
}

function escalateWhenWaitEnds(req: InterpretationRequest) {
  req.status = 'unresolved';
  req.assignedInterpreterId = undefined;
  req.assignedInterpreterName = undefined;
  req.activeSessionId = undefined;
  req.escalationReason = 'ORZO Support: no interpreter became free before the requester wait ended.';
  req.updatedAt = new Date().toISOString();
  const session = db.sessions.find((item) => item.requestReference === req.reference);
  if (session && ['awaiting_acceptance', 'searching', 'created'].includes(session.status)) {
    session.status = 'no_interpreter_available';
  }
  db.notifyUser(req.requesterId, {
    title: 'ORZO Support',
    message: `No free interpreter answered ${req.reference} before the wait ended. ORZO Support is opening.`,
    channel: 'in_app',
    status: 'delivered',
    read: false,
    actionUrl: '/support',
  });
}

/**
 * Dispatches a request to best eligible interpreter or escalates to coordinator
 */
export function dispatchRequest(requestReference: string): {
  success: boolean;
  status: InterpretationRequest['status'];
  assignment?: Assignment;
  session?: InterpretationSession;
  message: string;
} {
  const req = db.requests.find(r => r.reference === requestReference);
  if (!req) {
    return { success: false, status: 'unresolved', message: 'Request not found' };
  }

  // Unknown language escalation check
  if (req.isUnknownLanguage) {
    req.status = 'pending_coordinator';
    req.escalatedToSupervisorAt = new Date().toISOString();
    req.escalationReason = 'Unknown language intake flagged. Routed to supervisor queue for human coordinator assessment.';
    req.updatedAt = new Date().toISOString();

    db.notifyRole('supervisor', {
      title: 'Unknown Language Escalation',
      message: `Request ${req.reference} flagged with unknown dialect. Coordinator review required.`,
      channel: 'in_app',
      status: 'delivered',
      read: false,
      actionUrl: '/supervisor',
    });

    db.logAudit({
      actorId: 'system',
      actorName: 'Dispatch Engine',
      actorRole: 'platform_admin',
      action: 'ESCALATED_UNKNOWN_LANGUAGE',
      resourceType: 'interpretation_request',
      resourceId: req.reference,
      result: 'success',
      securityMetadata: { note: 'Direct human coordinator escalation per SRS FR-017 & 7.3' },
    });

    return {
      success: true,
      status: 'pending_coordinator',
      message: 'Language unknown: escalated directly to supervisor coordinator queue.',
    };
  }

  const domain = domainInterpreters(req);
  const ringing = interpretersToRing(req);
  const stillRinging = db.assignments.some((item) => item.requestReference === req.reference && item.outcome === 'pending');

  if (ringing.length === 0) {
    if (stillRinging) {
      return { success: true, status: 'assigned', message: 'The request is already ringing.' };
    }
    const busy = domain.some((interpreter) =>
      interpreter.availability === 'busy'
      || Boolean(interpreter.activeSessionId)
      || interpreterUserInGroupCall(interpreter.userId),
    );
    const session = openSearchingSession(
      req,
      busy
        ? 'Every interpreter in this domain is on a call. The request stays open and rings the next interpreter who becomes free.'
        : 'No interpreter is free for this service and language yet. The call stays open and rings the next match.',
    );
    return {
      success: true,
      status: 'matching',
      session,
      message: 'The caller is in the call. A matching interpreter is rung as soon as one is free.',
    };
  }

  const reason = ringing.length === 1
    ? `Calling ${ringing[0].fullName} for this domain and language. The next free match is called if they are offline or do not answer.`
    : `Calling ${ringing.length} interpreters for this domain and language, highest rating first.`;

  req.status = 'assigned';
  req.assignedInterpreterId = undefined;
  req.assignedInterpreterName = undefined;
  req.updatedAt = new Date().toISOString();

  // Create or update session in 'awaiting_acceptance' or 'ready_to_join'
  let session = db.sessions.find(s => s.requestReference === req.reference);
  if (!session) {
    session = {
      id: `SES-${Date.now().toString().slice(-4)}`,
      requestReference: req.reference,
      sessionToken: `SES-TOKEN-${Math.random().toString(36).substring(2, 10)}`,
      status: 'awaiting_acceptance',
      communicationMode: req.modality,
      lowBandwidthMode: db.settings.telecomLowBandwidthPreset,
      recordingEnabled: false,
      durationSeconds: 0,
      interpreterId: undefined,
      interpreterName: undefined,
      clientId: req.requesterId,
      clientName: req.requesterName,
      organizationName: req.organizationName,
      sourceLanguage: req.sourceLanguage,
      targetLanguage: req.targetLanguage,
      serviceCategory: req.serviceCategory,
      connectionHealth: 'optimal',
      authorizedParticipantIds: [req.requesterId, ...ringing.map((item) => item.userId)],
    };
    db.sessions.push(session);
  } else {
    session.interpreterId = undefined;
    session.interpreterName = undefined;
    session.status = 'awaiting_acceptance';
    const participants = new Set([req.requesterId, ...session.authorizedParticipantIds, ...ringing.map((item) => item.userId)]);
    session.authorizedParticipantIds = [...participants];
  }

  req.activeSessionId = session.id;
  const rung = ringing
    .filter((candidate) => interpreterMatchesRequest(candidate, req))
    .map((candidate) => ringInterpreter(req, candidate, session, reason))
    .filter((item): item is Assignment => Boolean(item));
  const assignment = rung[0];

  return {
    success: true,
    status: 'assigned',
    assignment,
    session,
    message: reason,
  };
}

export function expireMissedAssignments(): number {
  const now = Date.now();
  let expired = 0;
  for (const assignment of db.assignments) {
    if (assignment.outcome !== 'pending') continue;
    if (new Date(assignment.expiresAt).getTime() > now) continue;
    handoffUnansweredAssignment(assignment);
    expired += 1;
  }
  for (const request of db.requests) {
    if (request.status !== 'matching' || request.isUnknownLanguage) continue;
    if (!requesterWindowOpen(request)) {
      escalateWhenWaitEnds(request);
      continue;
    }
    if (interpretersToRing(request).length) dispatchRequest(request.reference);
  }
  return expired;
}

function callStillWaiting(request: InterpretationRequest) {
  if (request.isUnknownLanguage || !requesterWindowOpen(request)) return false;
  if (request.status === 'matching') return true;
  return request.status === 'assigned' && !request.assignedInterpreterId;
}

/** When an interpreter becomes free, a waiting call in their domain and languages rings them too. */
export function offerToNewlyFreeInterpreter(interpreterId: string) {
  const interpreter = db.interpreters.find((item) => item.id === interpreterId);
  if (!interpreter || interpreter.availability !== 'available' || interpreter.activeSessionId) return;
  if (interpreterUserInGroupCall(interpreter.userId)) return;
  const waiting = db.requests
    .filter((request) => callStillWaiting(request))
    .filter((request) => servesDomain(interpreter, request) && !alreadyTried(request.reference, interpreter.id))
    .sort((a, b) => {
      if (a.urgency === 'emergency' && b.urgency !== 'emergency') return -1;
      if (b.urgency === 'emergency' && a.urgency !== 'emergency') return 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  const request = waiting.find((item) => interpretersToRing(item).some((candidate) => candidate.id === interpreter.id));
  if (!request) return;
  dispatchRequest(request.reference);
}

export function handoffUnansweredAssignment(assignment: Assignment) {
  if (assignment.outcome !== 'pending') return;
  const req = db.requests.find((item) => item.reference === assignment.requestReference);
  const session = db.sessions.find((item) => item.requestReference === assignment.requestReference);
  if (req && ['in_session', 'completed', 'cancelled'].includes(req.status)) return;
  if (session && !['awaiting_acceptance', 'searching', 'created'].includes(session.status)) return;
  assignment.outcome = 'expired';
  assignment.response = 'timeout';
  assignment.respondedAt = new Date().toISOString();
  assignment.rejectionReason = 'Interpreter did not answer';

  const stillRinging = db.assignments.some(
    (item) => item.requestReference === assignment.requestReference && item.id !== assignment.id && item.outcome === 'pending',
  );
  if (stillRinging) return;
  if (req) {
    req.assignedInterpreterId = undefined;
    req.assignedInterpreterName = undefined;
    req.status = 'matching';
    req.updatedAt = new Date().toISOString();
    if (session && session.status === 'awaiting_acceptance') session.status = 'searching';
    const next = dispatchRequest(req.reference);
    if (next.status === 'assigned' || next.status === 'matching') return;
    req.escalationReason = 'ORZO Support: the interpreter did not answer within the allotted time.';
    db.notifyUser(req.requesterId, {
      title: 'ORZO Support',
      message: `No interpreter answered ${req.reference}. ORZO Support is opening.`,
      channel: 'in_app',
      status: 'delivered',
      read: false,
      actionUrl: '/support',
    });
  }

  db.logAudit({
    actorId: 'system',
    actorName: 'Dispatch Engine',
    actorRole: 'platform_admin',
    action: 'ASSIGNMENT_TIMED_OUT',
    resourceType: 'assignment',
    resourceId: assignment.id,
    result: 'failure',
    securityMetadata: { note: 'Interpreter did not answer. Handed to ORZO Support.' },
  });
}

/**
 * Handle interpreter accept/reject response
 */
export function handleAssignmentResponse(
  assignmentId: string,
  interpreterId: string,
  response: 'accepted' | 'rejected',
  reason?: string
): { success: boolean; message: string; session?: InterpretationSession } {
  const assignment = db.assignments.find(a => a.id === assignmentId);
  if (!assignment) {
    return { success: false, message: 'Assignment not found' };
  }

  if (assignment.interpreterId !== interpreterId) {
    return { success: false, message: 'Unauthorized: assignment does not belong to this interpreter' };
  }

  if (assignment.outcome !== 'pending') {
    return { success: false, message: `Assignment already resolved with outcome: ${assignment.outcome}` };
  }

  assignment.response = response;
  assignment.respondedAt = new Date().toISOString();
  assignment.rejectionReason = reason;

  const req = db.requests.find(r => r.reference === assignment.requestReference);
  const session = db.sessions.find(s => s.requestReference === assignment.requestReference);

  if (response === 'accepted') {
    const accepting = db.interpreters.find((item) => item.id === interpreterId);
    if (!req || !accepting || !interpreterMatchesRequest(accepting, req)) {
      assignment.outcome = 'rejected';
      assignment.rejectionReason = 'Interpreter does not have this domain and both languages.';
      if (req) dispatchRequest(req.reference);
      return { success: false, message: 'This call needs your service and both languages.' };
    }
    assignment.outcome = 'accepted';

    if (req) {
      req.status = 'in_session';
      req.assignedInterpreterId = interpreterId;
      req.assignedInterpreterName = assignment.interpreterName;
      req.updatedAt = new Date().toISOString();
    }

    if (session) {
      session.status = 'ready_to_join';
      session.interpreterId = interpreterId;
      session.interpreterName = assignment.interpreterName;
    }

    // Set interpreter status to busy
    const interp = db.interpreters.find(i => i.id === interpreterId);
    if (interp) {
      interp.availability = 'busy';
      interp.activeSessionId = session?.id;
    }
    if (req) {
      db.assignments.forEach((item) => {
        if (item.requestReference === req.reference && item.id !== assignment.id && item.outcome === 'pending') {
          item.outcome = 'reassigned';
          item.response = 'rejected';
          item.respondedAt = new Date().toISOString();
          item.rejectionReason = 'Another interpreter answered first';
        }
      });
    }

    // Notify client
    if (req) {
      db.notifyUser(req.requesterId, {
        title: 'Interpreter Accepted Request',
        message: `${assignment.interpreterName} accepted your interpretation request (${req.reference}). Ready to connect!`,
        channel: 'in_app',
        status: 'delivered',
        read: false,
        actionUrl: `/session/${session?.id}`,
      });
    }

    db.logAudit({
      actorId: interpreterId,
      actorName: assignment.interpreterName,
      actorRole: 'interpreter',
      action: 'ASSIGNMENT_ACCEPTED',
      resourceType: 'assignment',
      resourceId: assignment.id,
      result: 'success',
      securityMetadata: { note: `Session ${session?.id} marked ready_to_join` },
    });

    return { success: true, message: 'Assignment accepted successfully', session };
  } else {
    // Rejected
    assignment.outcome = 'rejected';

    db.logAudit({
      actorId: interpreterId,
      actorName: assignment.interpreterName,
      actorRole: 'interpreter',
      action: 'ASSIGNMENT_REJECTED',
      resourceType: 'assignment',
      resourceId: assignment.id,
      result: 'success',
      securityMetadata: { note: reason ? `Reason: ${reason}` : 'No reason specified' },
    });

    // Re-dispatch or escalate to supervisor
    if (req) {
      const redispatch = dispatchRequest(req.reference);
      return {
        success: true,
        message: `Assignment rejected. Next action: ${redispatch.message}`,
        session: redispatch.session,
      };
    }

    return { success: true, message: 'Assignment rejected' };
  }
}
