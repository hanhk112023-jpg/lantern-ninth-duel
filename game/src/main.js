// The Ninth Lantern — an original card duel against the Lantern Keeper.
// You and the Keeper each guard 30 life behind four lanes. Spend lantern-light
// (energy, growing each round) to summon creatures and cast spells, then send
// your creatures at the Keeper's line or straight at the Keeper. Bulwark
// creatures must be answered first; Swift creatures strike at once; Drain
// creatures mend their hero. First hero to fall loses the ninth lantern.
import { CARDS, SUITS, buildDeck, cardById, mulberry32 } from './cards.js';

const app = document.getElementById('app');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || Math.floor(Math.random() * 1e9));
const rng = mulberry32(seed);
const LANES = 4;
const START_HP = 30;

const DIFFS = {
  gentle: { label: 'Gentle Glow', foeHp: 26, foeBonus: 0, blurb: 'The Keeper holds back. Learn the table.' },
  keeper: { label: "Keeper's Duel", foeHp: 30, foeBonus: 0, blurb: 'A fair duel for the ninth lantern.' },
  eclipse: { label: 'Eclipse', foeHp: 34, foeBonus: 1, blurb: 'The Keeper starts with +1 light each round.' },
};

let S = null; // game state
let screen = 'title';
let difficulty = 'keeper';
let muted = false;
let audioCtx = null;

function newSide(name, avatar, hp) {
  return {
    name, avatar, hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: 0,
    deck: buildDeck(rng), hand: [], board: Array(LANES).fill(null), fatigue: 0,
  };
}

function newGame(diffKey) {
  const diff = DIFFS[diffKey];
  S = {
    diff: diffKey, round: 0, turn: 'player', over: false, winner: null,
    player: newSide('You, the Challenger', '🕯️', START_HP),
    foe: newSide('The Lantern Keeper', '🏮', diff.foeHp),
    selectedHand: -1, selectedAttacker: -1, pendingSpell: -1,
    log: [], stats: { played: 0, slain: 0, damageDealt: 0, spells: 0 },
    busy: false,
  };
  for (let i = 0; i < 4; i += 1) { draw(S.player); draw(S.foe); }
  log('Eight lanterns burn. The ninth is the prize — duel!');
  startTurn('player');
}

function log(msg) { S.log.unshift(msg); S.log = S.log.slice(0, 30); statusEl.textContent = msg; }

function draw(side) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    hurtHero(side, side.fatigue, 'the empty deck');
    log(`${side.name} reaches for a card that is not there (−${side.fatigue}).`);
    return;
  }
  if (side.hand.length < 8) side.hand.push(side.deck.pop());
}

function startTurn(who) {
  S.turn = who;
  S.selectedHand = -1; S.selectedAttacker = -1; S.pendingSpell = -1;
  const side = S[who];
  if (who === 'player') S.round += 1;
  side.maxEnergy = Math.min(10, S.round + (who === 'foe' ? DIFFS[S.diff].foeBonus : 0));
  side.energy = side.maxEnergy;
  for (const c of side.board) if (c) c.ready = true;
  draw(side);
  if (who === 'foe') {
    S.busy = true;
    render();
    setTimeout(foeTurn, 650);
  } else {
    S.busy = false;
    render();
  }
}

function hurtHero(side, amount, source) {
  let left = amount;
  if (side.shield > 0) {
    const absorbed = Math.min(side.shield, left);
    side.shield -= absorbed; left -= absorbed;
  }
  side.hp -= left;
  if (side === S.foe) S.stats.damageDealt += amount;
  floatNum(side === S.foe ? 'foe-hero' : 'player-hero', `−${amount}`, '#ff9d7a');
  if (source) log(`${side.name} takes ${amount} damage from ${source}.`);
  checkEnd();
}

function checkEnd() {
  if (S.over) return;
  if (S.foe.hp <= 0 || S.player.hp <= 0) {
    S.over = true;
    S.winner = S.foe.hp <= 0 && S.player.hp > 0 ? 'player' : 'foe';
    screen = 'end';
    tone(S.winner === 'player' ? [523, 659, 784, 1046] : [392, 330, 262, 196]);
    setTimeout(render, 700);
  }
}

function creatureFrom(card) {
  return { ...card, curHp: card.hp, ready: card.kw === 'swift', justPlayed: true };
}

