'use strict';
/* Emberbound Deck — an original roguelike deckbuilder.
   Climb the Ashen Stair: pick a path on the room map, fight with a hand of
   cards and 3 energy a turn, draft one of three rewards, rest, shop, brave
   events, and face the Cinder Warden at the top. Fully offline, no assets:
   art is CSS/SVG, sound is WebAudio. */
const $ = (s, r) => (r || document).querySelector(s);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

/* ---------------- cards ----------------
   kind: atk needs a target, skl/pow play on click. fx keys drive the engine. */
const CARDS = {
  strike:   { name:'Ember Strike', type:'atk', cost:1, art:'⚔', text:'Deal 6 damage.', dmg:6 },
  heavy:    { name:'Cinder Slam', type:'atk', cost:2, art:'☄', text:'Deal 14 damage.', dmg:14 },
  twin:     { name:'Twin Sparks', type:'atk', cost:1, art:'✦', text:'Deal 4 damage twice.', dmg:4, hits:2 },
  pierce:   { name:'Ash Piercer', type:'atk', cost:1, art:'➶', text:'Deal 5 damage. Apply 2 Burn.', dmg:5, burn:2 },
  guard:    { name:'Stone Guard', type:'skl', cost:1, art:'⛨', text:'Gain 7 Block.', block:7 },
  bulwark:  { name:'Bulwark', type:'skl', cost:2, art:'♜', text:'Gain 14 Block.', block:14 },
  fan:      { name:'Fan the Flames', type:'skl', cost:1, art:'♨', text:'Apply 4 Burn to ALL foes.', burnAll:4 },
  kindle:   { name:'Kindle', type:'skl', cost:0, art:'♧', text:'Gain 1 Energy. Draw 1 card.', energy:1, draw:1 },
  insight:  { name:'Ember Insight', type:'skl', cost:1, art:'◉', text:'Draw 3 cards.', draw:3 },
  mend:     { name:'Warmth', type:'skl', cost:1, art:'♥', text:'Heal 6 HP. Gain 4 Block.', heal:6, block:4 },
  weaken:   { name:'Smother', type:'atk', cost:1, art:'☁', text:'Deal 3 damage. Foe deals 25% less for 2 turns.', dmg:3, weak:2 },
  rage:     { name:'Inner Forge', type:'pow', cost:1, art:'♞', text:'Power: gain 2 Strength.', str:2 },
  aegis:    { name:'Aegis of Ash', type:'pow', cost:1, art:'✚', text:'Power: gain 4 Block each turn.', aegis:4 },
  whirl:    { name:'Whirlwind', type:'atk', cost:2, art:'༄', text:'Deal 8 damage to ALL foes.', dmgAll:8 },
  execute:  { name:'Final Coal', type:'atk', cost:2, art:'♠', text:'Deal 10 damage. +10 if foe is Burning.', dmg:10, burnBonus:10 },
  stoke:    { name:'Stoke', type:'pow', cost:0, art:'♜', text:'Power: draw 1 extra card each turn.', drawPow:1 },
};
const REWARD_POOL = ['heavy','twin','pierce','bulwark','fan','kindle','insight','mend','weaken','rage','aegis','whirl','execute','stoke'];
const RELICS = {
  heart:  { icon:'♥', name:'Ember Heart', text:'Heal 6 HP after each battle.' },
  bell:   { icon:'♩', name:'Cinder Bell', text:'Start each battle with 8 Block.' },
  coin:   { icon:'●', name:'Gilded Coal', text:'Gain 25% more gold.' },
  quill:  { icon:'✎', name:'Ash Quill', text:'Draw 1 extra card on turn 1.' },
  fang:   { icon:'♠', name:'Warden Fang', text:'Your first attack each battle deals +6.' },
};

