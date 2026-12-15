import { getLang, getLangCodes, localized, t } from './i18n.js';

const CERT_NAMES = {
  'CLF-C01': {
    en: 'AWS Certified Cloud Practitioner',
    es: 'AWS Certified Cloud Practitioner',
    it: 'AWS Certified Cloud Practitioner',
  },
};

export function certName(cert, lang = getLang()) {
  return localized(CERT_NAMES[cert], lang) || cert;
}

export function simLabel(simKey) {
  const match = /^simulacro_(\d+)$/.exec(simKey);
  if (match) return t('exam.simulacro', { n: match[1] });
  return simKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getExam(data, cert, sim) {
  const exam = data?.[cert]?.[sim];
  if (!exam) return null;
  return { ...exam, cert, sim };
}

export function listExams(data) {
  const exams = [];
  for (const [cert, simulacros] of Object.entries(data)) {
    for (const [sim, exam] of Object.entries(simulacros)) {
      exams.push({ ...exam, cert, sim });
    }
  }
  return exams;
}

export function examSummary(exam) {
  return t('exam.summary', {
    count: exam.preguntas.length,
    minutes: exam.duracion_min,
  });
}

function fail(message) {
  throw new Error(message);
}

function validateLocalized(value, where, id, field) {
  for (const lang of getLangCodes()) {
    if (typeof value?.[lang] !== 'string' || value[lang].trim() === '') {
      fail(t('data.invalidField', { where, id, field, lang }));
    }
  }
}

function validateQuestion(question, where) {
  if (!question || typeof question !== 'object') fail(t('data.invalidQuestion', { where }));
  if (typeof question.id !== 'string' || question.id.trim() === '') {
    fail(t('data.missingId', { where }));
  }
  if (question.tipo !== 'single' && question.tipo !== 'multi') {
    fail(t('data.badType', { where, id: question.id }));
  }
  if (!question.opciones || typeof question.opciones !== 'object') {
    fail(t('data.missingOptions', { where, id: question.id }));
  }
  const letters = Object.keys(question.opciones);
  if (letters.length < 2) fail(t('data.tooFewOptions', { where, id: question.id }));
  for (const letter of letters) {
    validateLocalized(question.opciones[letter], where, question.id, `opciones.${letter}`);
  }
  if (!Array.isArray(question.respuesta_correcta) || question.respuesta_correcta.length === 0) {
    fail(t('data.missingAnswer', { where, id: question.id }));
  }
  for (const letter of question.respuesta_correcta) {
    if (!letters.includes(letter)) {
      fail(t('data.answerNotOption', { where, id: question.id, letter }));
    }
  }
  if (question.tipo === 'single' && question.respuesta_correcta.length !== 1) {
    fail(t('data.singleAnswer', { where, id: question.id }));
  }
  if (question.tipo === 'multi' && question.respuesta_correcta.length < 2) {
    fail(t('data.multiAnswer', { where, id: question.id }));
  }
  validateLocalized(question.enunciado, where, question.id, 'enunciado');
  validateLocalized(question.explicacion, where, question.id, 'explicacion');
  validateLocalized(question.dominio, where, question.id, 'dominio');
}

function validateExam(exam, where) {
  if (!exam || typeof exam !== 'object') fail(t('data.invalidExam', { where }));
  const titleValid = getLangCodes().every(
    (lang) => typeof exam.titulo?.[lang] === 'string' && exam.titulo[lang].trim() !== ''
  );
  if (!titleValid) fail(t('data.missingTitle', { where }));
  if (!Number.isFinite(exam.duracion_min) || exam.duracion_min <= 0) {
    fail(t('data.invalidDuration', { where }));
  }
  if (!Array.isArray(exam.preguntas) || exam.preguntas.length === 0) {
    fail(t('data.noQuestions', { where }));
  }
  const ids = new Set();
  exam.preguntas.forEach((question) => {
    validateQuestion(question, where);
    if (ids.has(question.id)) fail(t('data.duplicateId', { where, id: question.id }));
    ids.add(question.id);
  });
}

export function validateData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail(t('data.invalidRoot'));
  }
  const certs = Object.keys(data);
  if (certs.length === 0) fail(t('data.noCerts'));
  for (const cert of certs) {
    const simulacros = data[cert];
    if (!simulacros || typeof simulacros !== 'object' || Object.keys(simulacros).length === 0) {
      fail(t('data.certNoExams', { cert }));
    }
    for (const [sim, exam] of Object.entries(simulacros)) {
      validateExam(exam, `${cert}/${sim}`);
    }
  }
  return data;
}

export function localizeExam(exam, lang = getLang()) {
  return {
    ...exam,
    titulo: localized(exam.titulo, lang),
    descripcion: localized(exam.descripcion, lang),
    preguntas: exam.preguntas.map((question) => ({
      ...question,
      enunciado: localized(question.enunciado, lang),
      opciones: Object.fromEntries(
        Object.entries(question.opciones).map(([letter, text]) => [letter, localized(text, lang)])
      ),
      explicacion: localized(question.explicacion, lang),
      dominio: localized(question.dominio, lang),
    })),
  };
}

export function localizeData(data, lang = getLang()) {
  const localizedData = {};
  for (const [cert, simulacros] of Object.entries(data)) {
    localizedData[cert] = {};
    for (const [sim, exam] of Object.entries(simulacros)) {
      localizedData[cert][sim] = localizeExam(exam, lang);
    }
  }
  return localizedData;
}

export async function loadData() {
  const url = new URL('data/preguntas.json', document.baseURI);
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (error) {
    throw new Error(t('data.fetchError'));
  }
  if (!response.ok) {
    throw new Error(t('data.httpError', { status: response.status }));
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(t('data.invalidJson'));
  }
  return validateData(data);
}
