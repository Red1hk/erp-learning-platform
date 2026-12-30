<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import {
    finishTour, loadTourProgress, saveTourProgress, shouldAutoTour, skipTours,
    type TourLanguage, type TourProgress, type TourStep,
  } from '../lib/tourProgress';

  let {
    area, steps, language, theme = 'light', enabled, autoEligible, replayRequest,
  }: {
    area: string | null;
    steps: readonly TourStep[];
    language: TourLanguage;
    theme?: 'light' | 'dark';
    enabled: boolean;
    autoEligible: boolean;
    replayRequest: number;
  } = $props();

  type Rect = { left: number; top: number; width: number; height: number };
  type Point = { left: number; top: number };
  let dialog: HTMLDialogElement;
  let panel = $state<HTMLDivElement>();
  let heading = $state<HTMLHeadingElement>();
  let progress: TourProgress | null = null;
  let activeArea = $state<string | null>(null);
  let stepIndex = $state(0);
  let active = $state(false);
  let highlight = $state<Rect | null>(null);
  let position = $state<Point | null>(null);
  let handledReplay = 0;
  let previousFocus: HTMLElement | null = null;
  let frame = 0;
  let target = $state<HTMLElement | null>(null);
  let observer: ResizeObserver | null = null;
  let generation = 0;

  let step = $derived(steps[stepIndex]);
  let labels = $derived(language === 'fr' ? {
    title: 'Visite guidée', back: 'Précédent', next: 'Suivant', skip: 'Ignorer les visites',
    done: 'Terminer', count: 'Étape', of: 'sur',
    fallback: 'Cet élément est indisponible dans cette vue. Vous pouvez poursuivre la visite.',
  } : {
    title: 'Guided tour', back: 'Back', next: 'Next', skip: 'Skip tours',
    done: 'Done', count: 'Step', of: 'of',
    fallback: 'This element is unavailable in this view. You can continue the tour.',
  });

  function findTarget(current: TourStep): HTMLElement | null {
    const selectors = typeof current.target === 'string' ? [current.target] : current.target;
    for (const selector of selectors) {
      try {
        for (const candidate of document.querySelectorAll<HTMLElement>(selector)) {
          const rect = candidate.getBoundingClientRect();
          const style = getComputedStyle(candidate);
          if (candidate !== dialog && !dialog?.contains(candidate) && rect.width > 0 && rect.height > 0 &&
              rect.right > 0 && rect.left < window.innerWidth &&
              style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0') return candidate;
        }
      } catch { /* A stale selector must not block the tour. */ }
    }
    return null;
  }

  function layout() {
    if (!active || !step || !dialog?.open || !panel) return;
    const nextTarget = findTarget(step);
    if (nextTarget !== target) {
      observer?.disconnect();
      target = nextTarget;
      if (target) observer?.observe(target);
      observer?.observe(panel);
    }
    const viewport = dialog.getBoundingClientRect();
    const width = viewport.width, height = viewport.height;
    const margin = Math.min(16, width / 10), gap = 14, pad = 5;
    const card = panel.getBoundingClientRect();
    const cardWidth = Math.min(card.width, width - margin * 2);
    const cardHeight = Math.min(card.height, height - margin * 2);
    let spot: Rect | null = null;
    if (target) {
      const rect = target.getBoundingClientRect();
      const left = Math.max(1, rect.left - viewport.left - pad);
      const top = Math.max(1, rect.top - viewport.top - pad);
      const right = Math.min(width - 1, rect.right - viewport.left + pad);
      const bottom = Math.min(height - 1, rect.bottom - viewport.top + pad);
      if (right > left && bottom > top) spot = {left,top,width:right-left,height:bottom-top};
    }
    const clamp = (value: number, size: number, bound: number) =>
      Math.max(margin, Math.min(value, bound - size - margin));

    let destination: Point | null = null;
    if (spot) {
      const right = spot.left + spot.width, bottom = spot.top + spot.height;
      const options = [
        {space: height - bottom, need: cardHeight, pos: {left: clamp(spot.left + (spot.width - cardWidth)/2, cardWidth, width), top: bottom + gap}},
        {space: spot.top, need: cardHeight, pos: {left: clamp(spot.left + (spot.width - cardWidth)/2, cardWidth, width), top: spot.top - gap - cardHeight}},
        {space: width - right, need: cardWidth, pos: {left: right + gap, top: clamp(spot.top + (spot.height-cardHeight)/2, cardHeight,height)}},
        {space: spot.left, need: cardWidth, pos: {left: spot.left-gap-cardWidth, top: clamp(spot.top+(spot.height-cardHeight)/2,cardHeight,height)}},
      ].filter(option => option.space >= option.need + gap + margin);
      // Prefer above/below for reading order, then either side.
      destination = options[0]?.pos ?? null;
    }
    highlight = destination ? spot : null;
    position = destination ?? {left: clamp((width-cardWidth)/2,cardWidth,width), top: clamp((height-cardHeight)/2,cardHeight,height)};
  }

  function scheduleLayout() {
    if (!active || frame) return;
    frame = requestAnimationFrame(() => { frame = 0; layout(); });
  }

  async function showStep() {
    const token = ++generation;
    // Keep the old layout visible until the new DOM is measured.
    await tick();
    if (!active || token !== generation || !step || !dialog?.open) return;
    if (panel) observer?.observe(panel);
    const anchor = findTarget(step);
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      if (rect.top < 12 || rect.bottom > window.innerHeight - 12 ||
          rect.left < 0 || rect.right > window.innerWidth) {
        anchor.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      }
    }
    layout();
    scheduleLayout();
    heading?.focus({ preventScroll: true });
  }

  async function start(currentArea: string) {
    if (!steps.length || !dialog) return;
    if (!active) previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeArea = currentArea;
    stepIndex = 0;
    active = true;
    const token = ++generation;
    await tick();
    if (!active || token !== generation) return;
    try { if (!dialog.open) dialog.showModal(); }
    catch {
      // Unsupported/unavailable modal should never trap the visitor or repeatedly reopen.
      close('skip');
      return;
    }
    await showStep();
  }

  function close(reason: 'done' | 'skip' | 'navigation') {
    const areaAtClose = activeArea;
    if (progress && areaAtClose && reason !== 'navigation') {
      progress = reason === 'done' ? finishTour(progress, areaAtClose) : skipTours(progress);
      saveTourProgress(progress);
    }
    generation++;
    active = false;
    activeArea = null;
    highlight = null;
    position = null;
    target = null;
    observer?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (dialog?.open) dialog.close();
    if (reason !== 'navigation') {
      const focus = previousFocus?.isConnected && previousFocus !== document.body
        ? previousFocus : document.querySelector<HTMLElement>('[data-testid="replay-tour"]');
      focus?.focus({ preventScroll: true });
    }
    previousFocus = null;
  }

  function move(delta: number) {
    stepIndex = Math.max(0, Math.min(steps.length - 1, stepIndex + delta));
    void showStep();
  }

  function trapTab(event: KeyboardEvent) {
    if (event.key !== 'Tab') return;
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
      .filter(button => button.getClientRects().length > 0);
    if (!buttons.length) return;
    const current = buttons.findIndex(button => button === document.activeElement);
    const next = event.shiftKey
      ? (current <= 0 ? buttons.length - 1 : current - 1)
      : (current + 1) % buttons.length;
    event.preventDefault();
    buttons[next].focus({ preventScroll: true });
  }

  function cancel(event: Event) {
    event.preventDefault();
    close('skip');
  }

  onMount(() => {
    observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(scheduleLayout);
    window.addEventListener('resize', scheduleLayout);
    window.addEventListener('scroll', scheduleLayout, true);
    window.visualViewport?.addEventListener('resize', scheduleLayout);
    return () => {
      generation++;
      observer?.disconnect();
      window.removeEventListener('resize', scheduleLayout);
      window.removeEventListener('scroll', scheduleLayout, true);
      window.visualViewport?.removeEventListener('resize', scheduleLayout);
      if (frame) cancelAnimationFrame(frame);
      if (dialog?.open) dialog.close();
    };
  });

  $effect(() => {
    // Only route/eligibility/replay changes can start a tour. Reading active/step state
    // here would otherwise re-open it after every interaction.
    const currentArea = area, currentSteps = steps, ready = enabled, eligible = autoEligible, requested = replayRequest;
    untrack(() => {
      if (!ready) return;
      if (!progress) {
        progress = loadTourProgress(eligible);
        saveTourProgress(progress);
      }
      const replay = requested !== handledReplay;
      handledReplay = requested;
      if (active && activeArea !== currentArea) close('navigation');
      if (currentArea && currentSteps.length && (replay || (!active && shouldAutoTour(progress, currentArea)))) {
        void start(currentArea);
      }
    });
  });

  $effect(() => {
    // Translations and step registry changes can change panel size and target geometry.
    if (active && step && language && theme) scheduleLayout();
  });