/* ---------------- foes ---------------- */
const FOES = {
  imp:    { name:'Cinder Imp', hp:[26,32], hue:'#e0653a', shape:'imp', moves:[['atk',6],['atk',8],['buff',2]] },
  husk:   { name:'Ash Husk', hp:[38,46], hue:'#9a8f7a', shape:'husk', moves:[['atk',9],['def',8],['atk',11]] },
  cultist:{ name:'Ember Cultist', hp:[30,36], hue:'#b03a5b', shape:'cultist', moves:[['buff',3],['atk',7],['atk',10]] },
  brute:  { name:'Slag Brute', hp:[56,66], hue:'#7a5a3a', shape:'brute', moves:[['atk',13],['def',10],['atk',16]] },
  wraith: { name:'Smoke Wraith', hp:[34,40], hue:'#5b7a9a', shape:'wraith', moves:[['atk',8],['atk',8],['buff',2]] },
  elite:  { name:'Pyre Knight', hp:[82,92], hue:'#c2410c', shape:'knight', moves:[['atk',14],['def',14],['atk',18],['buff',2]] },
  boss:   { name:'The Cinder Warden', hp:[148,148], hue:'#dc2626', shape:'warden', moves:[['atk',16],['buff',3],['atk',20],['def',16],['atk',24]] },
};
function foeArt(shape, hue, big) {
  const s = big ? 230 : 168;
  const eye = '<circle cx="42" cy="46" r="5" fill="#ffe9b0"/><circle cx="58" cy="46" r="5" fill="#ffe9b0"/>';
  const bodies = {
    imp: '<path d="M50 8 L66 34 L84 22 L76 52 Q88 78 68 92 L58 78 L50 94 L42 78 L32 92 Q12 78 24 52 L16 22 L34 34 Z" fill="' + hue + '"/>' + eye + '<path d="M40 64 Q50 72 60 64" stroke="#2a1404" stroke-width="4" fill="none"/>',
    husk: '<ellipse cx="50" cy="52" rx="34" ry="44" fill="' + hue + '"/><path d="M24 30 Q50 14 76 30 L72 52 Q50 40 28 52Z" fill="#5c5344"/>' + eye + '<rect x="40" y="66" width="20" height="5" rx="2" fill="#3a3428"/>',
    cultist: '<path d="M50 6 Q82 30 78 96 L22 96 Q18 30 50 6Z" fill="' + hue + '"/><ellipse cx="50" cy="44" rx="20" ry="24" fill="#1f1220"/>' + eye + '<circle cx="50" cy="78" r="7" fill="#ffc46b"/>',
    brute: '<rect x="18" y="26" width="64" height="62" rx="16" fill="' + hue + '"/><rect x="8" y="38" width="16" height="44" rx="8" fill="' + hue + '"/><rect x="76" y="38" width="16" height="44" rx="8" fill="' + hue + '"/>' + eye + '<path d="M36 70 L46 62 L54 70 L64 62" stroke="#ffe9b0" stroke-width="4" fill="none"/>',
    wraith: '<path d="M50 8 Q84 26 80 62 L70 92 L58 72 L48 94 L38 72 L28 92 L20 62 Q16 26 50 8Z" fill="' + hue + '" opacity=".92"/>' + eye + '<ellipse cx="50" cy="64" rx="7" ry="11" fill="#101c28"/>',
    knight: '<path d="M50 4 L78 18 L74 60 L86 96 L14 96 L26 60 L22 18Z" fill="' + hue + '"/><rect x="34" y="30" width="32" height="10" rx="5" fill="#1c0f08"/><circle cx="43" cy="35" r="3.5" fill="#ffd166"/><circle cx="57" cy="35" r="3.5" fill="#ffd166"/><path d="M50 52 L62 78 L50 88 L38 78Z" fill="#ffc46b"/>',
    warden: '<path d="M50 2 L70 22 L92 10 L84 44 Q96 74 74 96 L26 96 Q4 74 16 44 L8 10 L30 22Z" fill="' + hue + '"/><path d="M28 34 Q50 22 72 34 L68 58 Q50 48 32 58Z" fill="#2a0d0d"/><circle cx="41" cy="44" r="4.5" fill="#ffb020"/><circle cx="59" cy="44" r="4.5" fill="#ffb020"/><path d="M38 74 L46 64 L52 74 L60 64 L66 74" stroke="#ffe9b0" stroke-width="4" fill="none"/><circle cx="50" cy="86" r="6" fill="#ffc46b"/>',
  };
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 100 100" aria-hidden="true">' + (bodies[shape] || bodies.imp) + '</svg>';
}

/* ---------------- run state ---------------- */
const NODE_ICON = { battle:'⚔', elite:'♞', rest:'☾', shop:'●', event:'?', boss:'♛', start:'◆' };
const NODE_LABEL = { battle:'Battle', elite:'Elite', rest:'Rest', shop:'Shop', event:'Event', boss:'BOSS', start:'Start' };
let G = null;
function newRun() {
  seed = SHOT ? seed : (Date.now() % 100000);
  const rows = [
    ['start'],
    ['battle','battle','event'],
    ['battle','shop','battle'],
    ['elite','battle','rest'],
    ['battle','event','battle'],
    ['rest','elite','shop'],
    ['battle','battle'],
    ['boss'],
  ];
  const nodes = [], edges = [];
  rows.forEach((row, r) => row.forEach((type, i) => {
    nodes.push({ id: nodes.length, row: r, type, x: (i + 1) / (row.length + 1) * 100, y: 92 - r * (84 / (rows.length - 1)), next: [] });
  }));
  const byRow = (r) => nodes.filter(n => n.row === r);
  for (let r = 0; r < rows.length - 1; r++) {
    for (const n of byRow(r)) {
      const targets = byRow(r + 1).slice().sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
      const link = targets.slice(0, r === 0 || r === rows.length - 2 ? targets.length : (rng() < 0.55 ? 2 : 1));
      for (const t of link) { n.next.push(t.id); edges.push([n.id, t.id]); }
    }
    for (const t of byRow(r + 1)) if (!edges.some(e => e[1] === t.id)) {
      const from = byRow(r).slice().sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
      from.next.push(t.id); edges.push([from.id, t.id]);
    }
  }
  G = {
    hp: 72, maxHp: 72, gold: 99, deck: ['strike','strike','strike','strike','strike','guard','guard','guard','guard','twin','pierce','kindle'],
    relics: ['heart'], nodes, edges, at: 0, done: new Set([0]), floor: 1, kills: 0, battles: 0,
    battle: null, sound: true, over: false,
  };
  return G;
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; setTimeout(() => t.hidden = true, 2400); }
let audio = null;
function beep(freq, dur, type) {
  if (!G || !G.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (dur || 0.15));
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + (dur || 0.15));
  } catch (e) { /* sound is optional */ }
}
function renderHud() {
  $('#hud-hp').textContent = '♥ ' + Math.max(0, G.hp) + '/' + G.maxHp;
  $('#hud-gold').textContent = '● ' + G.gold;
  $('#hud-deck').textContent = G.deck.length;
  const here = G.nodes[G.at];
  $('#hud-floor').textContent = 'Floor ' + (here.row + 1) + ' · ' + (here.type === 'boss' ? 'The Cinder Warden' : 'Ashen Stair');
  $('#hud-relics').innerHTML = G.relics.map(r => '<span class="relic" title="' + RELICS[r].name + ' — ' + RELICS[r].text + '">' + RELICS[r].icon + '</span>').join('');
}
function cardHtml(id, opts) {
  opts = opts || {};
  const c = CARDS[id];
  return '<div class="card ' + c.type + (opts.cls ? ' ' + opts.cls : '') + '"' +
    (opts.attrs || '') + '><div class="cost">' + c.cost + '</div>' +
    '<div class="cname">' + c.name + '</div><div class="ctype">' +
    (c.type === 'atk' ? 'Attack' : c.type === 'pow' ? 'Power' : 'Skill') + '</div>' +
    '<div class="art">' + c.art + '</div><div class="ctext">' + c.text + '</div>' +
    (opts.key ? '<span class="key">' + opts.key + '</span>' : '') + '</div>';
}

