import { getExam } from '../data.js';
import { t, tn } from '../i18n.js';
import { getSession, saveSession } from '../storage.js';
import {
  createSession,
  finishAttempt,
  formatCorrect,
  isQuestionCorrect,
  isSelectionComplete,
  normalizeSelection,
} from '../exam.js';
import {
  answeredCount,
  confirmDialog,
  escapeHtml,
  expectedSelectionLabel,
  icon,
  languageSelector,
  questionNumber,
  setPageTitle,
  timeLabel,
  toast,
} from '../ui.js';

function progressBar(pct) {
  const width = Math.max(0, Math.min(100, Number(pct) || 0));
  return `<div class="w-full h-1.5 bg-dark-surface-container-high rounded-full overflow-hidden" role="progressbar" aria-valuenow="${width}" aria-valuemin="0" aria-valuemax="100">
    <div class="h-full bg-dark-primary rounded-full transition-all duration-surface-enter" style="width: ${width}%"></div>
  </div>`;
}

function headerMarkup(exam, badge, timer = '') {
  return `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <a href="#/" aria-label="${escapeHtml(t('common.backToPanel'))}" class="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high hover:text-dark-on-surface shrink-0 focus-ring">
          ${icon('arrow_back', 'text-title-lg')}
        </a>
        <div class="min-w-0">
          <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(exam.titulo)}</h1>
          <p class="font-code text-code-sm text-dark-on-surface-variant tabular-nums">${escapeHtml(
            t('exam.headerMeta', { cert: exam.cert, count: exam.preguntas.length })
          )}</p>
        </div>
      </div>
      <div class="flex flex-col items-end gap-gutter-2xs shrink-0">
        ${badge}
        <div class="flex items-center gap-gutter-2xs">
          ${timer}
          ${languageSelector()}
        </div>
      </div>
    </header>`;
}

function modeBadge(mode) {
  if (mode === 'examen') {
    return `<span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-primary-container text-dark-on-primary-container font-label text-label-md" data-design-text-token="label-md">${escapeHtml(t('exam.mode.exam'))}</span>`;
  }
  return `<span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-tertiary-container text-dark-on-tertiary-container font-label text-label-md" data-design-text-token="label-md">${escapeHtml(t('exam.mode.study'))}</span>`;
}

function setupBadge() {
  return `<span class="px-gutter-xs py-gutter-2xs rounded-sm bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant font-label text-label-md">${escapeHtml(t('exam.setup'))}</span>`;
}

function timerMarkup() {
  return `<span class="inline-flex items-center gap-gutter-2xs font-code text-code-sm text-dark-on-surface-variant tabular-nums" data-timer-wrap>
    ${icon('schedule', 'text-body-md')}
    <span data-timer>--:--</span>
  </span>`;
}

function missingExam(app) {
  setPageTitle(t('exam.notFound.pageTitle'));
  app.innerHTML = `
    <header class="sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant px-page-margin py-card-pad flex items-center justify-between gap-gutter-xs">
      <div class="flex items-center gap-gutter-xs min-w-0">
        <a href="#/" aria-label="${escapeHtml(t('common.backToPanel'))}" class="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant hover:bg-dark-surface-container-high shrink-0 focus-ring">${icon('arrow_back', 'text-title-lg')}</a>
        <h1 class="font-headline text-title-lg text-dark-on-surface truncate">${escapeHtml(t('exam.notFound.pageTitle'))}</h1>
      </div>
      ${languageSelector()}
    </header>
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(
          t('exam.notFound.desc', { file: 'data/preguntas.json' })
        )}</p>
        <a href="#/" class="inline-flex items-center justify-center bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg hover:opacity-90 focus-ring">${escapeHtml(t('common.returnPanel'))}</a>
      </div>
    </main>`;
}

