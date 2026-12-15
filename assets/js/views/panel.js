import {
  clearProgress,
  deleteSession,
  getAveragePct,
  getResult,
  getSession,
  listSessions,
} from '../storage.js';
import { certName, examSummary, listExams, simLabel } from '../data.js';
import { t, tn } from '../i18n.js';
import {
  answeredCount,
  confirmDialog,
  escapeHtml,
  icon,
  languageSelector,
  setPageTitle,
  toast,
} from '../ui.js';

function badge(kind, label) {
  const base = 'px-gutter-xs py-gutter-2xs rounded-sm font-label text-label-md tabular-nums shrink-0';
  if (kind === 'score') {
    return `<span class="inline-flex items-center gap-gutter-2xs ${base} bg-success-container text-on-success-container">${escapeHtml(label)}</span>`;
  }
  if (kind === 'progress') {
    return `<span class="${base} bg-dark-tertiary-container text-dark-on-tertiary-container">${escapeHtml(label)}</span>`;
  }
  return `<span class="${base} bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant">${escapeHtml(label)}</span>`;
}

function progressBar(pct, className = 'bg-dark-primary') {
  const width = Math.max(0, Math.min(100, Number(pct) || 0));
  return `<div class="w-full h-1.5 bg-dark-surface-container-high rounded-full overflow-hidden" role="progressbar" aria-valuenow="${width}" aria-valuemin="0" aria-valuemax="100">
    <div class="h-full ${className} rounded-full" style="width: ${width}%"></div>
  </div>`;
}

function recentSession(data) {
  const sessions = listSessions()
    .filter((session) => !session.finished)
    .filter((session) => data[session.cert]?.[session.sim])
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (sessions.length === 0) return null;
  const session = sessions[0];
  const exam = data[session.cert][session.sim];
  return { session, exam: { ...exam, cert: session.cert, sim: session.sim } };
}

function heroMarkup(data) {
  const recent = recentSession(data);
  if (recent) {
    const { session, exam } = recent;
    const total = exam.preguntas.length;
    const answered = answeredCount(session);
    const pct = Math.round((answered / total) * 100);
    const modeText =
      session.mode === 'examen' ? t('panel.hero.modeExam') : t('panel.hero.modeStudy');
    return `
      <article class="bg-dark-surface-container-low border border-dark-primary rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <header class="flex items-start justify-between gap-gutter-xs">
          <div class="min-w-0">
            <div class="flex items-center gap-gutter-xs">
              <span class="font-code text-code-sm text-dark-primary">${escapeHtml(session.cert)} · ${escapeHtml(simLabel(session.sim).toUpperCase())}</span>
              <span class="inline-block w-2 h-2 rounded-full bg-accent" aria-hidden="true"></span>
            </div>
            <h3 class="font-headline text-title-lg text-dark-on-surface text-balance">${escapeHtml(certName(session.cert))}</h3>
          </div>
          ${badge('progress', `${answered}/${total}`)}
        </header>
        <div class="flex flex-col gap-gutter-2xs">
          ${progressBar(pct)}
          <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${escapeHtml(
            t('panel.hero.progress', { pct, mode: modeText })
          )}</p>
        </div>
        <footer class="flex items-center gap-gutter-xs pt-gutter-2xs">
          <a href="#/examen/${encodeURIComponent(session.cert)}/${encodeURIComponent(session.sim)}" class="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-ring">
            ${icon('play_arrow', 'text-title-md')}
            <span>${escapeHtml(t('panel.continueExam'))}</span>
          </a>
          <button type="button" data-scroll-notes class="inline-flex items-center justify-center gap-gutter-xs bg-dark-surface-container-low text-dark-primary px-card-pad py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high focus-ring">
            <span>${escapeHtml(t('panel.notes'))}</span>
          </button>
        </footer>
      </article>`;
  }

  const first = listExams(data)[0];
  if (!first) return '';
  return `
    <article class="bg-dark-surface-container-low border border-dark-primary rounded-md p-card-pad flex flex-col gap-gutter-xs">
      <header class="flex items-start justify-between gap-gutter-xs">
        <div class="min-w-0">
          <div class="flex items-center gap-gutter-xs">
            <span class="font-code text-code-sm text-dark-primary">${escapeHtml(first.cert)} · ${escapeHtml(simLabel(first.sim).toUpperCase())}</span>
            <span class="inline-block w-2 h-2 rounded-full bg-accent" aria-hidden="true"></span>
          </div>
          <h3 class="font-headline text-title-lg text-dark-on-surface text-balance">${escapeHtml(certName(first.cert))}</h3>
        </div>
        ${badge('pending', t('panel.hero.pendingBadge', { count: first.preguntas.length }))}
      </header>
      <div class="flex flex-col gap-gutter-2xs">
        ${progressBar(0)}
        <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${escapeHtml(
          t('panel.hero.noProgress')
        )}</p>
      </div>
      <footer class="flex items-center gap-gutter-xs pt-gutter-2xs">
        <a href="#/examen/${encodeURIComponent(first.cert)}/${encodeURIComponent(first.sim)}" class="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-ring">
          ${icon('play_arrow', 'text-title-md')}
          <span>${escapeHtml(t('panel.startExam'))}</span>
        </a>
        <button type="button" data-scroll-notes class="inline-flex items-center justify-center gap-gutter-xs bg-dark-surface-container-low text-dark-primary px-card-pad py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high focus-ring">
          <span>${escapeHtml(t('panel.notes'))}</span>
        </button>
      </footer>
    </article>`;
}