/* ---------------- map ---------------- */
function showMap() {
  G.battle = null; renderHud();
  const open = new Set(G.nodes[G.at].next);
  const lines = G.edges.map(([a, b]) => {
    const A = G.nodes[a], B = G.nodes[b];
    const lit = G.done.has(a) && (G.done.has(b) || open.has(b));
    return '<line x1="' + A.x + '" y1="' + A.y + '" x2="' + B.x + '" y2="' + B.y +
      '" stroke="' + (lit ? '#ffc46b' : 'rgba(201,180,140,.35)') + '" stroke-width="' + (lit ? 0.55 : 0.35) + '" stroke-dasharray="1.6 1.2"/>';
  }).join('');
  const nodes = G.nodes.map(n => {
    const cls = ['node', n.type === 'boss' ? 'boss' : '', G.done.has(n.id) ? 'done' : '', n.id === G.at ? 'here' : '', open.has(n.id) ? 'open' : ''].join(' ');
    return '<div class="' + cls + '" data-node="' + n.id + '" style="left:' + n.x + '%;top:' + n.y + '%" title="' + NODE_LABEL[n.type] + '">' +
      NODE_ICON[n.type] + '<small>' + NODE_LABEL[n.type] + '</small></div>';
  }).join('');
  $('#stage').innerHTML =
    '<div class="map-wrap"><div class="map-head"><div><h1 class="title">The Ashen Stair</h1>' +
    '<div class="subtitle">Choose your path upward — every room is a gamble, the Warden waits at the top.</div></div>' +
    '<div class="legend"><b>⚔</b> Battle &nbsp;<b>♞</b> Elite &nbsp;<b>☾</b> Rest &nbsp;<b>●</b> Shop &nbsp;<b>?</b> Event &nbsp;<b>♛</b> Boss</div></div>' +
    '<div class="map-board"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' + lines + '</svg>' + nodes + '</div></div>';
  document.querySelectorAll('.node.open').forEach(el => el.addEventListener('click', () => enterNode(+el.dataset.node)));
}
function enterNode(id) {
  const n = G.nodes[id];
  G.at = id; G.done.add(id); beep(520, 0.12, 'triangle');
  if (n.type === 'battle') startBattle(pick([['imp','imp'],['husk'],['cultist','imp'],['wraith','imp'],['brute'],['husk','cultist']]), false);
  else if (n.type === 'elite') startBattle(['elite'], true);
  else if (n.type === 'boss') startBattle(['boss'], true);
  else if (n.type === 'rest') showRest();
  else if (n.type === 'shop') showShop();
  else showEvent();
}