function applyEffect(side, foeSide, effect, target) {
  if (!effect) return;
  if (effect.draw) for (let i = 0; i < effect.draw; i += 1) draw(side);
  if (effect.shield) side.shield += effect.shield;
  if (effect.heal) side.hp = Math.min(side.maxHp, side.hp + effect.heal);
  if (effect.damageAllFoe) {
    foeSide.board.forEach((c, lane) => { if (c) damageCreature(foeSide, lane, effect.damageAllFoe); });
  }
  if (effect.damage && target) hitTarget(side, foeSide, target, effect.damage, 'a spell');
  if (effect.damageCreature && target && target.lane !== undefined) {
    damageCreature(foeSide, target.lane, effect.damageCreature);
  }
}

function hitTarget(side, foeSide, target, amount, source) {
  if (target.hero) hurtHero(foeSide, amount, source);
  else damageCreature(foeSide, target.lane, amount);
}

function damageCreature(side, lane, amount) {
  const c = side.board[lane];
  if (!c) return;
  c.curHp -= amount;
  floatNum(`${side === S.foe ? 'foe' : 'player'}-lane-${lane}`, `−${amount}`, '#ffd27a');
  if (c.curHp <= 0) {
    log(`${c.name} is snuffed out.`);
    if (side === S.foe) S.stats.slain += 1;
    side.board[lane] = null;
    tone([220, 160]);
  }
}

function needsTarget(card) {
  return card.kind === 'spell' && card.effect && (card.effect.damage || card.effect.damageCreature);
}

function playCard(side, foeSide, handIndex, lane, target) {
  const card = cardById(side.hand[handIndex]);
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  if (side === S.player) { S.stats.played += 1; if (card.kind === 'spell') S.stats.spells += 1; }
  if (card.kind === 'creature') {
    side.board[lane] = creatureFrom(card);
    log(`${side.name} summons ${card.name} (${card.atk}/${card.hp}).`);
    tone([440, 554]);
    if (card.onPlay) applyEffect(side, foeSide, card.onPlay, null);
  } else {
    log(`${side.name} casts ${card.name}.`);
    tone([659, 880]);
    applyEffect(side, foeSide, card.effect, target);
  }
  checkEnd();
}

function bulwarkLanes(side) {
  const lanes = [];
  side.board.forEach((c, i) => { if (c && c.kw === 'bulwark') lanes.push(i); });
  return lanes;
}

function attack(side, foeSide, lane, target) {
  const c = side.board[lane];
  if (!c || !c.ready) return;
  c.ready = false;
  tone([330, 262]);
  if (target.hero) {
    log(`${c.name} strikes ${foeSide.name} for ${c.atk}.`);
    hurtHero(foeSide, c.atk, c.name);
  } else {
    const defender = foeSide.board[target.lane];
    if (!defender) return;
    log(`${c.name} attacks ${defender.name}.`);
    const back = defender.atk;
    damageCreature(foeSide, target.lane, c.atk);
    damageCreature(side, lane, back);
  }
  if (c.kw === 'drain' && side.board[lane]) {
    side.hp = Math.min(side.maxHp, side.hp + c.atk);
    log(`${c.name} drains ${c.atk} life back to ${side.name}.`);
  }
  checkEnd();
}

// ---------------- Keeper AI ----------------
// The Keeper plays one card at a time (dearest first while light lasts),
// pausing between plays so the challenger can follow, then attacks.
function foeTurn() {
  if (S.over) return;
  const me = S.foe; const you = S.player;
  const playable = me.hand
    .map((id) => cardById(id))
    .filter((card) => card.cost <= me.energy)
    .filter((card) => card.kind !== 'creature' || me.board.some((s) => !s))
    .filter((card) => !needsTarget(card) || spellTargetFor(me, you, card))
    .sort((a, b) => b.cost - a.cost);
  if (!playable.length) { foeAttacks(0); return; }
  const card = playable[0];
  const handIndex = me.hand.indexOf(card.id);
  if (card.kind === 'creature') {
    playCard(me, you, handIndex, me.board.findIndex((s) => !s), null);
  } else {
    playCard(me, you, handIndex, null, spellTargetFor(me, you, card));
  }
  render();
  if (!S.over) setTimeout(foeTurn, 560);
}

function spellTargetFor(me, you, card) {
  if (!needsTarget(card)) return null;
  const dmg = card.effect.damage || card.effect.damageCreature;
  // Kill the biggest threat we can finish; else go face with direct damage.
  let best = -1; let bestAtk = -1;
  you.board.forEach((c, lane) => {
    if (c && c.curHp <= dmg && c.atk > bestAtk) { best = lane; bestAtk = c.atk; }
  });
  if (best >= 0) return { lane: best };
  if (card.effect.damage) return { hero: true };
  const any = you.board.findIndex((c) => c);
  return any >= 0 ? { lane: any } : null;
}