function examCard(exam, expanded) {
  const { cert, sim } = exam;
  const total = exam.preguntas.length;
  const session = getSession(cert, sim);
  const result = getResult(cert, sim);
  const answered = answeredCount(session);

  let statusKind = 'pending';
  let statusLabel = t('panel.status.pending');
  let primaryLabel = t('panel.exam.start');
  let primaryAction = 'start';

  if (session && !session.finished) {
    statusKind = 'progress';
    statusLabel = t('panel.status.inProgress');
    primaryLabel = answered > 0
      ? t('panel.exam.continueCount', { answered, total })
      : t('panel.exam.continue');
  } else if (result) {
    statusKind = 'score';
    statusLabel = `${result.pct}%`;
    primaryLabel = t('panel.exam.repeat');
    primaryAction = 'restart';
  }

  const detailsId = `details-${cert}-${sim}`;
  const domains = exam.preguntas
    .slice(0, 3)
    .map((question) => question.dominio)
    .filter((value, index, array) => array.indexOf(value) === index)
    .join(', ');
  const description = exam.descripcion || t('panel.exam.fallbackDescription', { count: total, domains });

  const primaryClasses =
    'flex-1 inline-flex items-center justify-center bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-90 focus-ring';
  const secondaryClasses =
    'inline-flex items-center justify-center bg-dark-surface-container-low text-dark-primary px-card-pad py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-dark-surface-container-high focus-ring';
  const examHref = `#/examen/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}`;

  const primary =
    primaryAction === 'restart'
      ? `<button type="button" data-restart="${escapeHtml(cert)}|${escapeHtml(sim)}" class="${primaryClasses}"><span>${escapeHtml(primaryLabel)}</span></button>`
      : `<a href="${examHref}" class="${primaryClasses}"><span>${escapeHtml(primaryLabel)}</span></a>`;

  const secondary = result
    ? `<a href="#/resultados/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}" class="${secondaryClasses}"><span>${escapeHtml(t('panel.viewResults'))}</span></a>`
    : `<button type="button" data-scroll-notes class="${secondaryClasses}"><span>${escapeHtml(t('panel.viewNotes'))}</span></button>`;

  return `
    <article class="exam-card bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
      <button type="button" class="exam-toggle w-full text-left flex items-center justify-between gap-gutter-xs focus-ring rounded-sm" aria-expanded="${expanded ? 'true' : 'false'}" aria-controls="${escapeHtml(detailsId)}">
        <div class="min-w-0">
          <h3 class="font-title text-title-md text-dark-on-surface">${escapeHtml(exam.titulo)}</h3>
          <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${escapeHtml(examSummary(exam))}</p>
        </div>
        <div class="flex items-center gap-gutter-xs shrink-0">
          ${badge(statusKind, statusLabel)}
          ${icon('expand_more', `text-title-lg text-dark-on-surface-variant transition-transform duration-state-change ${expanded ? 'rotate-180' : ''}`)}
        </div>
      </button>
      <div id="${escapeHtml(detailsId)}" ${expanded ? '' : 'hidden'} class="exam-details pt-gutter-xs border-t border-dark-outline-variant flex flex-col gap-gutter-xs">
        <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(description)}</p>
        <div class="flex items-center gap-gutter-xs">
          ${primary}
          ${secondary}
        </div>
      </div>
    </article>`;
}

