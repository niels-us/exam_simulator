const PREFIX = 'cloudprep:v2:';
const SESSION_PREFIX = `${PREFIX}session:`;
const HISTORY_KEY = `${PREFIX}history`;

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (error) {
    console.warn(`No se pudo leer ${key} de localStorage`, error);
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`No se pudo guardar ${key} en localStorage`, error);
    return false;
  }
}

export function sessionKey(cert, sim) {
  return `${SESSION_PREFIX}${cert}:${sim}`;
}

export function examKey(cert, sim) {
  return `${cert}:${sim}`;
}

function normalizeAnswers(answers) {
  if (!answers || typeof answers !== 'object') return {};
  const normalized = {};
  for (const [questionId, value] of Object.entries(answers)) {
    if (Array.isArray(value)) {
      normalized[questionId] = value.filter((item) => typeof item === 'string');
    }
  }
  return normalized;
}

export function getSession(cert, sim) {
  const session = readJSON(sessionKey(cert, sim), null);
  if (!session || session.cert !== cert || session.sim !== sim) return null;
  return {
    ...session,
    answers: normalizeAnswers(session.answers),
    revealed: session.revealed && typeof session.revealed === 'object' ? session.revealed : {},
    index: Number.isInteger(session.index) ? session.index : 0,
  };
}

export function saveSession(session) {
  const payload = { ...session, updatedAt: Date.now() };
  writeJSON(sessionKey(session.cert, session.sim), payload);
  return payload;
}

export function deleteSession(cert, sim) {
  try {
    window.localStorage.removeItem(sessionKey(cert, sim));
  } catch (error) {
    console.warn('No se pudo borrar la sesión', error);
  }
}

export function listSessions() {
  const sessions = [];
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(SESSION_PREFIX)) continue;
      const session = readJSON(key, null);
      if (session && session.cert && session.sim) {
        sessions.push({
          ...session,
          answers: normalizeAnswers(session.answers),
          revealed: session.revealed && typeof session.revealed === 'object' ? session.revealed : {},
        });
      }
    }
  } catch (error) {
    console.warn('No se pudieron listar las sesiones', error);
  }
  return sessions;
}

export function getHistory() {
  return readJSON(HISTORY_KEY, {});
}

export function getResult(cert, sim) {
  const history = getHistory();
  const result = history[examKey(cert, sim)];
  if (!result || typeof result.answers !== 'object' || result.answers === null) return null;
  return { ...result, answers: result.answers };
}

export function saveResult(cert, sim, result) {
  const history = getHistory();
  history[examKey(cert, sim)] = result;
  writeJSON(HISTORY_KEY, history);
}

export function getResults() {
  return Object.entries(getHistory()).map(([key, result]) => {
    const [cert, sim] = key.split(':');
    return { cert, sim, ...result };
  });
}

export function getAveragePct() {
  const results = getResults();
  if (results.length === 0) return null;
  const total = results.reduce((sum, result) => sum + (Number(result.pct) || 0), 0);
  return Math.round(total / results.length);
}

export function clearProgress() {
  try {
    const keys = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && key.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
    return true;
  } catch (error) {
    console.warn('No se pudo borrar el progreso', error);
    return false;
  }
}