function foeAttacks(lane) {
  if (S.over) { render(); return; }
  if (lane >= LANES) { log('The Keeper dims its lantern. Your move.'); startTurn('player'); return; }
  const me = S.foe; const you = S.player;
  const c = me.board[lane];
  if (c && c.ready) {
    const walls = bulwarkLanes(you);
    let target;
    if (walls.length) {
      target = { lane: walls.sort((a, b) => you.board[a].curHp - you.board[b].curHp)[0] };
    } else {
      // Trade up when a kill is free or favourable; otherwise go face.
      let best = -1;
      you.board.forEach((d, l) => {
        if (d && d.curHp <= c.atk && d.atk >= 3 && (best < 0 || d.atk > you.board[best].atk)) best = l;
      });
      target = best >= 0 && you.hp > c.atk ? { lane: best } : { hero: true };
    }
    attack(me, you, lane, target);
    render();
    setTimeout(() => foeAttacks(lane + 1), 520);
  } else {
    foeAttacks(lane + 1);
  }
}

// ---------------- sound ----------------
function tone(freqs) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, audioCtx.currentTime + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.09 + 0.22);
      o.connect(g).connect(audioCtx.destination);
      o.start(audioCtx.currentTime + i * 0.09); o.stop(audioCtx.currentTime + i * 0.09 + 0.25);
    });
  } catch { /* sound is decoration */ }
}

function floatNum(anchorId, text, color) {
  const el = document.getElementById(anchorId);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float-num'; d.textContent = text; d.style.color = color;
  d.style.left = `${r.left + r.width / 2 - 16}px`; d.style.top = `${r.top + 6}px`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1150);
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}