function startScreen(app, exam, ctx) {
  setPageTitle(t('exam.start.pageTitle', { title: exam.titulo }));
  const pass = exam.aprobado_pct ?? 70;
  app.innerHTML = `
    ${headerMarkup(exam, setupBadge())}
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container border border-dark-outline-variant rounded-md p-card-pad">
        <p class="font-body text-body-sm text-dark-on-surface-variant text-pretty">${escapeHtml(
          t('exam.start.intro')
        )}</p>
      </div>

      <form id="start-form" class="flex flex-col gap-gutter-md">
        <fieldset class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
          <legend class="sr-only">${escapeHtml(t('exam.modeLegend'))}</legend>
          <div class="flex items-baseline justify-between gap-gutter-xs">
            <h2 class="font-headline text-title-md text-dark-on-surface">${escapeHtml(t('exam.correctionHeading'))}</h2>
            <span class="font-code text-code-sm text-dark-on-surface-variant">${escapeHtml(
              t('exam.summary', { count: exam.preguntas.length, minutes: exam.duracion_min })
            )}</span>
          </div>

          <label class="option-row flex items-start gap-gutter-xs p-gutter-xs rounded border border-dark-outline-variant bg-dark-surface-container-low cursor-pointer transition-colors duration-state-change has-[:checked]:border-dark-primary has-[:checked]:bg-dark-primary-container">
            <input type="radio" name="exam-mode" value="estudio" class="mt-0.5 text-dark-primary focus:ring-dark-primary bg-dark-surface-container-high border-dark-outline" checked>
            <span class="flex flex-col gap-gutter-2xs min-w-0">
              <span class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('exam.mode.study'))}</span>
              <span class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(t('exam.study.desc'))}</span>
            </span>
          </label>

          <label class="option-row flex items-start gap-gutter-xs p-gutter-xs rounded border border-dark-outline-variant bg-dark-surface-container-low cursor-pointer transition-colors duration-state-change has-[:checked]:border-dark-primary has-[:checked]:bg-dark-primary-container">
            <input type="radio" name="exam-mode" value="examen" class="mt-0.5 text-dark-primary focus:ring-dark-primary bg-dark-surface-container-high border-dark-outline">
            <span class="flex flex-col gap-gutter-2xs min-w-0">
              <span class="font-title text-title-md text-dark-on-surface">${escapeHtml(t('exam.mode.exam'))}</span>
              <span class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(
                t('exam.exam.desc', { minutes: exam.duracion_min })
              )}</span>
            </span>
          </label>
        </fieldset>

        <div class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex items-center justify-between gap-gutter-xs">
          <div>
            <p class="font-label text-label-md text-dark-on-surface-variant">${escapeHtml(t('exam.passLabel'))}</p>
            <p class="font-headline text-title-lg text-dark-on-surface tabular-nums">${pass}%</p>
          </div>
          <div class="text-right">
            <p class="font-label text-label-md text-dark-on-surface-variant">${escapeHtml(t('exam.atEndLabel'))}</p>
            <p class="font-body text-body-sm text-dark-on-surface-variant">${escapeHtml(t('exam.atEndDesc'))}</p>
          </div>
        </div>

        <button type="submit" class="w-full inline-flex items-center justify-center gap-gutter-xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-ring">
          ${icon('play_arrow', 'text-title-md')}
          <span>${escapeHtml(t('exam.startButton'))}</span>
        </button>
      </form>
    </main>`;

  app.querySelector('#start-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const mode = app.querySelector('input[name="exam-mode"]:checked')?.value || 'estudio';
    createSession(exam.cert, exam.sim, exam, mode);
    ctx.refresh();
  });
}

function paletteMarkup(exam, session, paletteOpen) {
  const buttons = exam.preguntas
    .map((question, index) => {
      const selected = session.answers[question.id] || [];
      const isAnswered = selected.length > 0;
      const isCurrent = index === session.index;
      const classes = isCurrent
        ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
        : isAnswered
          ? 'bg-dark-surface-container-high text-dark-on-surface border-dark-outline-variant'
          : 'bg-dark-surface-container-low text-dark-on-surface-variant border-dark-outline-variant';
      return `<button type="button" data-goto="${index}" aria-label="${escapeHtml(
        t('exam.palette.goTo', { n: index + 1 })
      )}" aria-current="${isCurrent ? 'true' : 'false'}" class="h-8 rounded border ${classes} font-code text-code-sm tabular-nums transition-colors duration-state-change focus-ring">${index + 1}</button>`;
    })
    .join('');
  return `<div ${paletteOpen ? '' : 'hidden'} class="pt-gutter-xs border-t border-dark-outline-variant">
    <p class="sr-only">${escapeHtml(t('exam.palette.srOnly'))}</p>
    <div class="grid grid-cols-6 gap-gutter-2xs">${buttons}</div>
  </div>`;
}