/* ---------------- battle ---------------- */
function makeFoe(key) {
  const f = FOES[key], hp = ri(f.hp[0], f.hp[1]);
  return { key, name: f.name, hp, maxHp: hp, block: 0, burn: 0, weak: 0, str: 0, moveIdx: ri(0, f.moves.length - 1), dead: false };
}
function foeIntent(foe) {
  const [kind, val] = FOES[foe.key].moves[foe.moveIdx % FOES[foe.key].moves.length];
  let v = val + (kind === 'atk' ? foe.str : 0);
  if (kind === 'atk' && foe.weak > 0) v = Math.floor(v * 0.75);
  return { kind, val: v };
}
function startBattle(keys, elite) {
  G.battles++;
  const B = G.battle = {
    foes: keys.map(makeFoe), elite, turn: 0, energy: 3, block: G.relics.includes('bell') ? 8 : 0,
    draw: shuffle(G.deck.slice()), hand: [], discard: [], selected: -1, str: 0, aegis: 0, drawPow: 0,
    firstAtk: G.relics.includes('fang'), log: elite ? 'A mighty foe blocks the stair!' : 'Foes stir in the ash…', busy: false,
  };
  startTurn(true);
}
function drawCards(n) {
  const B = G.battle;
  for (let i = 0; i < n; i++) {
    if (!B.draw.length) { if (!B.discard.length) break; B.draw = shuffle(B.discard); B.discard = []; }
    if (B.hand.length < 10) B.hand.push(B.draw.pop());
  }
}
function startTurn(first) {
  const B = G.battle;
  B.turn++; B.energy = 3; B.selected = -1;
  if (!first) B.block = 0;
  if (B.aegis) B.block += B.aegis;
  drawCards(5 + B.drawPow + (first && G.relics.includes('quill') ? 1 : 0));
  renderBattle();
}
function damageFoe(foe, amount, el) {
  const absorbed = Math.min(foe.block, amount);
  foe.block -= absorbed; foe.hp -= (amount - absorbed);
  if (el) floatNum(el, '-' + amount);
  if (foe.hp <= 0 && !foe.dead) { foe.dead = true; foe.hp = 0; G.kills++; beep(160, 0.3, 'sawtooth'); }
}
function floatNum(el, text) {
  const s = document.createElement('span');
  s.className = 'float-num'; s.textContent = text;
  s.style.left = '45%'; s.style.top = '30%';
  el.appendChild(s); setTimeout(() => s.remove(), 1050);
}
function playCard(handIdx, targetIdx) {
  const B = G.battle; if (!B || B.busy) return;
  const id = B.hand[handIdx], c = CARDS[id];
  if (!c || c.cost > B.energy) { toast('Not enough energy'); return; }
  if (c.type === 'atk' && !c.dmgAll && (targetIdx == null || B.foes[targetIdx].dead)) {
    B.selected = handIdx; B.log = 'Choose a target for ' + c.name + '.'; renderBattle(); return;
  }
  B.energy -= c.cost; B.hand.splice(handIdx, 1); B.discard.push(id); B.selected = -1;
  const foeEls = document.querySelectorAll('.foe');
  const hit = (foe, el, base) => {
    let dmg = base + B.str;
    if (B.firstAtk) { dmg += 6; B.firstAtk = false; }
    if (c.burnBonus && foe.burn > 0) dmg += c.burnBonus;
    damageFoe(foe, dmg, el);
  };
  if (c.dmgAll) B.foes.forEach((f, i) => { if (!f.dead) hit(f, foeEls[i], c.dmgAll); });
  else if (c.dmg) { const f = B.foes[targetIdx]; for (let h = 0; h < (c.hits || 1); h++) if (!f.dead) hit(f, foeEls[targetIdx], c.dmg); if (c.burn) f.burn += c.burn; if (c.weak) f.weak += c.weak; }
  if (c.burnAll) B.foes.forEach(f => { if (!f.dead) f.burn += c.burnAll; });
  if (c.block) B.block += c.block;
  if (c.heal) G.hp = Math.min(G.maxHp, G.hp + c.heal);
  if (c.energy) B.energy += c.energy;
  if (c.str) B.str += c.str;
  if (c.aegis) B.aegis += c.aegis;
  if (c.drawPow) B.drawPow += c.drawPow;
  if (c.draw) drawCards(c.draw);
  B.log = 'You play ' + c.name + '.';
  beep(c.type === 'atk' ? 300 : 640, 0.14, c.type === 'atk' ? 'square' : 'triangle');
  renderHud(); renderBattle();
  if (B.foes.every(f => f.dead)) setTimeout(winBattle, 650);
}
function endTurn() {
  const B = G.battle; if (!B || B.busy) return;
  B.busy = true; B.discard.push(...B.hand); B.hand = []; B.selected = -1;
  renderBattle();
  let delay = 350;
  for (const foe of B.foes) {
    if (foe.dead) continue;
    setTimeout(() => {
      if (foe.burn > 0) { damageFoe(foe, foe.burn, null); foe.burn--; B.log = foe.name + ' smoulders from Burn.'; }
      if (!foe.dead) {
        const it = foeIntent(foe);
        if (it.kind === 'atk') {
          const absorbed = Math.min(B.block, it.val);
          B.block -= absorbed; G.hp -= (it.val - absorbed);
          B.log = foe.name + ' hits you for ' + it.val + (absorbed ? ' (' + absorbed + ' blocked)' : '') + '.';
          document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 380);
          beep(120, 0.25, 'sawtooth');
        } else if (it.kind === 'def') { foe.block += it.val; B.log = foe.name + ' braces behind ash.'; }
        else { foe.str += it.val; B.log = foe.name + ' grows stronger (+' + it.val + ' Strength).'; }
        if (foe.weak > 0) foe.weak--;
        foe.moveIdx++;
      }
      renderHud(); renderBattle();
    }, delay);
    delay += 650;
  }
  setTimeout(() => {
    if (G.hp <= 0) { G.hp = 0; return showEnd(false); }
    if (B.foes.every(f => f.dead)) return winBattle();
    B.busy = false; startTurn(false);
  }, delay + 250);
}
function winBattle() {
  const B = G.battle; if (!B) return;
  const isBoss = B.foes.some(f => f.key === 'boss');
  let gold = B.elite ? ri(38, 55) : ri(16, 30);
  if (G.relics.includes('coin')) gold = Math.round(gold * 1.25);
  G.gold += gold;
  if (G.relics.includes('heart')) G.hp = Math.min(G.maxHp, G.hp + 6);
  beep(880, 0.35, 'triangle');
  if (isBoss) return showEnd(true);
  showReward(gold, B.elite);
}
function renderBattle() {
  const B = G.battle; if (!B) return;
  const isBoss = B.foes.some(f => f.key === 'boss');
  const foes = B.foes.map((f, i) => {
    const it = foeIntent(f), fdef = FOES[f.key];
    const intent = f.dead ? '☠ Fallen' : it.kind === 'atk' ? '⚔ Attack ' + it.val : it.kind === 'def' ? '⛨ Defend ' + it.val : '↑ Strength +' + it.val;
    const badges = [
      f.block ? '<span class="badge block">⛨ ' + f.block + '</span>' : '',
      f.burn ? '<span class="badge burn">♨ Burn ' + f.burn + '</span>' : '',
      f.weak ? '<span class="badge weak">☁ Weak ' + f.weak + '</span>' : '',
      f.str ? '<span class="badge str">↑ Str ' + f.str + '</span>' : '',
    ].join('');
    return '<div class="foe' + (f.key === 'boss' ? ' bossfoe' : '') + (f.dead ? ' dead' : '') + (B.selected >= 0 && !f.dead ? ' targetable' : '') +
      '" data-foe="' + i + '"><span class="intent ' + it.kind + '">' + intent + '</span>' +
      '<div class="body">' + foeArt(fdef.shape, fdef.hue, f.key === 'boss') + '</div>' +
      '<div class="name">' + f.name + '</div>' +
      '<div class="hpbar"><i style="width:' + (f.hp / f.maxHp * 100) + '%"></i><span>' + f.hp + ' / ' + f.maxHp + '</span></div>' +
      '<div class="badges">' + badges + '</div></div>';
  }).join('');
  const hand = B.hand.map((id, i) => cardHtml(id, {
    key: i + 1, attrs: ' data-hand="' + i + '"',
    cls: (B.selected === i ? 'selected' : '') + (CARDS[id].cost > B.energy ? ' unplayable' : ''),
  })).join('');
  $('#stage').innerHTML =
    '<div class="battle"><div class="battle-top"><div class="subtitle">' +
    (isBoss ? '♛ Final battle — end the Warden, end the climb' : B.elite ? '♞ Elite battle — richer rewards' : '⚔ Battle') +
    ' · Turn ' + B.turn + '</div><div class="subtitle">Deck ' + G.deck.length + ' cards</div></div>' +
    '<div class="foes">' + foes + '</div>' +
    '<div class="battle-mid"><div class="player-panel"><div class="pname">◆ The Emberbound</div>' +
    '<div class="hpbar"><i style="width:' + (G.hp / G.maxHp * 100) + '%"></i><span>' + Math.max(0, G.hp) + ' / ' + G.maxHp + '</span></div>' +
    '<div class="badges" style="justify-content:flex-start">' +
    (B.block ? '<span class="badge block">⛨ Block ' + B.block + '</span>' : '') +
    (B.str ? '<span class="badge str">↑ Str ' + B.str + '</span>' : '') +
    (B.aegis ? '<span class="badge block">✚ Aegis ' + B.aegis + '</span>' : '') + '</div></div>' +
    '<div class="log">' + B.log + '</div>' +
    '<div class="energy"><div><b>' + B.energy + '/3</b><br><small>ENERGY</small></div></div>' +
    '<button class="btn" id="btn-end">End Turn ⏎</button></div>' +
    '<div class="hand"><div class="pile"><div class="stack">▦</div>Draw<br><b>' + B.draw.length + '</b></div>' +
    hand +
    '<div class="pile"><div class="stack">♨</div>Discard<br><b>' + B.discard.length + '</b></div></div></div>';
  document.querySelectorAll('[data-hand]').forEach(el => el.addEventListener('click', () => {
    const i = +el.dataset.hand, c = CARDS[B.hand[i]];
    if (c.type === 'atk' && !c.dmgAll) {
      const alive = B.foes.map((f, j) => f.dead ? -1 : j).filter(j => j >= 0);
      if (alive.length === 1) playCard(i, alive[0]); else playCard(i, null);
    } else playCard(i, null);
  }));
  document.querySelectorAll('[data-foe]').forEach(el => el.addEventListener('click', () => {
    if (B.selected >= 0) playCard(B.selected, +el.dataset.foe);
  }));
  $('#btn-end').addEventListener('click', endTurn);
}

