import { getExam, simLabel } from '../data.js';
import { t, tn } from '../i18n.js';
import { deleteSession, getResult } from '../storage.js';
import { formatCorrect, formatSelection, scoreExam } from '../exam.js';
import {
  escapeHtml,
  icon,
  languageSelector,
  questionNumber,
  setPageTitle,
  timeLabel,
} from '../ui.js';

function timeUsedLabel(ms) {
  return timeLabel(ms);
}

function headerMarkup(exam, passed) {
  const shortTitle = exam.titulo.split('·')[1]?.trim() || exam.titulo;
  const badge = passed
    ? `<span class="px-gutter-xs py-gutter-2xs rounded-sm bg-success-container text-on-success-container font-label text-label-md shrink-0">${escapeHtml(t('results.passed'))}</span>`
    : `<span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-error-container text-dark-on-error-container font-label text-label-md shrink-0">${escapeHtml(t('results.failed'))}</span>`;
  return `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <a href="#/" aria-label="${escapeHtml(t('common.backToPanel'))}" class="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high hover:text-dark-on-surface shrink-0 focus-ring">
          ${icon('arrow_back', 'text-title-lg')}
        </a>
        <div class="min-w-0">
          <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(
            t('results.headerTitle', { sim: simLabel(exam.sim) })
          )}</h1>
          <p class="font-code text-code-sm text-dark-on-surface-variant">${escapeHtml(exam.cert)} · ${escapeHtml(shortTitle)}</p>
        </div>
      </div>
      <div class="flex items-center gap-gutter-2xs shrink-0">
        ${badge}
        ${languageSelector()}
      </div>
    </header>`;
}

function missingResult(app) {
  setPageTitle(t('results.missing.pageTitle'));
  app.innerHTML = `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <a href="#/" aria-label="${escapeHtml(t('common.backToPanel'))}" class="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant hover:bg-dark-surface-container-high shrink-0 focus-ring">${icon('arrow_back', 'text-title-lg')}</a>
        <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(t('results.missing.title'))}</h1>
      </div>
      ${languageSelector()}
    </header>
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs items-start">
        ${icon('history', 'text-display-lg-mobile text-dark-primary')}
        <p class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('results.missing.subtitle'))}</p>
        <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(t('results.missing.body'))}</p>
        <a href="#/" class="w-full inline-flex items-center justify-center bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg hover:opacity-90 focus-ring">${escapeHtml(t('results.goPanel'))}</a>
      </div>
    </main>`;
}

