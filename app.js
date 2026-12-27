import { language, t } from './i18n.js';
import { readEntries, extract } from './zip.js';

const $ = id => document.getElementById(id);
const EDITION = 'bk-edition';
const REQUIRED = ['index.html', 'program.wasm', 'link.json', 'media/catalog.json', 'recompiled/player.mjs'];
const say = text => { $('status').textContent = text; };
const mb = n => Math.round(n / 1e6) + ' MB';
let busy = false;

if (language === 'nl') {
  document.documentElement.lang = 'nl';
  for (const node of document.querySelectorAll('[data-nl]')) node.textContent = node.dataset.nl;
}

const root = () => navigator.storage.getDirectory();
async function installed() {
  // De marker wordt pas na het laatste bestand geschreven.
  try { await (await root()).getFileHandle('installed.json'); return true; } catch { return false; }
}
async function clearGame() {
  const dir = await root();
  for (const name of ['installed.json', 'game']) await dir.removeEntry(name, { recursive: true }).catch(error => {
    if (error.name !== 'NotFoundError') throw error;
  });
}
async function show() {
  const has = await installed();
  $('setup').hidden = has;
  $('ready').hidden = !has;
  $('more').hidden = false;
  $('remove').hidden = !has;
  const { usage = 0 } = await navigator.storage.estimate();
  const kept = await navigator.storage.persisted();
  $('storage').textContent = t(`In use: ${mb(usage)}. `, `In gebruik: ${mb(usage)}. `) + (kept
    ? t('This storage is protected from automatic cleanup.', 'Deze opslag wordt niet automatisch opgeruimd.')
    : t('Android may clear this storage when the device is full.', 'Android mag deze opslag wissen als het geheugen vol is.'));
}

async function importZip(file) {
  busy = true;
  $('pick').disabled = true;
  $('bar').hidden = false;
  $('bar').value = 0;
  let lock;
  try {
    say(t('Checking the zip…', 'Zip controleren…'));
    const all = await readEntries(file);
    const program = all.find(entry => /(^|\/)game\/program\.wasm$/.test(entry.name));
    if (!program) throw new Error(t('The game is not in this file. Choose the Beach King 1.0.4 zip.', 'Hier zit het spel niet in. Kies de zip van Beach King 1.0.4.'));
    const prefix = program.name.slice(0, -'program.wasm'.length);
    const files = all.filter(entry => entry.name.startsWith(prefix) && !entry.name.endsWith('/'))
      .map(entry => ({ ...entry, path: entry.name.slice(prefix.length) }));
    for (const name of REQUIRED) if (!files.some(entry => entry.path === name)) throw new Error(t('A file is missing from the zip: ', 'Er ontbreekt een bestand in de zip: ') + name);
    const total = files.reduce((sum, entry) => sum + entry.size, 0);
    await clearGame();
    await navigator.storage.persist();
    const { quota = Infinity, usage = 0 } = await navigator.storage.estimate();
    if (quota - usage < total * 1.05) throw new Error(t(`Not enough space: ${mb(total)} needed, ${mb(quota - usage)} available.`, `Te weinig ruimte: er is ${mb(total)} nodig en ${mb(quota - usage)} beschikbaar.`));
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
    const game = await (await root()).getDirectoryHandle('game', { create: true });
    let done = 0, shown = 0;
    for (const entry of files) {
      const parts = entry.path.split('/');
      let dir = game;
      for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
      const handle = await dir.getFileHandle(parts.at(-1), { create: true });
      await extract(file, entry, await handle.createWritable(), n => {
        done += n;
        if (performance.now() - shown < 150) return;
        shown = performance.now();
        $('bar').value = done / total;
        say(t(`Unpacking: ${Math.floor(100 * done / total)}%. Keep this screen open.`, `Uitpakken: ${Math.floor(100 * done / total)}%. Laat dit scherm open.`));
      });
    }
    const marker = await (await (await root()).getFileHandle('installed.json', { create: true })).createWritable();
    await marker.write(JSON.stringify({ source: file.name, bytes: total }));
    await marker.close();
    say(t('Done. You can now delete the downloaded zip.', 'Klaar. De gedownloade zip mag je nu weggooien.'));
  } catch (error) {
    console.error(error);
    await clearGame().catch(() => {});
    say(error.name === 'QuotaExceededError' ? t('Storage is full. Free up some space and try again.', 'De opslag is vol. Maak ruimte vrij en probeer het opnieuw.')
      : error instanceof TypeError ? t('The zip file is damaged. Download it again.', 'De zip is beschadigd. Download hem opnieuw.') : error.message);
  } finally {
    await lock?.release().catch(() => {});
    busy = false;
    $('pick').disabled = false;
    $('bar').hidden = true;
    await show();
    if (!$('ready').hidden) $('play').focus();
  }
}

