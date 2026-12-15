import { getLang, LANGS, t } from './i18n.js';

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

export function icon(name, className = '') {
  return `<span class="material-symbols-outlined ${className}" aria-hidden="true">${escapeHtml(name)}</span>`;
}

export function timeLabel(ms) {
  const totalSeconds = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function minutesLabel(minutes) {
  return `${minutes} ${t('common.min')}`;
}

const NUMBER_WORDS = {
  en: ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'],
  es: ['CERO', 'UNA', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS'],
  it: ['ZERO', 'UNA', 'DUE', 'TRE', 'QUATTRO', 'CINQUE', 'SEI'],
};

export function expectedSelectionLabel(question) {
  if (question.tipo !== 'multi') return t('exam.singleChoice');
  const count = question.respuesta_correcta.length;
  const words = NUMBER_WORDS[getLang()] || NUMBER_WORDS.en;
  return t('exam.choose', { count: words[count] || count });
}

export function languageSelector() {
  const current = getLang();
  const options = LANGS.map((lang) => {
    const active = lang.code === current;
    return `<button type="button" role="option" aria-selected="${active}" data-lang-option="${lang.code}" class="w-full text-left px-gutter-xs py-gutter-2xs rounded-sm font-body text-body-sm flex items-center justify-between gap-gutter-xs transition-colors duration-state-change ${
      active
        ? 'bg-dark-primary-container text-dark-on-primary-container'
        : 'text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface'
    } focus-ring">
      <span>${escapeHtml(lang.label)}</span>
      ${active ? icon('check', 'text-body-md text-dark-primary') : ''}
    </button>`;
  }).join('');

  return `<div class="relative" data-lang-switch>
    <button type="button" data-lang-button aria-haspopup="listbox" aria-expanded="false" aria-label="${escapeHtml(t('common.changeLanguage'))}" class="inline-flex items-center gap-gutter-2xs px-gutter-xs py-gutter-2xs rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface font-label text-label-md focus-ring">
      ${icon('language', 'text-body-md')}
      <span>${escapeHtml(current.toUpperCase())}</span>
      ${icon('expand_more', 'text-body-md')}
    </button>
    <div role="listbox" aria-label="${escapeHtml(t('common.language'))}" data-lang-menu hidden class="absolute right-0 top-full mt-gutter-2xs z-30 min-w-[132px] bg-dark-surface-container-highest border border-dark-outline-variant rounded-md p-gutter-2xs shadow-2xl flex flex-col gap-gutter-2xs">
      ${options}
    </div>
  </div>`;
}

export function questionNumber(index) {
  return String(index + 1).padStart(2, '0');
}

export function answeredCount(session) {
  if (!session || !session.answers) return 0;
  return Object.values(session.answers).filter((answer) => Array.isArray(answer) && answer.length > 0).length;
}

export function toast(message, tone = 'default') {
  const existing = document.querySelector('[data-toast]');
  if (existing) existing.remove();

  const element = document.createElement('div');
  element.dataset.toast = 'true';
  const border = tone === 'error' ? 'border-dark-error' : 'border-dark-outline-variant';
  element.className = `fixed bottom-5 left-1/2 z-[60] w-[calc(100%-32px)] max-w-md -translate-x-1/2 ${border} bg-dark-surface-container-highest text-dark-on-surface rounded-md px-gutter-md py-gutter-xs shadow-2xl flex items-center gap-gutter-xs`;
  element.setAttribute('role', 'status');
  element.innerHTML = `${icon(tone === 'error' ? 'error' : 'info', 'text-title-lg text-dark-primary shrink-0')}<p class="font-body text-body-sm">${escapeHtml(message)}</p>`;
  document.body.appendChild(element);
  window.setTimeout(() => element.remove(), 3200);
}

function focusableElements(root) {
  return Array.from(
    root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
  ).filter((element) => !element.disabled && !element.hidden && element.offsetParent !== null);
}

export function confirmDialog({
  title,
  message,
  confirmLabel = t('common.confirm'),
  cancelLabel = t('common.cancel'),
  danger = false,
}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.dataset.modal = 'true';
    overlay.className = 'fixed inset-0 z-50 bg-dark-scrim/70 flex items-end sm:items-center justify-center p-page-margin';
    overlay.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="dialog-title" class="w-full max-w-md bg-dark-surface-container-low border border-dark-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md shadow-2xl">
        <div class="flex items-start gap-gutter-xs">
          <span class="w-9 h-9 rounded-full ${danger ? 'bg-dark-error-container text-dark-on-error-container' : 'bg-dark-primary-container text-dark-on-primary-container'} flex items-center justify-center shrink-0">
            ${icon(danger ? 'warning' : 'help', 'text-title-lg')}
          </span>
          <div class="min-w-0">
            <h2 id="dialog-title" class="font-headline text-title-lg text-dark-on-surface">${escapeHtml(title)}</h2>
            <p class="font-body text-body-sm text-dark-on-surface-variant mt-gutter-2xs">${escapeHtml(message)}</p>
          </div>
        </div>
        <div class="flex items-center gap-gutter-xs">
          <button type="button" data-dialog-cancel class="flex-1 inline-flex items-center justify-center bg-dark-surface-container-low text-dark-primary px-gutter-md py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg hover:bg-dark-surface-container-high focus-ring">
            ${escapeHtml(cancelLabel)}
          </button>
          <button type="button" data-dialog-confirm class="flex-1 inline-flex items-center justify-center ${danger ? 'bg-dark-error-container text-dark-on-error-container border-dark-error' : 'bg-dark-primary text-dark-on-primary border-dark-primary'} px-gutter-md py-gutter-xs rounded border font-label text-label-lg hover:opacity-90 focus-ring">
            ${escapeHtml(confirmLabel)}
          </button>
        </div>
      </div>`;

    const close = (value) => {
      document.removeEventListener('keydown', onKeydown);
      overlay.remove();
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      resolve(value);
    };

    const onKeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close(false);
        return;
      }
      if (event.key === 'Tab') {
        const items = focusableElements(overlay);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) close(false);
    });
    overlay.querySelector('[data-dialog-cancel]').addEventListener('click', () => close(false));
    overlay.querySelector('[data-dialog-confirm]').addEventListener('click', () => close(true));
    document.addEventListener('keydown', onKeydown);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-dialog-confirm]').focus();
  });
}

export function setPageTitle(title) {
  document.title = `${title} — CloudPrep AWS`;
}
