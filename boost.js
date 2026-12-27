// Draait in de pagina van het spel, vóór de speler zelf.
(() => {
  const edition = sessionStorage.getItem('bk-launch');
  sessionStorage.removeItem('bk-launch');
  // Na "afsluiten" herlaadt het spel zijn pagina. Ga dan terug naar het startscherm.
  if (!edition) { location.replace('../'); return; }

  // Android geeft onbekende controllers geen "standard"-indeling, en die negeert de speler.
  // De knoppen staan dan meestal wel op de standaardplek.
  const read = navigator.getGamepads.bind(navigator);
  navigator.getGamepads = () => Array.from(read(), pad => {
    if (!pad || pad.mapping === 'standard' || pad.buttons.length < 16 || pad.axes.length < 4) return pad;
    return { id: pad.id, index: pad.index, connected: pad.connected, timestamp: pad.timestamp,
      buttons: pad.buttons, axes: pad.axes, vibrationActuator: pad.vibrationActuator, mapping: 'standard' };
  });

  // Schermknoppen weg zodra je de controller gebruikt, terug zodra je het scherm aanraakt.
  const usePad = on => document.documentElement.classList.toggle('bk-pad', on);
  const style = document.createElement('style');
  style.textContent = '.bk-pad .bk-touch{display:none!important}';
  document.head.append(style);
  addEventListener('pointerdown', event => { if (event.pointerType === 'touch') usePad(false); }, true);
  (function watch() {
    requestAnimationFrame(watch);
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