function feedbackMarkup(question, selected, isCorrect, showFeedback) {
  if (!showFeedback) return '';
  const correct = formatCorrect(question);
  return `<div class="p-gutter-xs rounded bg-dark-surface-container-high text-dark-on-surface flex flex-col gap-gutter-2xs border ${isCorrect ? 'border-success' : 'border-dark-error'}" role="status" aria-live="polite">
    <p class="font-label text-label-md">${escapeHtml(t('exam.feedback.correctAnswer', { answer: correct }))}</p>
    <p class="font-body text-body-sm">${escapeHtml(question.explicacion)}</p>
    ${
      question.referencia_url
        ? `<a href="${escapeHtml(question.referencia_url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-gutter-2xs font-label text-label-md text-dark-primary hover:underline underline-offset-2 break-all">
            ${icon('open_in_new', 'text-body-md shrink-0')}
            <span>${escapeHtml(t('exam.feedback.viewReference'))}</span>
          </a>`
        : ''
    }
  </div>`;
}

function questionMarkup(question, index, session) {
  const selected = normalizeSelection(session.answers[question.id] || []);
  const study = session.mode === 'estudio';
  const complete = isSelectionComplete(question, selected);
  const autoEvaluated = study && complete;
  const revealed = study && Boolean(session.revealed?.[question.id]);
  const showFeedback = autoEvaluated || revealed;
  const isCorrect = isQuestionCorrect(question, selected);
  const feedbackStatus = autoEvaluated
    ? `<span class="q-status font-label text-label-md ${isCorrect ? 'text-success' : 'text-dark-error'}" role="status" aria-live="polite">${escapeHtml(
        isCorrect ? t('exam.status.correct') : t('exam.status.incorrect')
      )}</span>`
    : '';
  const toggle =
    study && !autoEvaluated
      ? `<button type="button" data-reveal class="answer-toggle inline-flex items-center gap-gutter-2xs px-card-pad py-gutter-2xs rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-primary font-label text-label-md hover:bg-dark-surface-container-high focus-ring" aria-expanded="${revealed ? 'true' : 'false'}">
          ${icon('visibility', 'text-body-md')}
          <span>${escapeHtml(revealed ? t('exam.hideAnswer') : t('exam.showAnswer'))}</span>
        </button>`
      : '';
  const autoNote = study
    ? ''
    : `<span class="font-label text-label-md text-dark-on-surface-variant">${escapeHtml(t('exam.autosaved'))}</span>`;

  const optionRows = Object.entries(question.opciones)
    .map(([letter, text]) => {
      const checked = selected.includes(letter);
      const inputType = question.tipo === 'multi' ? 'checkbox' : 'radio';
      return `<label class="option-row flex items-start gap-gutter-xs p-gutter-xs rounded border border-dark-outline-variant bg-dark-surface-container-low cursor-pointer transition-colors duration-state-change has-[:checked]:border-dark-primary has-[:checked]:bg-dark-primary-container">
        <input type="${inputType}" name="${escapeHtml(question.id)}" value="${escapeHtml(letter)}" ${checked ? 'checked' : ''} class="mt-0.5 ${inputType === 'checkbox' ? 'rounded-sm ' : ''}text-dark-primary focus:ring-dark-primary bg-dark-surface-container-high border-dark-outline">
        <span class="font-body text-body-sm text-dark-on-surface"><strong class="font-code text-code-sm mr-1">${escapeHtml(letter)}.</strong> ${escapeHtml(text)}</span>
      </label>`;
    })
    .join('');

  return `
    <article data-question-id="${escapeHtml(question.id)}" class="question-card bg-dark-surface-container-low border ${showFeedback ? (isCorrect ? 'border-success' : 'border-dark-error') : 'border-dark-outline-variant'} rounded-md p-card-pad flex flex-col gap-gutter-xs">
      <header class="flex items-center justify-between gap-gutter-xs">
        <span class="font-code text-code-sm text-dark-primary">${escapeHtml(t('exam.questionLabel', { n: questionNumber(index) }))}</span>
        <span class="px-gutter-xs py-gutter-2xs rounded-sm ${question.tipo === 'multi' ? 'bg-dark-tertiary-container text-dark-on-tertiary-container' : 'bg-dark-surface-container-high text-dark-on-surface-variant'} font-label text-label-md">${escapeHtml(expectedSelectionLabel(question))}</span>
      </header>
      <h2 class="font-title text-title-md text-dark-on-surface text-pretty">${escapeHtml(question.enunciado)}</h2>
      <div class="flex flex-col gap-gutter-xs pt-gutter-2xs">${optionRows}</div>
      <footer class="pt-gutter-2xs flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between gap-gutter-xs">
          ${toggle || `<span class="font-label text-label-md text-dark-on-surface-variant">&nbsp;</span>`}
          ${feedbackStatus || autoNote}
        </div>
        ${feedbackMarkup(question, selected, isCorrect, showFeedback)}
      </footer>
    </article>`;
}