/* ---------------- reward / rest / shop / event ---------------- */
function showReward(gold, elite) {
  G.battle = null; renderHud();
  const choices = shuffle(REWARD_POOL.slice()).slice(0, 3);
  const relicPool = Object.keys(RELICS).filter(r => !G.relics.includes(r));
  const relic = elite && relicPool.length ? pick(relicPool) : null;
  if (relic) G.relics.push(relic);
  renderHud();
  $('#stage').innerHTML =
    '<div class="center-col"><h1 class="title">Victory!</h1>' +
    '<div class="reward-note">Spoils: <b style="color:var(--ember2)">● ' + gold + ' gold</b>' +
    (relic ? ' &nbsp;·&nbsp; Relic claimed: <b style="color:var(--ember2)">' + RELICS[relic].icon + ' ' + RELICS[relic].name + '</b> — ' + RELICS[relic].text : '') +
    '<br>Choose <b>one</b> card to add to your deck (' + G.deck.length + ' cards), or skip.</div>' +
    '<div class="reward-row">' + choices.map(id => cardHtml(id, { cls: 'big', attrs: ' data-reward="' + id + '"' })).join('') + '</div>' +
    '<button class="btn ghost" id="btn-skip">Skip — keep the deck lean</button></div>';
  document.querySelectorAll('[data-reward]').forEach(el => el.addEventListener('click', () => {
    G.deck.push(el.dataset.reward); toast('Added ' + CARDS[el.dataset.reward].name + ' to your deck'); beep(740, 0.2, 'triangle'); showMap();
  }));
  $('#btn-skip').addEventListener('click', showMap);
}
function showRest() {
  renderHud();
  const heal = Math.round(G.maxHp * 0.3);
  $('#stage').innerHTML =
    '<div class="center-col"><h1 class="title">☾ A Quiet Landing</h1>' +
    '<div class="panel"><p>Embers bank low. For once, nothing is trying to kill you. ' +
    'Rest and mend, or spend the calm sharpening your deck?</p></div>' +
    '<div class="choice-row">' +
    '<div class="choice" id="rest-heal"><h3>♥ Rest</h3><p>Heal ' + heal + ' HP (30% of max).</p></div>' +
    '<div class="choice" id="rest-forge"><h3>♞ Forge</h3><p>Gain +4 max HP and heal 4. The climb makes you harder.</p></div>' +
    '<div class="choice" id="rest-purge"><h3>♨ Purge</h3><p>Remove a random basic card from your deck. Lean decks win runs.</p></div>' +
    '</div></div>';
  $('#rest-heal').addEventListener('click', () => { G.hp = Math.min(G.maxHp, G.hp + heal); toast('Healed ' + heal + ' HP'); showMap(); });
  $('#rest-forge').addEventListener('click', () => { G.maxHp += 4; G.hp = Math.min(G.maxHp, G.hp + 4); toast('Max HP +4'); showMap(); });
  $('#rest-purge').addEventListener('click', () => {
    const basics = G.deck.map((c, i) => (c === 'strike' || c === 'guard') ? i : -1).filter(i => i >= 0);
    if (basics.length) { const gone = G.deck.splice(pick(basics), 1)[0]; toast('Purged ' + CARDS[gone].name); }
    else toast('No basic cards left to purge');
    showMap();
  });
}
function showShop() {
  renderHud();
  const stock = shuffle(REWARD_POOL.slice()).slice(0, 3).map(id => ({ id, price: ri(45, 85), sold: false }));
  const relicPool = Object.keys(RELICS).filter(r => !G.relics.includes(r));
  const relic = relicPool.length ? { id: pick(relicPool), price: 150, sold: false } : null;
  function draw() {
    renderHud();
    $('#stage').innerHTML =
      '<div class="center-col"><h1 class="title">● The Coal Merchant</h1>' +
      '<div class="reward-note">“Warm cards, fair prices. You have <b style="color:var(--ember2)">● ' + G.gold + ' gold</b>.”</div>' +
      '<div class="shop-grid">' + stock.map((s, i) =>
        '<div>' + cardHtml(s.id, { cls: 'big' + (s.sold ? ' unplayable' : ''), attrs: ' data-shop="' + i + '"' }) +
        '<div class="price">' + (s.sold ? 'SOLD' : '● ' + s.price + ' gold') + '</div></div>').join('') +
      (relic ? '<div class="choice" data-relic="1" style="align-self:center"><h3>' + RELICS[relic.id].icon + ' ' + RELICS[relic.id].name +
        '</h3><p>' + RELICS[relic.id].text + '</p><div class="price">' + (relic.sold ? 'SOLD' : '● ' + relic.price + ' gold') + '</div></div>' : '') +
      '</div><button class="btn" id="btn-leave">Leave the shop →</button></div>';
    document.querySelectorAll('[data-shop]').forEach(el => el.addEventListener('click', () => {
      const s = stock[+el.dataset.shop];
      if (s.sold) return;
      if (G.gold < s.price) return toast('Not enough gold');
      G.gold -= s.price; s.sold = true; G.deck.push(s.id); beep(990, 0.18, 'triangle'); draw();
    }));
    const rEl = $('[data-relic]');
    if (rEl) rEl.addEventListener('click', () => {
      if (relic.sold) return;
      if (G.gold < relic.price) return toast('Not enough gold');
      G.gold -= relic.price; relic.sold = true; G.relics.push(relic.id); beep(990, 0.25, 'triangle'); draw();
    });
    $('#btn-leave').addEventListener('click', showMap);
  }
  draw();
}
function showEvent() {
  renderHud();
  const events = [
    { title: '? The Drowned Shrine', body: 'A shrine sunk in black water. Coins glint below — and something glints back.',
      a: ['Dive for the coins', 'Gain 60 gold, lose 8 HP.', () => { G.gold += 60; G.hp -= 8; return '+60 gold, -8 HP'; }],
      b: ['Leave an offering', 'Pay 30 gold. Gain a random relic if one remains.', () => {
        if (G.gold < 30) return 'You cannot afford the offering.';
        G.gold -= 30;
        const pool = Object.keys(RELICS).filter(r => !G.relics.includes(r));
        if (pool.length) { const r = pick(pool); G.relics.push(r); return 'Relic gained: ' + RELICS[r].name; }
        return 'The shrine is silent.';
      }] },
    { title: '? A Wandering Smith', body: '“Your deck smells of potential,” she says, hammer already raised.',
      a: ['Let her work', 'Add a random rare card to your deck.', () => { const c = pick(REWARD_POOL); G.deck.push(c); return 'Added ' + CARDS[c].name; }],
      b: ['Ask for a blessing', 'Heal 14 HP.', () => { G.hp = Math.min(G.maxHp, G.hp + 14); return 'Healed 14 HP'; }] },
    { title: '? The Ember Lottery', body: 'A grinning imp shakes a cup of hot coals. “One pull, friend. Feeling lucky?”',
      a: ['Pull a coal (25 gold)', '50%: win 90 gold. 50%: lose 10 HP.', () => {
        if (G.gold < 25) return 'Not enough gold to play.';
        G.gold -= 25;
        if (rng() < 0.5) { G.gold += 90; return 'Jackpot! +90 gold'; }
        G.hp -= 10; return 'Burned! -10 HP';
      }],
      b: ['Walk away', 'Nothing happens. Probably wise.', () => 'You climb on.'] },
  ];
  const ev = pick(events);
  $('#stage').innerHTML =
    '<div class="center-col"><h1 class="title">' + ev.title + '</h1>' +
    '<div class="panel"><p>' + ev.body + '</p></div><div class="choice-row">' +
    '<div class="choice" id="ev-a"><h3>' + ev.a[0] + '</h3><p>' + ev.a[1] + '</p></div>' +
    '<div class="choice" id="ev-b"><h3>' + ev.b[0] + '</h3><p>' + ev.b[1] + '</p></div>' +
    '</div></div>';
  const choose = (fn) => () => {
    const msg = fn(); toast(msg); beep(660, 0.2, 'triangle');
    if (G.hp <= 0) { G.hp = 0; return showEnd(false); }
    showMap();
  };
  $('#ev-a').addEventListener('click', choose(ev.a[2]));
  $('#ev-b').addEventListener('click', choose(ev.b[2]));
}
function showEnd(won) {
  G.battle = null; G.over = true; renderHud();
  $('#stage').innerHTML =
    '<div class="center-col"><h1 class="title">' + (won ? '♛ The Stair Is Yours' : '☠ The Embers Fade') + '</h1>' +
    '<div class="panel"><p>' + (won
      ? 'The Cinder Warden crumbles into warm ash. Above the smoke, the sky is the colour of a struck match — and for the first time in the climb, it is yours.'
      : 'Your deck scatters across the steps. Somewhere below, another climber picks up a still-warm card and begins.') + '</p></div>' +
    '<div class="end-stats"><div><b>' + G.battles + '</b>battles</div><div><b>' + G.kills + '</b>foes felled</div>' +
    '<div><b>' + G.deck.length + '</b>cards in deck</div><div><b>● ' + G.gold + '</b>gold</div><div><b>' + Math.max(0, G.hp) + '</b>HP left</div></div>' +
    '<button class="btn" id="btn-again">↻ New run</button></div>';
  $('#btn-again').addEventListener('click', () => { newRun(); showMap(); });
}