function tabsMarkup(data) {
  const certs = Object.keys(data);
  const active = certs[0];
  const tabs = certs
    .map((cert, index) => {
      const isActive = cert === active;
      const classes = isActive
        ? 'track-tab px-card-pad py-gutter-2xs rounded-sm bg-dark-primary text-dark-on-primary font-code text-code-sm transition-colors duration-state-change ease-state-change shrink-0'
        : 'track-tab px-card-pad py-gutter-2xs rounded-sm bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant font-code text-code-sm transition-colors duration-state-change ease-state-change hover:text-dark-on-surface shrink-0';
      const summary = data[cert] ? Object.keys(data[cert]).length : 0;
      return `<button role="tab" id="tab-${escapeHtml(cert)}" aria-selected="${isActive ? 'true' : 'false'}" aria-controls="panel-${escapeHtml(cert)}" tabindex="${isActive ? '0' : '-1'}" data-track="${escapeHtml(cert)}" data-summary="${escapeHtml(tn('panel.exams', summary))}" class="${classes}">${escapeHtml(cert)}</button>`;
    })
    .join('');

  const panels = certs
    .map((cert, certIndex) => {
      const exams = Object.entries(data[cert]);
      const cards = exams
        .map(([sim, exam], index) => {
          const fullExam = { ...exam, cert, sim };
          const isExpanded = certIndex === 0 && index === 0;
          return examCard(fullExam, isExpanded);
        })
        .join('');
      return `<div role="tabpanel" id="panel-${escapeHtml(cert)}" aria-labelledby="tab-${escapeHtml(cert)}" tabindex="0" class="track-panel flex flex-col gap-gutter-xs" ${certIndex === 0 ? '' : 'hidden'}>
        ${cards}
      </div>`;
    })
    .join('');

  return `
    <div class="flex items-center gap-gutter-xs border-b border-dark-outline-variant pb-gutter-xs overflow-x-auto" role="tablist" aria-label="${escapeHtml(t('panel.tabsAria'))}">
      ${tabs}
    </div>
    ${panels}`;
}

function notesMarkup() {
  return `
    <section aria-labelledby="notes-heading" class="flex flex-col gap-gutter-xs pb-gutter-md">
      <h2 id="notes-heading" class="font-headline text-headline-md text-dark-on-surface">${escapeHtml(
        t('panel.notesHeading')
      )}</h2>
      <div class="bg-dark-surface-container border border-dark-outline-variant rounded-md divide-y divide-dark-outline-variant">
        <button type="button" data-note="${escapeHtml(t('panel.notes.guideTitle'))}" class="p-card-pad flex items-center justify-between gap-gutter-xs hover:bg-dark-surface-container-high transition-colors duration-state-change text-left focus-ring">
          <div class="flex items-center gap-gutter-xs min-w-0">
            ${icon('menu_book', 'text-title-lg text-dark-primary shrink-0')}
            <div class="min-w-0">
              <p class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('panel.notes.guideTitle'))}</p>
              <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(
                t('panel.notes.guideDesc')
              )}</p>
            </div>
          </div>
          ${icon('chevron_right', 'text-title-lg text-dark-on-surface-variant shrink-0')}
        </button>
      </div>
      <div class="flex justify-end">
        <button type="button" data-clear-progress class="inline-flex items-center gap-gutter-2xs font-label text-label-sm text-dark-on-surface-variant hover:text-dark-error transition-colors duration-state-change focus-ring rounded-sm px-gutter-2xs py-gutter-2xs">
          ${icon('restart_alt', 'text-body-md')}
          <span>${escapeHtml(t('panel.clearProgress'))}</span>
        </button>
      </div>
    </section>`;
}