export function renderExam(app, ctx, cert, sim) {
  const exam = getExam(ctx.data, cert, sim);
  if (!exam) {
    missingExam(app);
    return undefined;
  }

  let session = getSession(cert, sim);
  if (session?.finished) {
    ctx.navigate(`#/resultados/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}`, { replace: true });
    return undefined;
  }

  if (!session) {
    startScreen(app, exam, ctx);
    return undefined;
  }

  const total = exam.preguntas.length;
  session.index = Math.max(0, Math.min(session.index || 0, total - 1));
  setPageTitle(
    t('exam.pageTitle', {
      title: exam.titulo,
      mode: t(session.mode === 'examen' ? 'exam.mode.exam' : 'exam.mode.study'),
    })
  );

  app.innerHTML = `
    ${headerMarkup(exam, modeBadge(session.mode), timerMarkup())}
    <main class="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
      <div class="bg-dark-surface-container border border-dark-outline-variant rounded-md p-card-pad">
        <p class="font-body text-body-sm text-dark-on-surface-variant text-pretty">
          ${escapeHtml(t(session.mode === 'examen' ? 'exam.live.examIntro' : 'exam.live.studyIntro'))}
        </p>
      </div>
      <div id="exam-live" class="flex flex-col gap-gutter-md"></div>
    </main>`;

  const live = app.querySelector('#exam-live');
  let paletteOpen = false;
  let finishing = false;

  function paint() {
    session.index = Math.max(0, Math.min(session.index, total - 1));
    const question = exam.preguntas[session.index];
    const answered = answeredCount(session);
    const pending = total - answered;
    const pct = Math.round((answered / total) * 100);
    const isFirst = session.index === 0;
    const isLast = session.index === total - 1;

    live.innerHTML = `
      <section class="bg-dark-surface-container border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs" aria-label="${escapeHtml(
        t('exam.progressAria')
      )}">
        <div class="flex items-center justify-between gap-gutter-xs">
          <span class="font-code text-code-sm text-dark-primary tabular-nums">${escapeHtml(
            t('exam.questionOf', { n: questionNumber(session.index), total })
          )}</span>
          <button type="button" data-palette class="inline-flex items-center gap-gutter-2xs px-gutter-xs py-gutter-2xs rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface-variant font-label text-label-md hover:bg-dark-surface-container-high focus-ring" aria-expanded="${paletteOpen ? 'true' : 'false'}" aria-controls="question-palette">
            ${icon('grid_view', 'text-body-md')}
            <span>${escapeHtml(t('exam.index'))}</span>
            ${icon('expand_more', `text-body-md transition-transform duration-state-change ${paletteOpen ? 'rotate-180' : ''}`)}
          </button>
        </div>
        ${progressBar(pct)}
        <div class="flex items-center justify-between gap-gutter-xs">
          <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${escapeHtml(
            t('exam.counts', { answered, pending })
          )}</p>
          <p class="font-body text-body-sm text-dark-on-surface-variant tabular-nums">${pct}%</p>
        </div>
        <div id="question-palette">${paletteMarkup(exam, session, paletteOpen)}</div>
      </section>

      ${questionMarkup(question, session.index, session)}

      <section class="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-xs">
        <div class="flex items-center gap-gutter-xs">
          <button type="button" data-prev ${isFirst ? 'disabled' : ''} class="inline-flex items-center justify-center gap-gutter-2xs bg-dark-surface-container-low text-dark-primary px-card-pad py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg hover:bg-dark-surface-container-high disabled:opacity-40 disabled:cursor-not-allowed focus-ring">
            ${icon('arrow_back', 'text-body-md')}
            <span>${escapeHtml(t('exam.prev'))}</span>
          </button>
          <button type="button" data-next ${isLast ? 'disabled' : ''} class="flex-1 inline-flex items-center justify-center gap-gutter-2xs bg-dark-primary text-dark-on-primary px-gutter-md py-gutter-xs rounded border border-dark-primary font-label text-label-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed focus-ring">
            <span>${escapeHtml(t('exam.next'))}</span>
            ${icon('arrow_forward', 'text-body-md')}
          </button>
        </div>
        <button type="button" data-finish class="w-full inline-flex items-center justify-center gap-gutter-2xs bg-dark-surface-container-low text-dark-on-surface px-gutter-md py-gutter-xs rounded border border-dark-outline-variant font-label text-label-lg hover:bg-dark-surface-container-high focus-ring">
          ${icon('flag', 'text-body-md')}
          <span>${escapeHtml(t('exam.finishButton'))}</span>
        </button>
        <p class="font-body text-body-sm text-dark-on-surface-variant text-center">${escapeHtml(
          t('exam.savedLocally')
        )}</p>
      </section>`;

    bindLive();
  }

  function goTo(index) {
    session.index = Math.max(0, Math.min(index, total - 1));
    saveSession(session);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    paint();
    const heading = live.querySelector('.question-card h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.classList.add('outline-none');
      heading.focus({ preventScroll: true });
    }
  }

  function bindLive() {
    live.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((input) => {
      input.addEventListener('change', () => {
        const question = exam.preguntas[session.index];
        const values = Array.from(live.querySelectorAll(`input[name="${CSS.escape(question.id)}"]:checked`)).map(
          (element) => element.value
        );
        if (values.length === 0) {
          delete session.answers[question.id];
        } else if (question.tipo === 'single') {
          session.answers[question.id] = [values[values.length - 1]];
        } else {
          session.answers[question.id] = values;
        }
        saveSession(session);
        paint();
        if (values.length > 0) {
          const focused = live.querySelector(
            `input[name="${CSS.escape(question.id)}"][value="${CSS.escape(values[values.length - 1])}"]`
          );
          focused?.focus({ preventScroll: true });
        }
      });
    });

    live.querySelector('[data-reveal]')?.addEventListener('click', () => {
      const question = exam.preguntas[session.index];
      session.revealed = session.revealed || {};
      session.revealed[question.id] = !session.revealed[question.id];
      saveSession(session);
      paint();
    });

    live.querySelector('[data-palette]')?.addEventListener('click', () => {
      paletteOpen = !paletteOpen;
      paint();
    });

    live.querySelectorAll('[data-goto]').forEach((button) => {
      button.addEventListener('click', () => {
        goTo(Number(button.getAttribute('data-goto')));
      });
    });

    live.querySelector('[data-prev]')?.addEventListener('click', () => goTo(session.index - 1));
    live.querySelector('[data-next]')?.addEventListener('click', () => goTo(session.index + 1));
    live.querySelector('[data-finish]')?.addEventListener('click', requestFinish);
  }

  function updateTimers() {
    const now = Date.now();
    let value;
    let warning = false;
    if (session.mode === 'examen') {
      const remaining = Math.max(0, (session.deadline || now) - now);
      value = timeLabel(remaining);
      warning = remaining <= 5 * 60 * 1000;
      if (remaining <= 0 && !finishing) {
        finish(true);
        return;
      }
    } else {
      value = timeLabel(now - session.startedAt);
    }
    app.querySelectorAll('[data-timer]').forEach((element) => {
      element.textContent = value;
    });
    app.querySelectorAll('[data-timer-wrap]').forEach((element) => {
      element.classList.toggle('text-dark-error', warning);
      element.classList.toggle('text-dark-on-surface-variant', !warning);
    });
  }

  function finish(auto) {
    if (finishing) return;
    finishing = true;
    const result = finishAttempt(session, exam);
    const route = `#/resultados/${encodeURIComponent(cert)}/${encodeURIComponent(sim)}`;
    if (auto) toast(t('exam.timeUp'));
    ctx.navigate(route);
    return result;
  }

  function requestFinish() {
    const answered = answeredCount(session);
    const pending = total - answered;
    const message =
      pending === 0 ? t('exam.finish.noPending') : tn('exam.finish.pending', pending, { count: pending });
    confirmDialog({
      title: t('exam.finish.title'),
      message,
      confirmLabel: t('exam.finish.confirm'),
    }).then((confirmed) => {
      if (confirmed) finish(false);
    });
  }

  paint();
  updateTimers();
  const interval = window.setInterval(updateTimers, 1000);

  return () => {
    window.clearInterval(interval);
  };
}
