export function injectCommandStyles(): void {
  if (document.getElementById('pc-command-styles')) return;
  const style = document.createElement('style');
  style.id = 'pc-command-styles';
  style.textContent = `
    #pcv2-suggestions, #pcv2-param-hint {
      position: fixed; z-index: 2147483647; box-sizing: border-box;
      font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    #pcv2-suggestions {
      width: min(360px, calc(100vw - 16px)); max-height: 320px; overflow-y: auto;
      border: 1px solid #dde2ec; border-radius: 10px; background: rgba(255,255,255,.98);
      color: #172033; box-shadow: 0 16px 44px rgba(27,39,66,.18); backdrop-filter: blur(12px);
    }
    #pcv2-suggestions .pc-command-header {
      position: sticky; top: 0; height: 38px; display: flex; align-items: center;
      justify-content: space-between; padding: 0 10px; border-bottom: 1px solid #edf0f5;
      background: #fafbfc; color: #7a8497; font-size: 11px; font-weight: 700;
    }
    #pcv2-suggestions .pc-command-item {
      display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: center;
      min-height: 54px; margin: 4px; padding: 7px 9px; border-radius: 7px; cursor: pointer;
    }
    #pcv2-suggestions .pc-command-item.active { background: #eeeeff; }
    #pcv2-suggestions .pc-command-name { color: #3838a8; font-size: 13px; font-weight: 800; }
    #pcv2-suggestions .pc-command-desc { margin-top: 3px; color: #747f92; font-size: 11px; line-height: 1.35; }
    #pcv2-suggestions .pc-command-enter { color: #a1a8b5; font-size: 10px; opacity: 0; }
    #pcv2-suggestions .pc-command-item.active .pc-command-enter { opacity: 1; }
    #pcv2-param-hint {
      max-width: 390px; border: 1px solid #dde2ec; border-radius: 9px; background: #172033;
      color: #e8ecf4; box-shadow: 0 12px 34px rgba(27,39,66,.22); padding: 9px 11px;
      font-size: 12px; line-height: 1.45; pointer-events: none;
    }
    #pcv2-suggestions:has(.pc-parameter-form) { padding: 14px; }
    .pc-parameter-form { display: grid; gap: 10px; }
    .pc-parameter-form > strong { color: #172033; font-size: 14px; }
    .pc-parameter-field { display: grid; gap: 5px; color: #4c566b; font-size: 12px; font-weight: 700; }
    .pc-parameter-field input, .pc-parameter-field textarea {
      box-sizing: border-box; width: 100%; min-height: 36px; border: 1px solid #dbe1ea;
      border-radius: 6px; padding: 7px 9px; color: #172033;
      font-family: inherit; font-size: 13px; line-height: 1.4;
    }
    .pc-parameter-field textarea { min-height: 58px; resize: vertical; }
    .pc-parameter-actions { display: flex; justify-content: flex-end; gap: 7px; margin-top: 3px; }
    .pc-parameter-actions button {
      min-height: 32px; border: 1px solid #dbe1ea; border-radius: 6px;
      background: #fff; color: #4c566b; padding: 0 10px; font-weight: 700;
    }
    .pc-parameter-actions button[type=submit] { border-color: #5b5bd6; background: #5b5bd6; color: #fff; }
    .pc-parameter-error { color: #c43939; font-size: 12px; }
  `;
  (document.head || document.documentElement).appendChild(style);
}