export function renderPanel(app, ctx) {
  const { data } = ctx;
  const average = getAveragePct();
  const firstCert = Object.keys(data)[0] || '';
  const summaryCount = firstCert ? Object.keys(data[firstCert]).length : 0;
  setPageTitle(t('panel.pageTitle'));

  app.innerHTML = `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs">
        <div class="w-8 h-8 rounded bg-dark-primary text-dark-on-primary flex items-center justify-center shrink-0">
          ${icon('cloud_done', 'text-title-lg')}
        </div>
        <div>
          <h1 class="font-headline text-title-lg text-dark-on-surface leading-tight">CloudPrep AWS</h1>
          <p class="font-body text-label-md text-dark-on-surface-variant">${escapeHtml(t('panel.subtitle'))}</p>
        </div>
      </div>
      <div class="flex items-center gap-gutter-2xs">
        <span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant font-code text-code-sm tabular-nums">${
          average === null ? '—' : escapeHtml(t('panel.average', { value: average }))
        }</span>
        ${languageSelector()}
      </div>
    </header>

    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <section aria-labelledby="resume-heading">
        <h2 id="resume-heading" class="sr-only">${escapeHtml(t('panel.resumeSr'))}</h2>
        ${heroMarkup(data)}
      </section>

      <section aria-labelledby="exams-heading" class="flex flex-col gap-gutter-xs">
        <div class="flex items-baseline justify-between gap-gutter-xs">
          <h2 id="exams-heading" class="font-headline text-headline-md text-dark-on-surface">${escapeHtml(
            t('panel.examsHeading')
          )}</h2>
          <span class="font-body text-label-md text-dark-on-surface-variant tabular-nums" id="track-summary">${escapeHtml(
            tn('panel.exams', summaryCount)
          )}</span>
        </div>
        <div class="flex flex-col gap-gutter-xs">
          ${tabsMarkup(data)}
        </div>
      </section>

      ${notesMarkup()}
    </main>`;

  const tabs = Array.from(app.querySelectorAll('.track-tab'));
  const panels = Array.from(app.querySelectorAll('.track-panel'));
  const summary = app.querySelector('#track-summary');

  function activateTab(tab) {
    const panelId = tab.getAttribute('aria-controls');
    tabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      item.classList.toggle('bg-dark-primary', active);
      item.classList.toggle('text-dark-on-primary', active);
      item.classList.toggle('bg-dark-surface-container', !active);
      item.classList.toggle('text-dark-on-surface-variant', !active);
      item.classList.toggle('border', !active);
      item.classList.toggle('border-dark-outline-variant', !active);
    });
    panels.forEach((panel) => {
      panel.hidden = panel.id !== panelId;
    });
    if (summary) summary.textContent = tab.getAttribute('data-summary') || '';
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      let targetIndex = null;
      if (event.key === 'ArrowRight') targetIndex = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') targetIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') targetIndex = 0;
      if (event.key === 'End') targetIndex = tabs.length - 1;
      if (targetIndex === null) return;
      event.preventDefault();
      const target = tabs[targetIndex];
      activateTab(target);
      target.focus();
    });
  });

  app.querySelectorAll('.exam-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      if (!panel) return;
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
      const iconElement = button.querySelector('.material-symbols-outlined');
      if (iconElement) iconElement.classList.toggle('rotate-180', !expanded);
    });
  });

  app.querySelectorAll('[data-scroll-notes]').forEach((button) => {
    button.addEventListener('click', () => {
      const heading = app.querySelector('#notes-heading');
      if (heading) heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

app.querySelectorAll('[data-note]').forEach((button) => {
    button.addEventListener('click', () => {
      toast(t('panel.notesSoon'));
    });
  });

  app.querySelectorAll('[data-restart]').forEach((button) => {
    button.addEventListener('click', () => {
      const [cert, sim] = button.getAttribute('data-restart').split('|');
      confirmDialog({
        title: t('panel.restart.title'),
        message: t('panel.restart.message'),
        confirmLabel: t('panel.restart.confirm'),
      }).then((confirmed) => {
        if (!confirmed) return;
        deleteSession(cert, sim);
        ctx.navigate(`#/examen/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}`);
      });
    });
  });

  app.querySelector('[data-clear-progress]')?.addEventListener('click', () => {
    confirmDialog({
      title: t('panel.clear.title'),
      message: t('panel.clear.message'),
      confirmLabel: t('panel.clear.confirm'),
      danger: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      if (clearProgress()) {
        toast(t('panel.clear.done'));
        ctx.refresh();
      } else {
        toast(t('panel.clear.error'), 'error');
      }
    });
  });

  app.querySelector('main')?.setAttribute('aria-busy', 'false');
}
