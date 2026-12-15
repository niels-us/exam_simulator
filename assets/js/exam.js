import { t } from './i18n.js';
import { saveResult, saveSession } from './storage.js';

export function normalizeSelection(selection) {
  return Array.isArray(selection) ? [...selection].sort() : [];
}

export function correctSelection(question) {
  return normalizeSelection(question.respuesta_correcta);
}

export function isQuestionCorrect(question, selection) {
  return normalizeSelection(selection).join(',') === correctSelection(question).join(',');
}

export function isSelectionComplete(question, selection) {
  const count = Array.isArray(selection) ? selection.length : 0;
  if (count === 0) return false;
  if (question.tipo === 'single') return count === 1;
  return count === question.respuesta_correcta.length;
}

export function createSession(cert, sim, exam, mode) {
  const now = Date.now();
  return saveSession({
    cert,
    sim,
    mode: mode === 'examen' ? 'examen' : 'estudio',
    answers: {},
    revealed: {},
    index: 0,
    startedAt: now,
    deadline: mode === 'examen' ? now + exam.duracion_min * 60 * 1000 : null,
    finished: false,
    finishedAt: null,
    elapsedMs: null,
  });
}

export function scoreExam(exam, answers) {
  let correct = 0;
  const questions = exam.preguntas.map((question) => {
    const selection = answers[question.id] || [];
    const ok = isQuestionCorrect(question, selection);
    if (ok) correct += 1;
    return { question, selection, correct: ok };
  });

  const total = questions.length;
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);

  const domains = [];
  const byDomain = new Map();
  for (const item of questions) {
    const name = item.question.dominio || 'General';
    if (!byDomain.has(name)) {
      const entry = { name, correct: 0, total: 0, pct: 0 };
      byDomain.set(name, entry);
      domains.push(entry);
    }
    const entry = byDomain.get(name);
    entry.total += 1;
    if (item.correct) entry.correct += 1;
  }
  domains.forEach((domain) => {
    domain.pct = domain.total === 0 ? 0 : Math.round((domain.correct / domain.total) * 100);
  });

  return {
    correct,
    total,
    pct,
    domains,
    questions,
    failures: questions.filter((item) => !item.correct),
  };
}

export function elapsedFor(session, reference = Date.now()) {
  if (!session) return 0;
  const end = session.finishedAt || reference;
  let elapsed = end - session.startedAt;
  if (session.mode === 'examen' && session.deadline) {
    elapsed = Math.min(elapsed, Math.max(0, session.deadline - session.startedAt));
  }
  return Math.max(0, elapsed);
}

export function finishAttempt(session, exam) {
  const score = scoreExam(exam, session.answers);
  const finishedAt = Date.now();
  let timeMs = Math.max(0, finishedAt - session.startedAt);
  if (session.mode === 'examen' && session.deadline) {
    timeMs = Math.min(timeMs, Math.max(0, session.deadline - session.startedAt));
  }
  const result = {
    cert: session.cert,
    sim: session.sim,
    mode: session.mode,
    pct: score.pct,
    correct: score.correct,
    total: score.total,
    timeMs,
    finishedAt,
    answers: session.answers,
  };

  session.finished = true;
  session.finishedAt = finishedAt;
  session.elapsedMs = timeMs;
  saveSession(session);
  saveResult(session.cert, session.sim, result);

  return { ...result, score };
}

export function formatSelection(question, selection) {
  if (!Array.isArray(selection) || selection.length === 0) return t('exam.unanswered');
  return normalizeSelection(selection)
    .map((letter) => `${letter}. ${question.opciones[letter] || ''}`.trim())
    .join(' · ');
}

export function formatCorrect(question) {
  return correctSelection(question)
    .map((letter) => `${letter}. ${question.opciones[letter] || ''}`.trim())
    .join(' · ');
}