</script>

<dialog bind:this={dialog} data-testid="guided-tour" aria-labelledby="tour-heading" aria-describedby="tour-description"
  aria-modal="true" data-theme={theme} oncancel={cancel} onkeydown={trapTab}>
  {#if active && step}
    {#if highlight}
      <div class="spotlight" data-testid="tour-highlight" aria-hidden="true"
        style:left={`${highlight.left}px`} style:top={`${highlight.top}px`}
        style:width={`${highlight.width}px`} style:height={`${highlight.height}px`}></div>
    {:else}
      <div class="scrim" aria-hidden="true"></div>
    {/if}
    <div class="tour-panel" bind:this={panel} style:left={position ? `${position.left}px` : '50%'}
      style:top={position ? `${position.top}px` : '50%'} style:translate={position ? 'none' : '-50% -50%'}
      data-step={step.id}>
      <div class="tour-kicker">
        <span>{labels.title}</span>
        <span>{labels.count} {stepIndex + 1} {labels.of} {steps.length}</span>
      </div>
      <div class="tour-copy">
        <h2 bind:this={heading} id="tour-heading" tabindex="-1">{step.title[language]}</h2>
        <p id="tour-description">{step.body[language]}</p>
        {#if target === null && position}
          <p class="tour-note">{labels.fallback}</p>
        {/if}
      </div>
      <div class="tour-actions">
        <button class="tour-skip-button" type="button" data-testid="tour-skip" onclick={() => close('skip')}>{labels.skip}</button>
        <div class="tour-navigation">
          {#if stepIndex > 0}
            <button type="button" class="tour-back-button" data-testid="tour-back" onclick={() => move(-1)}>{labels.back}</button>
          {/if}
          {#if stepIndex === steps.length - 1}
            <button type="button" class="tour-primary-button" data-testid="tour-done" onclick={() => close('done')}>{labels.done}</button>
          {:else}
            <button type="button" class="tour-primary-button" data-testid="tour-next" onclick={() => move(1)}>{labels.next} <span aria-hidden="true">→</span></button>
          {/if}
        </div>
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    --tour-cyan: #67e8f9;
    --tour-message: #cffafe;
    --tour-ink: #111827;
    --tour-text: #f1f5f9;
    position: fixed; inset: 0; width: 100vw; height: 100dvh;
    max-width: none; max-height: none;
    padding: 0; margin: 0; border: 0;
    background: transparent; overflow: hidden;
    color: var(--tour-text);
  }
  dialog::backdrop { background: transparent; }
  dialog[data-theme="dark"] { --tour-ink: #101722; --tour-cyan: #a5f3fc; }
  .spotlight {
    position: absolute; box-sizing: border-box;
    border: 2px solid var(--tour-cyan); border-radius: 9px;
    box-shadow: 0 0 0 100vmax rgb(3 10 23 / 67%);
    pointer-events: none;
  }
  .scrim { position: absolute; inset: 0; background: rgb(3 10 23 / 67%); pointer-events: none; }
  .tour-panel {
    position: absolute; width: min(350px, calc(100% - 32px));
    max-height: calc(100% - 32px); overflow: auto;
    box-sizing: border-box; background: var(--tour-ink);
    border: 1px solid var(--tour-cyan); border-radius: 12px;
    box-shadow: 0 10px 32px rgb(0 0 0 / .24);
    font-family: inherit; color: var(--tour-text);
  }
  .tour-kicker {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    background: var(--tour-cyan); color: #111827;
    padding: 9px 14px; font-size: .75rem; font-weight: 700;
  }
  .tour-copy { padding: 15px 16px 14px; color: #111827; background: var(--tour-message); }
  .tour-copy h2 { margin: 0 0 7px; color: #111827; font-size: 1rem; font-weight: 700; line-height: 1.35; }
  .tour-copy h2:focus { outline: none; }
  .tour-copy p { margin: 0; color: #164e63; font-size: .875rem; line-height: 1.5; }
  .tour-copy p.tour-note { margin-top: 8px; font-size: .75rem; color: #155e75; }
  .tour-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px 10px; }
  .tour-navigation { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; }
  button {
    border: 1px solid transparent; font: inherit; font-size: .75rem; font-weight: 700;
    border-radius: 7px; line-height: 1.3; min-height: 36px; padding: 7px 9px;
    cursor: pointer; text-align: center; color: #e2e8f0; background: transparent;
  }
  button:focus-visible { outline: 3px solid var(--tour-cyan); outline-offset: 3px; }
  button.tour-skip-button { text-decoration: underline; text-underline-offset: 3px; }
  button.tour-back-button { border-color: #64748b; }
  button.tour-primary-button { background: var(--tour-cyan); color: #111827; min-width: 64px; text-decoration: none; }
  button:hover { filter: brightness(1.14); }
  @media (prefers-reduced-motion: reduce) {
    dialog, .tour-panel, .spotlight { animation: none; transition: none; }
  }
</style>