// ---------------- rendering ----------------
function esc(s) { return s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

function cardHtml(card, opts = {}) {
  const kw = card.kw ? `<span class="kw">${card.kw}</span>` : '';
  const stats = card.kind === 'creature'
    ? `<div class="stats"><span class="atk">⚔ ${card.atk}</span><span class="hp ${opts.hurt ? 'hurt' : ''}">♥ ${opts.curHp ?? card.hp}</span></div>` : '';
  return `<div class="cost">${card.cost}</div>${kw}
    <div class="art">${card.art}</div>
    <div class="name">${esc(card.name)}</div>
    <div class="kind">${SUITS[card.suit].glyph} ${SUITS[card.suit].label} ${card.kind}</div>
    <div class="text">${esc(card.text)}</div>${stats}`;
}

function heroHtml(side, id) {
  const pct = Math.max(0, (side.hp / side.maxHp) * 100);
  const shield = side.shield > 0 ? ` <span class="shield-badge">🛡 ${side.shield}</span>` : '';
  return `<div class="hero-row" id="${id}">
    <div class="avatar ${side === S.foe ? 'foe' : ''}">${side.avatar}</div>
    <div><div class="hero-name">${esc(side.name)}${shield}</div>
    <div class="hero-sub">${side === S.foe ? 'Guardian of the ninth lantern' : 'Challenger of the eight lit lanterns'}</div></div>
    <div class="hp-wrap"><div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
    <div class="hp-text">♥ ${Math.max(0, side.hp)} / ${side.maxHp} life</div></div>
    <div class="stat"><div class="v">${side.energy}/${side.maxEnergy}</div><div class="k">Light</div></div>
    <div class="stat"><div class="v">${side.deck.length}</div><div class="k">Deck</div></div>
    <div class="stat"><div class="v">${side.hand.length}</div><div class="k">Hand</div></div>
  </div>`;
}

function boardHtml(side, who) {
  const walls = who === 'foe' ? bulwarkLanes(side) : [];
  return `<div class="board">${side.board.map((c, lane) => {
    if (!c) {
      const canPlace = who === 'player' && S.selectedHand >= 0
        && cardById(S.player.hand[S.selectedHand]).kind === 'creature' && !S.busy;
      return `<div class="slot ${canPlace ? 'targetable' : ''}" data-action="place" data-lane="${lane}">${canPlace ? 'Summon here' : 'empty lane'}</div>`;
    }
    const classes = ['card', c.suit];
    if (who === 'player' && c.ready && !S.busy && S.turn === 'player') classes.push('ready');
    if (who === 'player' && !c.ready) classes.push('spent');
    if (who === 'player' && S.selectedAttacker === lane) classes.push('attacker');
    const targetable = who === 'foe' && !S.busy && (
      (S.selectedAttacker >= 0 && (walls.length === 0 || walls.includes(lane)))
      || S.pendingSpell >= 0);
    if (targetable) classes.push('targetable');
    return `<div class="slot" style="border:none;background:none;padding:0">
      <div class="${classes.join(' ')}" id="${who}-lane-${lane}" data-action="board-card" data-who="${who}" data-lane="${lane}">
      ${cardHtml(c, { curHp: c.curHp, hurt: c.curHp < c.hp })}</div></div>`;
  }).join('')}</div>`;
}

function hintText() {
  if (S.busy) return 'The Keeper is thinking…';
  if (S.pendingSpell >= 0) return 'Choose a target for your spell (Esc to cancel).';
  if (S.selectedAttacker >= 0) {
    return bulwarkLanes(S.foe).length
      ? 'A Bulwark blocks the way — attack it first (Esc to cancel).'
      : 'Click an enemy creature, or the Keeper, to attack (Esc to cancel).';
  }
  if (S.selectedHand >= 0) {
    const card = cardById(S.player.hand[S.selectedHand]);
    return card.kind === 'creature' ? `Choose an empty lane for ${card.name}.` : `Click again to cast ${card.name}.`;
  }
  return 'Click a card to play it. Click a glowing creature to attack. Keys 1–8 select, Enter ends turn.';
}

function render() {
  if (screen === 'title') return renderTitle();
  if (screen === 'end') return renderEnd();
  const foeHand = S.foe.hand.map(() => '<div class="card back">🏮</div>').join('');
  const hand = S.player.hand.map((id, i) => {
    const card = cardById(id);
    const cls = ['card', card.suit];
    if (i === S.selectedHand || i === S.pendingSpell) cls.push('sel');
    if (card.cost > S.player.energy) cls.push('unaffordable');
    return `<div class="${cls.join(' ')}" data-action="hand" data-index="${i}" title="${esc(card.name)}">
      ${cardHtml(card)}<span class="key">${i + 1}</span></div>`;
  }).join('');
  app.innerHTML = `
    <div class="topbar"><div class="brand">🏮 THE NINTH LANTERN</div>
      <div class="turn-banner">Round <b>${S.round}</b> · ${S.turn === 'player' ? 'Your turn' : "Keeper's turn"} · ${DIFFS[S.diff].label}</div>
      <div><button class="btn ghost small" data-action="mute">${muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <button class="btn ghost small" data-action="restart">↺ New duel</button></div></div>
    ${heroHtml(S.foe, 'foe-hero')}
    <div class="foe-hand">${foeHand}</div>
    ${boardHtml(S.foe, 'foe')}
    <div class="midline">✦ the lantern line ✦</div>
    ${boardHtml(S.player, 'player')}
    ${heroHtml(S.player, 'player-hero')}
    <div class="hint">${hintText()}</div>
    <div class="hand">${hand || '<p class="hint">Your hand is empty.</p>'}</div>
    <div class="controls">
      <button class="btn" data-action="end-turn" ${S.busy || S.over ? 'disabled' : ''}>End turn ⏎</button>
      <button class="btn ghost" data-action="face" ${S.selectedAttacker >= 0 && bulwarkLanes(S.foe).length === 0 ? '' : 'disabled'}>⚔ Attack the Keeper</button>
    </div>
    <div class="log">${S.log.slice(0, 6).map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
}

function renderTitle() {
  const diffs = Object.entries(DIFFS).map(([key, d]) => `
    <button class="diff ${difficulty === key ? 'sel' : ''}" data-action="diff" data-diff="${key}">
      ${d.label}<small>${d.blurb}</small></button>`).join('');
  app.innerHTML = `<div class="title-wrap">
    <div class="lanterns">🏮🏮🏮🏮🏮🏮🏮🏮</div>
    <h1 class="game-title">The Ninth Lantern</h1>
    <p class="tagline">Eight lanterns burn over the harbour. The ninth belongs to whoever wins the duel.</p>
    <div class="diff-row">${diffs}</div>
    <button class="btn" data-action="start" style="font-size:21px;padding:14px 42px">⚔ Begin the duel</button>
    <div class="rules"><b>How to play</b>
      <ul>
        <li>You and the Lantern Keeper each guard <b>30 life</b> behind <b>four lanes</b>.</li>
        <li>Each round your <b>lantern-light</b> grows by one (up to 10). Spend it on cards: the gold coin is the cost.</li>
        <li><b>Creatures</b> (⚔ attack / ♥ health) fight the turn after they arrive — unless they are <b>Swift</b>.</li>
        <li><b>Bulwark</b> creatures must be attacked before anything behind them. <b>Drain</b> creatures heal their hero.</li>
        <li>Click a card, then a lane or a target. Click a glowing creature, then what it should attack.</li>
        <li>Four suits: 🔥 Ember aggression · 🌊 Tide draw &amp; shield · 🌿 Thorn sturdy guards · ✦ Star swift spirits.</li>
        <li>Keys <b>1–8</b> select a card, <b>Enter</b> ends your turn, <b>Esc</b> cancels. Add <b>?seed=N</b> to replay a duel.</li>
      </ul></div>
    <p class="tagline" style="font-size:14px">An original card game · no downloads · plays offline</p>
  </div>`;
}

function renderEnd() {
  const won = S.winner === 'player';
  const score = Math.max(0, S.stats.damageDealt * 10 + S.stats.slain * 25
    + (won ? 300 + Math.max(0, S.player.hp) * 10 : 0) - S.round * 5);
  app.innerHTML = `<div class="end-wrap">
    <div class="lanterns">${won ? '🏮🏮🏮🏮🏮🏮🏮🏮🏮' : '🏮🏮🏮🏮🏮🏮🏮🏮'}</div>
    <h1 class="end-title ${won ? 'win' : 'lose'}">${won ? 'The Ninth Lantern Is Yours' : 'The Keeper Keeps the Light'}</h1>
    <p class="tagline">${won
      ? 'Nine lanterns burn over the harbour tonight, and the ninth answers to you.'
      : 'The ninth lantern dims, but the harbour remembers a brave challenger.'}</p>
    <div class="score-grid">
      <div class="score-box"><div class="v">${score}</div><div class="k">Score</div></div>
      <div class="score-box"><div class="v">${S.round}</div><div class="k">Rounds</div></div>
      <div class="score-box"><div class="v">${S.stats.damageDealt}</div><div class="k">Damage dealt</div></div>
      <div class="score-box"><div class="v">${S.stats.slain}</div><div class="k">Creatures snuffed</div></div>
      <div class="score-box"><div class="v">${Math.max(0, S.player.hp)} ♥</div><div class="k">Your life left</div></div>
    </div>
    <button class="btn" data-action="start" style="font-size:20px;padding:13px 38px">↺ Duel again</button>
    <button class="btn ghost" data-action="title">Title screen</button>
  </div>`;
}

// ---------------- input ----------------
function selectHand(i) {
  if (S.busy || S.over || S.turn !== 'player') return;
  const card = cardById(S.player.hand[i]);
  if (!card) return;
  if (card.cost > S.player.energy) { log(`Not enough light for ${card.name} (needs ${card.cost}).`); render(); return; }
  S.selectedAttacker = -1;
  if (card.kind === 'spell' && !needsTarget(card)) {
    playCard(S.player, S.foe, i, null, null);
    S.selectedHand = -1; S.pendingSpell = -1;
  } else if (card.kind === 'spell') {
    S.pendingSpell = S.pendingSpell === i ? -1 : i;
    S.selectedHand = -1;
  } else {
    S.selectedHand = S.selectedHand === i ? -1 : i;
    S.pendingSpell = -1;
  }
  render();
}

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'diff') { difficulty = el.dataset.diff; render(); return; }
  if (action === 'start') { screen = 'game'; newGame(difficulty); return; }
  if (action === 'title') { screen = 'title'; render(); return; }
  if (action === 'mute') { muted = !muted; render(); return; }
  if (action === 'restart') { screen = 'title'; render(); return; }
  if (!S || S.busy || S.over) return;
  if (action === 'end-turn' && S.turn === 'player') { log('You bank your light. The Keeper stirs…'); startTurn('foe'); return; }
  if (action === 'hand') { selectHand(Number(el.dataset.index)); return; }
  if (action === 'place' && S.selectedHand >= 0) {
    const lane = Number(el.dataset.lane);
    if (!S.player.board[lane]) {
      playCard(S.player, S.foe, S.selectedHand, lane, null);
      S.selectedHand = -1; render();
    }
    return;
  }
  if (action === 'face' && S.selectedAttacker >= 0) {
    attack(S.player, S.foe, S.selectedAttacker, { hero: true });
    S.selectedAttacker = -1; render(); return;
  }
  if (action === 'board-card') {
    const who = el.dataset.who; const lane = Number(el.dataset.lane);
    if (who === 'player') {
      const c = S.player.board[lane];
      if (c && c.ready && S.turn === 'player') {
        S.selectedAttacker = S.selectedAttacker === lane ? -1 : lane;
        S.selectedHand = -1; S.pendingSpell = -1;
      }
    } else if (S.pendingSpell >= 0) {
      playCard(S.player, S.foe, S.pendingSpell, null, { lane });
      S.pendingSpell = -1;
    } else if (S.selectedAttacker >= 0) {
      const walls = bulwarkLanes(S.foe);
      if (walls.length && !walls.includes(lane)) { log('A Bulwark blocks the way — attack it first.'); }
      else { attack(S.player, S.foe, S.selectedAttacker, { lane }); S.selectedAttacker = -1; }
    }
    render();
  }
});

// Clicking the Keeper's hero portrait attacks / targets it.
document.addEventListener('click', (ev) => {
  if (!S || S.busy || S.over || screen !== 'game') return;
  if (!ev.target.closest('#foe-hero')) return;
  if (S.pendingSpell >= 0) {
    const card = cardById(S.player.hand[S.pendingSpell]);
    if (card.effect.damage) { playCard(S.player, S.foe, S.pendingSpell, null, { hero: true }); S.pendingSpell = -1; render(); }
  } else if (S.selectedAttacker >= 0 && bulwarkLanes(S.foe).length === 0) {
    attack(S.player, S.foe, S.selectedAttacker, { hero: true });
    S.selectedAttacker = -1; render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { screen = 'game'; newGame(difficulty); return; }
  if (screen !== 'game' || !S || S.busy) return;
  if (ev.key === 'Escape') { S.selectedHand = -1; S.selectedAttacker = -1; S.pendingSpell = -1; render(); }
  else if (ev.key === 'Enter' && S.turn === 'player' && !S.over) { startTurn('foe'); }
  else if (/^[1-8]$/.test(ev.key)) selectHand(Number(ev.key) - 1);
});

// ---------------- screenshot scenes (?shot=…) ----------------
// Each scene stages a real game state through the same rules, so the frame is
// exactly what a player would see.
function stage(shot) {
  screen = 'game';
  newGame('keeper');
  const put = (side, lane, id, curHp, ready) => {
    const c = creatureFrom(cardById(id));
    if (curHp) c.curHp = curHp;
    c.ready = ready;
    side.board[lane] = c;
  };
  if (shot === 'play') {
    S.round = 5; S.player.maxEnergy = 5; S.player.energy = 3;
    S.foe.maxEnergy = 5; S.foe.energy = 0;
    S.player.hp = 24; S.foe.hp = 19; S.foe.shield = 3;
    put(S.foe, 0, 'reef-guardian', 4, false);
    put(S.foe, 2, 'pyre-dancer', 3, false);
    put(S.foe, 3, 'void-acolyte', 2, false);
    put(S.player, 0, 'briar-knight', 4, true);
    put(S.player, 1, 'comet-fox', 2, true);
    put(S.player, 3, 'pearl-adept', 3, false);
    S.player.hand = ['spark-volley', 'forge-brute', 'renewal', 'tidal-insight', 'cinder-imp'];
    S.foe.hand = ['ash-hound', 'aegis-wave', 'thorn-lash'];
    S.selectedAttacker = 1;
    S.log = ['Comet Fox is ready to strike — a Bulwark blocks the way.',
      'The Keeper summons Void Acolyte (2/4).', 'You summon Briar Knight (3/4).'];
  } else if (shot === 'win' || shot === 'loss') {
    S.round = shot === 'win' ? 9 : 11;
    S.stats = { played: 14, slain: shot === 'win' ? 7 : 4, damageDealt: shot === 'win' ? 34 : 21, spells: 5 };
    S.player.hp = shot === 'win' ? 13 : 0;
    S.foe.hp = shot === 'win' ? 0 : 8;
    S.over = true; S.winner = shot === 'win' ? 'player' : 'foe';
    screen = 'end';
  }
  render();
}

const shot = params.get('shot');
if (shot === 'start') { screen = 'title'; render(); }
else if (shot) stage(shot);
else render();

export { CARDS };
