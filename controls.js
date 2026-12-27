// Knoppenoverzicht, gedeeld door het startscherm en het spel. Namen volgens de Retroid-indeling (A rechts, B onder).
globalThis.bkControls = () => {
  const nl = /^nl/i.test(navigator.language);
  const groups = [
    [['Driving', 'Rijden'], [
      ['R2', 'Accelerate', 'Gas geven'],
      ['L2', 'Brake, reverse', 'Remmen, achteruit'],
      [['Left stick', 'Linkerstick'], 'Steer, spin in the air', 'Sturen, draaien in de lucht'],
      ['B', 'Hold, then release to jump', 'Vasthouden en loslaten om te springen'],
      [['Right stick', 'Rechterstick'], 'Flip or roll in the air', 'Salto of rol in de lucht'],
      [['R1 + right stick', 'R1 + rechterstick'], 'Super stunt', 'Superstunt'],
      ['L1', 'Handbrake', 'Handrem'],
      ['A', 'Reset the buggy', 'Buggy terugzetten'],
      ['X', 'Map', 'Kaart'],
      ['Y / Start', 'Pause', 'Pauze'],
      ['L3', 'Leave a quarter pipe', 'Quarterpipe verlaten'],
    ]],
    [['Menus', "Menu's"], [
      [['D-pad / left stick', 'D-pad / linkerstick'], 'Move', 'Bewegen'],
      ['B', 'Select, skip a movie', 'Kiezen, filmpje overslaan'],
      ['A / Y', 'Back', 'Terug'],
    ]],
    [['Always', 'Altijd'], [
      ['R3', 'Show or hide this list', 'Deze lijst tonen of sluiten'],
      ['Select', 'Graphics and vibration', 'Beeld en trillen'],
    ]],
  ];
  const pick = value => Array.isArray(value) ? value[nl ? 1 : 0] : value;
  const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const box = document.createElement('div');
  box.className = 'bk-controls';
  for (const [title, rows] of groups) {
    const section = document.createElement('div');
    const list = document.createElement('dl');
    for (const [key, en, dutch] of rows) list.append(make('dt', pick(key)), make('dd', nl ? dutch : en));
    section.append(make('strong', pick(title)), list);
    box.append(section);
  }
  box.append(make('p', nl ? 'Op een Xbox-controller zijn A en B omgewisseld, en X en Y ook.' : 'On an Xbox controller, A and B are swapped, and so are X and Y.'));
  const style = make('style', `.bk-controls{columns:17rem 2;column-gap:2rem;font:15px/1.35 system-ui,sans-serif;color:#fff}
.bk-controls>div{break-inside:avoid;margin-bottom:.8rem}
.bk-controls strong{color:#ffdb58}
.bk-controls dl{display:grid;grid-template-columns:8.5rem 1fr;gap:.2rem .6rem;margin:.2rem 0 0}
.bk-controls dt{font-weight:700}.bk-controls dd{margin:0}.bk-controls p{margin:0}`);
  box.append(style);
  return box;
};
