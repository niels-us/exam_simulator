import { getLang, setLang, t } from './i18n.js';
import { loadData, localizeData } from './data.js';
import { renderPanel } from './views/panel.js';
import { renderExam } from './views/exam.js';
import { renderResults } from './views/results.js';
import { escapeHtml, icon, languageSelector } from './ui.js';

const app = document.getElementById('app');
let rawData = null;
let data = null;
let cleanupView = null;
let hashListenerAttached = false;
let languageControlsAttached = false;

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const path = raw.split('?')[0];
  let segments;
  try {
    segments = path.split('/').filter(Boolean).map((segment) => decodeURIComponent(segment));
  } catch (error) {
    segments = [];
  }
  return { segments };
}

function navigate(path, options = {}) {
  if (options.replace) {
    window.history.replaceState(null, '', path);
    route({ focus: false });
    return;
  }
  if (window.location.hash === path) {
    route({ focus: false });
    return;
  }
  window.location.hash = path;
}

function refresh() {
  route({ focus: false, preserveScroll: true });
}

function closeLanguageMenus() {
  document.querySelectorAll('[data-lang-menu]').forEach((menu) => {
    menu.hidden = true;
    menu.closest('[data-lang-switch]')?.querySelector('[data-lang-button]')?.setAttribute('aria-expanded', 'false');
  });
}

function initLanguageControls() {
  if (languageControlsAttached) return;
  languageControlsAttached = true;

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lang-button]');
    if (button) {
      event.preventDefault();
      event.stopPropagation();
      const menu = button.closest('[data-lang-switch]')?.querySelector('[data-lang-menu]');
      if (!menu) return;
      const willOpen = menu.hidden;
      closeLanguageMenus();
      if (willOpen) {
        menu.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        menu.querySelector('[data-lang-option]')?.focus();
      }
      return;
    }

    const option = event.target.closest('[data-lang-option]');
    if (option) {
      event.preventDefault();
      const code = option.getAttribute('data-lang-option');
      if (code && code !== getLang()) {
        setLang(code);
      } else {
        closeLanguageMenus();
      }
      return;
    }

    if (!event.target.closest('[data-lang-switch]')) closeLanguageMenus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLanguageMenus();
  });
}

function notFound() {
  document.title = t('app.pageNotFoundTitle');
  app.innerHTML = `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <a href="#/" aria-label="${escapeHtml(t('common.backToPanel'))}" class="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant hover:bg-dark-surface-container-high shrink-0 focus-ring">${icon('arrow_back', 'text-title-lg')}</a>
        <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(t('app.pageNotFound'))}</h1>
      </div>
      ${languageSelector()}
    </header>
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(t('app.pageNotFoundDesc'))}</p>
        <a href="#/" class="inline-flex items-center justify-center bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg hover:opacity-90 focus-ring">${escapeHtml(t('common.returnPanel'))}</a>
      </div>
    </main>`;
}

function route(options = {}) {
  if (!data) return;
  document.querySelectorAll('[data-modal]').forEach((element) => element.remove());
  if (typeof cleanupView === 'function') cleanupView();
  cleanupView = null;

  const { segments } = parseRoute();
  const ctx = { data, navigate, refresh };

  if (segments.length === 0) {
    renderPanel(app, ctx);
  } else if (segments[0] === 'examen' && segments.length >= 3) {
    cleanupView = renderExam(app, ctx, segments[1], segments[2]) || null;
  } else if (segments[0] === 'resultados' && segments.length >= 3) {
    renderResults(app, ctx, segments[1], segments[2]);
  } else {
    notFound();
  }

  app.querySelector('main')?.setAttribute('aria-busy', 'false');

  if (!options.preserveScroll) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  if (options.focus !== false) {
    const heading = app.querySelector('main h1') || app.querySelector('main h2') || app.querySelector('header h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.classList.add('outline-none');
      heading.focus({ preventScroll: true });
    }
  }
}

function renderFatalError(error) {
  console.error(error);
  document.title = t('app.loadErrorTitle');
  const message = error instanceof Error ? error.message : t('app.unexpected');
  app.innerHTML = `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <div class="w-8 h-8 rounded bg-dark-error-container text-dark-on-error-container flex items-center justify-center shrink-0">
          ${icon('error', 'text-title-lg')}
        </div>
        <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(t('app.loadErrorHeading'))}</h1>
      </div>
      ${languageSelector()}
    </header>
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container-low border border-dark-error rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <p class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('app.loadErrorSubheading'))}</p>
        <p class="font-body text-body-sm text-dark-on-surface-variant break-words">${escapeHtml(message)}</p>
        <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(
          t('app.loadErrorHint', { file: 'data/preguntas.json' })
        )}</p>
        <button type="button" data-retry class="inline-flex items-center justify-center gap-gutter-xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg hover:opacity-90 focus-ring">
          ${icon('refresh', 'text-body-md')}
          <span>${escapeHtml(t('app.retry'))}</span>
        </button>
      </div>
    </main>`;
  app.querySelector('[data-retry]')?.addEventListener('click', () => boot());
}

async function boot() {
  app.setAttribute('aria-busy', 'true');
  try {
    rawData = await loadData();
    data = localizeData(rawData, getLang());
    if (!hashListenerAttached) {
      window.addEventListener('hashchange', () => route());
      hashListenerAttached = true;
    }
    initLanguageControls();
    route({ focus: false });
    app.setAttribute('aria-busy', 'false');
  } catch (error) {
    renderFatalError(error);
  }
}

window.addEventListener('cloudprep:langchange', () => {
  if (rawData) {
    data = localizeData(rawData, getLang());
    refresh();
  } else {
    boot();
  }
});

boot();
