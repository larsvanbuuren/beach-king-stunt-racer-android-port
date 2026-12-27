// Draait in de pagina van het spel, vóór de speler zelf.
(() => {
  const edition = sessionStorage.getItem('bk-launch');
  sessionStorage.removeItem('bk-launch');
  // Na "afsluiten" herlaadt het spel zijn pagina. Ga dan terug naar het startscherm.
  if (!edition) { location.replace('../'); return; }

  // De speler houdt in data-mode bij of er een menu, een filmpje of een rit bezig is.
  const mode = () => document.querySelector('dialog[open]') ? 'dialog' : document.querySelector('.bk-touch')?.dataset.mode;
  // In menu's: onderste knop (0) = kiezen (1 bij de speler), rechterknop (1) = terug (2).
  // In filmpjes slaat de onderste knop over (2). Tijdens het rijden blijft alles gelijk.
  const layout = buttons => {
    const now = mode(), next = Array.from(buttons), off = { pressed: false, touched: false, value: 0 };
    const either = (a, b) => a.pressed || a.value >= 0.5 ? a : b;
    if (now === 'menu') { next[0] = off; next[1] = buttons[0]; next[2] = either(buttons[1], buttons[2]); }
    if (now === 'movie') { next[0] = off; next[2] = either(buttons[0], buttons[2]); }
    return next;
  };

  // Android geeft onbekende controllers geen "standard"-indeling, en die negeert de speler.
  // De knoppen staan dan meestal wel op de standaardplek.
  const read = navigator.getGamepads.bind(navigator);
  navigator.getGamepads = () => Array.from(read(), pad => {
    if (!pad || pad.buttons.length < 16 || pad.axes.length < 4) return pad;
    return { id: pad.id, index: pad.index, connected: pad.connected, timestamp: pad.timestamp,
      buttons: layout(pad.buttons), axes: pad.axes, vibrationActuator: pad.vibrationActuator, mapping: 'standard' };
  });

  // Schermknoppen weg zodra je de controller gebruikt, terug zodra je het scherm aanraakt.
  const usePad = on => document.documentElement.classList.toggle('bk-pad', on);
  const style = document.createElement('style');
  style.textContent = '.bk-pad .bk-touch{display:none!important}';
  document.head.append(style);
  addEventListener('pointerdown', event => { if (event.pointerType === 'touch') usePad(false); }, true);
  // R3 toont of sluit het knoppenoverzicht. Bij de eerste rit staat dat er even bij.
  const panel = document.createElement('div');
  panel.className = 'bk-panel';
  panel.hidden = true;
  panel.append(globalThis.bkControls());
  const hint = document.createElement('div');
  hint.className = 'bk-hint';
  hint.textContent = /^nl/i.test(navigator.language) ? 'R3: knoppen bekijken' : 'R3: show controls';
  style.textContent += `.bk-panel{position:fixed;inset:0;z-index:5;overflow:auto;padding:max(1rem,env(safe-area-inset-top)) 1.5rem 1rem;background:#052d4ce8}
.bk-panel[hidden]{display:none}
.bk-hint{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:4;padding:6px 14px;border-radius:6px;background:#072d43ed;color:#fff;font:15px system-ui,sans-serif;pointer-events:none}`;
  panel.addEventListener('click', () => { panel.hidden = true; });
  let r3 = false, hinted = false;
  (function watch() {
    requestAnimationFrame(watch);
    if (!panel.isConnected && document.body) document.body.append(panel);
    const down = Array.from(read()).some(pad => pad?.connected && pad.buttons[11]?.pressed);
    if (down && !r3) { panel.hidden = !panel.hidden; hint.remove(); }
    r3 = down;
    if (!hinted && document.documentElement.classList.contains('bk-pad') && mode() === 'drive') {
      hinted = true;
      document.body.append(hint);
      setTimeout(() => hint.remove(), 6000);
    }
    for (const pad of read()) {
      if (pad?.connected && (pad.buttons.some(b => b.pressed) || pad.axes.slice(0, 4).some(a => Math.abs(a) > 0.5))) usePad(true);
    }
  })();

  // Scherm aan houden tijdens het spelen.
  let lock;
  const awake = async () => {
    if (document.hidden || (lock && !lock.released)) return;
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
  };
  document.addEventListener('visibilitychange', awake);
  awake();

  const fullscreen = async () => {
    if (document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
    } catch { /* Mag alleen na een aanraking; het spel werkt ook zonder. */ }
  };

  addEventListener('DOMContentLoaded', async () => {
    const form = document.querySelector('main form');
    form.elements.language.value = edition;
    form.elements.language.dispatchEvent(new Event('change'));
    form.addEventListener('submit', fullscreen);
    const button = form.querySelector('button');
    while (button.disabled) await new Promise(resolve => setTimeout(resolve, 50));
    // Zonder toestemming voor geluid blijft het spel op "laden" staan. Wacht dan op een tik op Play.
    const probe = new AudioContext();
    await Promise.race([probe.resume(), new Promise(resolve => setTimeout(resolve, 600))]);
    const allowed = probe.state === 'running';
    void probe.close();
    if (allowed) { if (!button.disabled) form.requestSubmit(button); }
    else document.querySelector('main output').textContent = /^nl/i.test(navigator.language) ? 'Tik op Play om te starten.' : 'Tap Play to start.';
  });
})();