/* ---------------- overlay / keys ---------------- */
function showOverlay(html) { const o = $('#overlay'); o.innerHTML = '<div class="sheet">' + html + '</div>'; o.hidden = false; }
function hideOverlay() { $('#overlay').hidden = true; }
function showDeck() {
  const counts = {};
  G.deck.forEach(c => counts[c] = (counts[c] || 0) + 1);
  showOverlay('<h2>▦ Your Deck (' + G.deck.length + ' cards)</h2><div class="deck-grid">' +
    Object.keys(counts).map(id => '<div>' + cardHtml(id, { cls: 'mini' }) +
      '<div class="price">× ' + counts[id] + '</div></div>').join('') +
    '</div><p style="text-align:center;margin-top:14px"><button class="btn" onclick="document.querySelector(\'#overlay\').hidden=true">Close (Esc)</button></p>');
}
function showHelp() {
  showOverlay('<h2>? How to play Emberbound Deck</h2>' +
    '<p>Climb the Ashen Stair room by room. Click a <b>glowing room</b> on the map to travel: battles, elites, rests, a shop and strange events — the <b>Cinder Warden</b> waits at the top, and beating him ends the run.</p>' +
    '<ul style="margin:12px 0 12px 20px">' +
    '<li>Each turn you draw <b>5 cards</b> and have <b>3 Energy</b> (the orange orb). Card costs sit in the blue circle.</li>' +
    '<li>Click a card to play it. Attacks ask for a target — click a foe. Keys <b>1–5</b> play cards, <b>Space</b> ends the turn.</li>' +
    '<li>Enemy <b>intents</b> show above them: ⚔ attack, ⛨ defend, ↑ strengthen. Block absorbs damage and fades each turn.</li>' +
    '<li><b>Burn</b> damages foes at the start of their turn. <b>Weak</b> cuts their attacks by 25%.</li>' +
    '<li>Win a battle, draft <b>1 of 3</b> cards. Elites drop relics. A lean deck beats a fat one.</li>' +
    '<li><b>D</b> views your deck · <b>H</b> help · <b>M</b> sound · <b>Esc</b> closes panels.</li></ul>' +
    '<p style="text-align:center"><button class="btn" onclick="document.querySelector(\'#overlay\').hidden=true">Back to the climb</button></p>');
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return hideOverlay();
  if (!$('#overlay').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'd') return showDeck();
  if (k === 'h') return showHelp();
  if (k === 'm') { G.sound = !G.sound; toast('Sound ' + (G.sound ? 'on' : 'off')); return; }
  const B = G.battle; if (!B) return;
  if (e.key === ' ') { e.preventDefault(); endTurn(); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= B.hand.length) {
    const c = CARDS[B.hand[n - 1]];
    if (c.type === 'atk' && !c.dmgAll) {
      const alive = B.foes.map((f, j) => f.dead ? -1 : j).filter(j => j >= 0);
      playCard(n - 1, alive.length === 1 ? alive[0] : null);
    } else playCard(n - 1, null);
  }
});
$('#btn-deck').addEventListener('click', showDeck);
$('#btn-help').addEventListener('click', showHelp);
$('#btn-sound').addEventListener('click', () => { G.sound = !G.sound; toast('Sound ' + (G.sound ? 'on' : 'off')); });
$('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') hideOverlay(); });