export function renderResults(app, ctx, cert, sim) {
  const exam = getExam(ctx.data, cert, sim);
  if (!exam) {
    missingResult(app);
    return undefined;
  }

  const result = getResult(cert, sim);
  if (!result) {
    missingResult(app);
    return undefined;
  }

  const pass = exam.aprobado_pct ?? 70;
  const score = scoreExam(exam, result.answers);
  const pct = Number.isFinite(result.pct) ? result.pct : score.pct;
  const passed = pct >= pass;
  const answered = Object.values(result.answers || {}).filter(
    (selection) => Array.isArray(selection) && selection.length > 0
  ).length;

  setPageTitle(t('results.pageTitle', { title: exam.titulo }));

  const domainRows = score.domains
    .map((domain) => {
      const color = domain.pct >= pass ? 'bg-dark-primary' : 'bg-accent';
      return `<div class="flex flex-col gap-gutter-2xs pt-gutter-2xs first:pt-0">
        <div class="flex items-center justify-between gap-gutter-xs">
          <span class="font-body text-body-sm text-dark-on-surface">${escapeHtml(domain.name)}</span>
          <span class="font-code text-code-sm text-dark-on-surface-variant tabular-nums">${domain.correct}/${domain.total} (${domain.pct}%)</span>
        </div>
        <div class="w-full h-1.5 bg-dark-surface-container-high rounded-full overflow-hidden">
          <div class="h-full ${color} rounded-full" style="width: ${domain.pct}%"></div>
        </div>
      </div>`;
    })
    .join('');

  const failureCards = score.failures
    .map((failure) => {
      const index = exam.preguntas.indexOf(failure.question);
      return `<article class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between gap-gutter-xs">
          <span class="font-code text-code-sm text-dark-primary">${escapeHtml(
            t('results.questionLabel', { n: questionNumber(index) })
          )}</span>
          <span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-error-container text-dark-on-error-container font-label text-label-md">${escapeHtml(
            t('results.failedBadge')
          )}</span>
        </div>
        <p class="font-title text-title-md text-dark-on-surface text-pretty">${escapeHtml(failure.question.enunciado)}</p>
        <div class="flex flex-col gap-gutter-2xs text-body-sm font-body">
          <p class="text-dark-error">${escapeHtml(
            t('results.yourAnswer', { answer: formatSelection(failure.question, failure.selection) })
          )}</p>
          <p class="text-dark-on-surface">${escapeHtml(
            t('results.correctAnswer', { answer: formatCorrect(failure.question) })
          )}</p>
        </div>
        <p class="font-body text-body-sm text-dark-on-surface-variant bg-dark-surface-container p-gutter-xs rounded text-balance">${escapeHtml(failure.question.explicacion)}</p>
        ${
          failure.question.referencia_url
            ? `<a href="${escapeHtml(failure.question.referencia_url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-gutter-2xs font-label text-label-md text-dark-primary hover:underline underline-offset-2 break-all">
                ${icon('open_in_new', 'text-body-md shrink-0')}
                <span>${escapeHtml(t('exam.feedback.viewReference'))}</span>
              </a>`
            : ''
        }
      </article>`;
    })
    .join('');

  const reviewSection =
    score.failures.length === 0
      ? `<div class="bg-dark-surface-container-low border border-success rounded-md p-card-pad flex items-center gap-gutter-xs">
          ${icon('check_circle', 'text-headline-lg text-success shrink-0')}
          <div>
            <p class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('results.allCorrect.title'))}</p>
            <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(t('results.allCorrect.body'))}</p>
          </div>
        </div>`
      : failureCards;

  app.innerHTML = `
    ${headerMarkup(exam, passed)}
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <article class="bg-dark-surface-container-low border ${passed ? 'border-dark-primary' : 'border-dark-error'} rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <div class="flex items-baseline justify-between gap-gutter-xs">
          <div>
            <span class="font-label text-label-md text-dark-on-surface-variant">${escapeHtml(t('results.finalScore'))}</span>
            <p class="font-display text-display-lg-mobile text-dark-on-surface tabular-nums">${pct}%</p>
          </div>
          <div class="text-right">
            <p class="font-headline text-title-lg text-dark-on-surface tabular-nums">${score.correct} / ${score.total}</p>
            <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${timeUsedLabel(result.timeMs)}</p>
          </div>
        </div>
        <div class="w-full h-2 bg-dark-surface-container-high rounded-full overflow-hidden" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(t('results.scoreAria', { pct }))}">
          <div class="h-full ${passed ? 'bg-success' : 'bg-dark-error'} rounded-full" style="width: ${pct}%"></div>
        </div>
        <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
          ${escapeHtml(t(passed ? 'results.passText' : 'results.failText', { pass }))}
          ${answered < score.total ? ` ${escapeHtml(tn('results.unanswered', score.total - answered))}` : ''}
        </p>
      </article>

      <section aria-labelledby="domains-heading" class="flex flex-col gap-gutter-xs">
        <h2 id="domains-heading" class="font-headline text-headline-md text-dark-on-surface">${escapeHtml(t('results.domainsHeading'))}</h2>
        <div class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col">
          ${domainRows}
        </div>
      </section>

      <section aria-labelledby="review-heading" class="flex flex-col gap-gutter-xs">
        <div class="flex items-baseline justify-between gap-gutter-xs">
          <h2 id="review-heading" class="font-headline text-headline-md text-dark-on-surface">${escapeHtml(t('results.reviewHeading'))}</h2>
          <span class="font-label text-label-md text-dark-on-surface-variant tabular-nums">${escapeHtml(tn('results.incorrectCount', score.failures.length))}</span>
        </div>
        ${reviewSection}
      </section>

      <div class="flex items-center gap-gutter-xs pb-gutter-md">
        <button type="button" data-repeat class="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-ring">
          <span>${escapeHtml(t('results.repeat'))}</span>
        </button>
        <a href="#/" class="inline-flex items-center justify-center gap-gutter-xs bg-dark-surface-container-low text-dark-primary px-card-pad py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high focus-ring">
          <span>${escapeHtml(t('results.goPanel'))}</span>
        </a>
      </div>
    </main>`;

  app.querySelector('[data-repeat]')?.addEventListener('click', () => {
    deleteSession(cert, sim);
    ctx.navigate(`#/examen/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}`);
  });
}