// Zelfde database als de speler zelf gebruikt (recompiled/profile.mjs).
function saves(mode, work) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('beach-king-a2-profile', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('files', mode), out = work(tx.objectStore('files'));
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
async function exportSaves() {
  const found = await saves('readonly', store => {
    const list = {};
    store.openCursor().onsuccess = ({ target: { result: cursor } }) => {
      if (!cursor) return;
      list[cursor.key] = btoa(Array.from(cursor.value, c => String.fromCharCode(c)).join(''));
      cursor.continue();
    };
    return list;
  });
  const count = Object.keys(found).length;
  if (!count) return say(t('There are no saves yet.', 'Er zijn nog geen saves.'));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ beachKingSaves: 1, saves: found })], { type: 'application/json' }));
  link.download = `beach-king-saves-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  say(t(`Exported ${count} save(s).`, `${count} save(s) geëxporteerd.`));
}
async function importSaves(file) {
  let list;
  try {
    if (file.size > 10e6) throw 0;
    const data = JSON.parse(await file.text());
    if (data.beachKingSaves !== 1) throw 0;
    list = Object.entries(data.saves).map(([key, value]) => {
      const save = Uint8Array.from(atob(value), c => c.charCodeAt(0));
      if (!/^(davilex-(en|nl|de|fr)|cosmi-en)$/.test(key) || save.length > 1048576) throw 0;
      return [key, save];
    });
  } catch { return say(t('This is not a save file from this app.', 'Dit is geen savebestand van deze app.')); }
  if (!confirm(t(`Restore ${list.length} save(s)? Existing saves for the same edition will be replaced.`, `${list.length} save(s) terugzetten? Bestaande saves van dezelfde versie worden vervangen.`))) return;
  await saves('readwrite', store => { for (const [key, save] of list) store.put(save, key); });
  say(t(`Restored ${list.length} save(s).`, `${list.length} save(s) teruggezet.`));
}

function play() {
  if (busy || $('ready').hidden) return;
  sessionStorage.setItem('bk-launch', $('edition').value);
  location.href = 'game/';
}

$('keys').append(globalThis.bkControls());

const guard = work => async (...args) => { try { await work(...args); } catch (error) { console.error(error); say(t('Something went wrong: ', 'Dat ging mis: ') + error.message); } };
const chosen = work => guard(async event => { const [file] = event.target.files; event.target.value = ''; if (file) await work(file); });
$('pick').onclick = () => $('zip').click();
$('zip').onchange = chosen(importZip);
$('play').onclick = play;
$('edition').value = localStorage.getItem(EDITION) ?? language;
$('edition').onchange = () => localStorage.setItem(EDITION, $('edition').value);
$('export').onclick = guard(exportSaves);
$('import').onclick = () => $('savefile').click();
$('savefile').onchange = chosen(importSaves);
$('remove').onclick = guard(async () => {
  if (!confirm(t('Delete the game files from this device? Your saves are kept.', 'De spelbestanden van dit apparaat verwijderen? Je saves blijven staan.'))) return;
  await clearGame();
  await show();
  say(t('Game files deleted.', 'Spelbestanden verwijderd.'));
});

let prompt;
addEventListener('beforeinstallprompt', event => { event.preventDefault(); prompt = event; $('install').hidden = false; });
$('install').onclick = async () => { await prompt?.prompt(); prompt = null; $('install').hidden = true; };

// Controller: A of B start, links/rechts wisselt van versie. Elke knop moet eerst los zijn geweest.
let before = null;
(function poll() {
  requestAnimationFrame(poll);
  const pad = [...navigator.getGamepads()].find(p => p?.connected);
  if (!pad) return;
  const down = pad.buttons.map(b => b.pressed);
  const hit = i => before && down[i] && !before[i];
  const step = hit(15) ? 1 : hit(14) ? -1 : 0;
  if (step && !$('ready').hidden) {
    const list = $('edition');
    list.selectedIndex = (list.selectedIndex + step + list.length) % list.length;
    list.onchange();
  }
  const start = hit(0) || hit(1);
  before = down;
  if ($('more').open) {
    const pressed = down.flatMap((on, i) => on ? [i] : []).join(', ') || t('none', 'geen');
    $('pad').textContent = `${pad.id} (${pad.mapping || t('no standard layout', 'geen standaardindeling')}). ${t('Buttons', 'Knoppen')}: ${pressed}. Sticks: ${pad.axes.map(a => a.toFixed(1)).join(' ')}`;
  } else if (start && document.hasFocus()) play();
})();

if (!('serviceWorker' in navigator) || !navigator.storage?.getDirectory || !globalThis.DecompressionStream) {
  say(t('This browser cannot run the app. Use a recent version of Chrome over https.', 'Deze browser kan de app niet draaien. Gebruik een recente Chrome via https.'));
} else {
  try {
    const registration = await navigator.serviceWorker.register('sw.js');
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
    }
    // Neem een nieuwe versie van de app meteen over, maar nooit tijdens het uitpakken.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!busy) location.reload(); });
    const update = () => { if (!document.hidden) registration.update().catch(() => {}); }; // Offline is prima.
    document.addEventListener('visibilitychange', update);
    update();
    await show();
    if (!$('ready').hidden) $('play').focus();
  } catch (error) { console.error(error); say(t('The app could not start: ', 'De app kon niet starten: ') + error.message); }
}