/* ---------------- deterministic screenshot states ---------------- */
function shotState() {
  newRun();
  if (SHOT === 'map') {
    G.at = 2; G.done = new Set([0, 2]); G.gold = 137; G.hp = 61; G.relics = ['heart', 'bell'];
    G.deck.push('heavy', 'fan'); showMap();
  } else if (SHOT === 'battle') {
    G.at = 5; G.done = new Set([0, 2, 5]); G.gold = 84; G.hp = 58; G.relics = ['heart', 'bell'];
    G.deck = ['strike','guard','twin','pierce','kindle','heavy','fan','guard','strike','insight','guard','strike'];
    startBattle(['cultist', 'imp'], false);
    const B = G.battle;
    B.hand = ['strike', 'guard', 'pierce', 'kindle', 'heavy']; B.energy = 3; B.block = 8; B.turn = 2;
    B.draw = G.deck.slice(0, 6); B.discard = ['strike', 'guard'];
    B.foes[0].hp = 24; B.foes[0].burn = 3; B.foes[0].moveIdx = 1;
    B.foes[1].hp = 19; B.foes[1].block = 5; B.foes[1].moveIdx = 0;
    B.log = 'Both foes mean to strike — block, burn, or finish the Imp first?';
    renderHud(); renderBattle();
  } else if (SHOT === 'reward') {
    G.at = 5; G.done = new Set([0, 2, 5]); G.gold = 112; G.hp = 54; G.relics = ['heart', 'bell', 'fang'];
    G.deck.push('heavy', 'fan');
    seed = 42; showReward(46, true);
  } else if (SHOT === 'boss') {
    G.at = G.nodes.length - 1; G.done = new Set(G.nodes.map(n => n.id)); G.gold = 63; G.hp = 47;
    G.relics = ['heart', 'bell', 'fang', 'quill'];
    G.deck = ['strike','guard','twin','pierce','kindle','heavy','fan','rage','execute','whirl','insight','mend','guard','strike'];
    startBattle(['boss'], true);
    const B = G.battle;
    B.hand = ['execute', 'guard', 'fan', 'kindle', 'twin']; B.energy = 3; B.block = 7; B.turn = 4; B.str = 2;
    B.draw = G.deck.slice(0, 5); B.discard = ['strike', 'guard', 'rage'];
    B.foes[0].hp = 96; B.foes[0].burn = 5; B.foes[0].str = 3;
    B.log = 'The Warden raises its ember maul — 19 damage incoming. Block, burn, or burst?';
    renderHud(); renderBattle();
  } else { showMap(); }
}
shotState();
