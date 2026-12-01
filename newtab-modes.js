(() => {
  'use strict';

  const SHEETS = {
    'deep-work': { title: 'A clear mind, one thing at a time.', copy: 'Give your attention to what matters now. Everything else can wait.' },
    'daily-plan': { title: 'Make room for what matters.', copy: 'Choose your next small step. A thoughtful plan leaves space to breathe.' },
    reset: { title: 'Pause. Reflect. Begin again.', copy: 'Notice what worked, let go of what did not, and start the week with intention.' }
  };
  const KEYS = { mode: 'nexusPageMode', sheet: 'nexusFocusSheet', overlay: 'nexusFocusOverlay' };
  const read = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* storage may be disabled */ } };

  function init() {
    const trigger = document.getElementById('pageModeTrigger');
    const menu = document.getElementById('pageModeMenu');
    const picker = document.getElementById('focusPickerBackdrop');
    const pickerClose = document.getElementById('closeFocusPicker');
    const focusWorkspace = document.getElementById('focusWorkspace');
    const focusTitle = document.getElementById('focusSheetTitle');
    const focusCopy = document.getElementById('focusSheetCopy');
    const toggleOverlay = document.getElementById('overlayNormalView');
    const categories = document.getElementById('boardCategoryNav');
    if (!trigger || !menu || !picker || !focusWorkspace) return;

    let mode = ['normal', 'focus', 'alternate'].includes(read(KEYS.mode)) ? read(KEYS.mode) : 'normal';
    let selectedSheet = read(KEYS.sheet);
    if (!SHEETS[selectedSheet]) selectedSheet = null;
    let overlay = read(KEYS.overlay) === 'true';

    const setPicker = (open) => {
      const wasOpen = !picker.hidden;
      picker.hidden = !open;
      if (open) picker.querySelector('[data-sheet]')?.focus();
      else if (wasOpen && mode === 'focus') document.getElementById('switchFocusSheet')?.focus();
      else if (wasOpen) trigger.focus();
    };
    const updateSheet = () => {
      const sheet = SHEETS[selectedSheet] || SHEETS['deep-work'];
      focusTitle.textContent = sheet.title;
      focusCopy.textContent = sheet.copy;
      document.body.classList.remove('focus-sheet-daily-plan', 'focus-sheet-reset');
      if (selectedSheet === 'daily-plan') document.body.classList.add('focus-sheet-daily-plan');
      if (selectedSheet === 'reset') document.body.classList.add('focus-sheet-reset');
    };
    const updateMode = (nextMode, askForSheet = false) => {
      mode = nextMode;
      document.body.classList.toggle('alternate-view', mode === 'alternate');
      document.body.classList.toggle('focus-mode', mode === 'focus');
      document.body.classList.toggle('focus-overlay-normal', mode === 'focus' && overlay);
      focusWorkspace.hidden = mode !== 'focus';
      categories.hidden = mode === 'focus' || !categories.children.length;
      document.querySelectorAll('[data-page-mode]').forEach(button => {
        const active = button.dataset.pageMode === mode;
        button.setAttribute('aria-checked', String(active));
      });
      toggleOverlay.setAttribute('aria-pressed', String(overlay));
      write(KEYS.mode, mode);
      updateSheet();
      if (mode === 'focus' && (askForSheet || !selectedSheet)) setPicker(true);
      else setPicker(false);
    };

    trigger.addEventListener('click', () => {
      const open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (open) menu.querySelector('[data-page-mode]')?.focus();
    });
    menu.addEventListener('click', event => {
      const modeButton = event.target.closest('[data-page-mode]');
      if (modeButton) {
        const next = modeButton.dataset.pageMode;
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        updateMode(next, next === 'focus' && mode !== 'focus' && !selectedSheet);
        return;
      }
      if (event.target.closest('[data-page-action="customize"]')) {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        document.getElementById('floatingSettingsBtn')?.click();
      }
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('#pageModeControl') && !menu.hidden) {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        if (!picker.hidden) {
          if (!selectedSheet) updateMode('normal');
          else setPicker(false);
        }
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
      if (event.key === 'ArrowDown' && event.target === trigger && !menu.hidden) {
        event.preventDefault();
        menu.querySelector('[data-page-mode]')?.focus();
      }
    });
    menu.addEventListener('keydown', event => {
      const items = [...menu.querySelectorAll('button')];
      const index = items.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus();
      }
    });

    document.querySelectorAll('[data-sheet]').forEach(button => button.addEventListener('click', () => {
      selectedSheet = button.dataset.sheet;
      write(KEYS.sheet, selectedSheet);
      updateSheet();
      setPicker(false);
    }));
    document.getElementById('switchFocusSheet')?.addEventListener('click', () => setPicker(true));
    pickerClose?.addEventListener('click', () => {
      if (!selectedSheet) updateMode('normal');
      setPicker(false);
    });
    picker.addEventListener('click', event => {
      if (event.target === picker && !selectedSheet) updateMode('normal');
    });
    toggleOverlay.addEventListener('click', () => {
      overlay = !overlay;
      write(KEYS.overlay, String(overlay));
      document.body.classList.toggle('focus-overlay-normal', mode === 'focus' && overlay);
      toggleOverlay.setAttribute('aria-pressed', String(overlay));
    });

    // Category chips follow the user's actual boards, so the navigation stays in sync
    // when boards are renamed, added, or removed.
    const syncCategories = () => {
      const boards = [...document.querySelectorAll('.container .board')];
      categories.replaceChildren();
      boards.forEach(board => {
        const title = board.querySelector('.board-title-text')?.textContent.trim();
        if (!title) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = title;
        chip.setAttribute('aria-label', `Jump to ${title} bookmarks`);
        chip.addEventListener('click', () => {
          board.scrollIntoView({ behavior: 'smooth', block: 'start' });
          categories.querySelectorAll('button').forEach(item => item.removeAttribute('aria-current'));
          chip.setAttribute('aria-current', 'true');
        });
        categories.append(chip);
      });
      categories.hidden = mode === 'focus' || !categories.children.length;
    };
    syncCategories();
    const boardRoot = document.querySelector('.container');
    if (boardRoot) new MutationObserver(syncCategories).observe(boardRoot, { childList: true, subtree: true, characterData: true });

    updateMode(mode, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
