'use strict';
// Flödet – the stations. core.js (stations, stars, sound, result) stays as it is; content.js holds the data and models.

const LGR = [
  ['SH.7-9.5.1', 'Hur media produceras, distribueras och konsumeras samt vilka möjligheter och svårigheter det kan innebära för mediernas roll i ett demokratiskt samhälle.'],
  ['SH.7-9.5.2', 'Nyhetsvärdering och hur den kan påverka människors bilder av omvärlden. Hur individer och grupper framställs i media, till exempel utifrån kön och etnicitet, och hur detta kan påverka normbildning och värderingar.'],
  ['TK.7-9.1.1', 'Internet och några andra globala tekniska system samt deras fördelar, risker och begränsningar.'],
  ['TK.7-9.1.2', 'Möjligheter, risker och säkerhet vid teknikanvändning i samhället, däribland vid lagring av data.'],
];

const G = game({ id: 'flodet', stations: [
  { id: 'feed', max: 5, start: startFeed },
  { id: 'rank', max: 6, start: startRank },
  { id: 'bubble', max: 5, start: startBubble },
  { id: 'free', max: 6, start: startFree },
  { id: 'control', max: 5, start: startControl },
  { id: 'quiz', max: 8, start: startQuiz },
] });
const { feedback, finish, store } = G;
const rnd = Math.random;
const pct = (x) => `${fmt(Math.round(x * 100))} %`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (text, cls, onClick, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls || ''; b.innerHTML = text; if (label) b.setAttribute('aria-label', label); b.onclick = onClick; return b; };

// Progress inside a round: ✓ right, ✗ wrong (never colour alone), and the streak
function progress(sid, res, max) {
  let streak = 0; for (let i = res.length - 1; i >= 0 && res[i]; i--) streak++;
  const dots = Array.from({ length: max }, (_, i) => i < res.length ? `<span class="dot ${res[i] ? 'ok' : 'no'}" aria-label="${res[i] ? 'rätt' : 'fel'}">${res[i] ? '✓' : '✗'}</span>`
    : `<span class="dot${i === res.length ? ' now' : ''}" aria-label="${i === res.length ? 'nu' : 'kvar'}">${i + 1}</span>`).join('');
  $(sid + '-prog').innerHTML = `${dots}${streak >= 2 ? `<span class="streak">${streak} i rad</span>` : ''}`;
  $(sid + '-count').textContent = res.length < max ? `${res.length + 1}/${max}` : '';
}
// One try: answers[0] is right. Marks the choice and the right answer, then calls back.
function pick(box, answers, onDone, shown) {
  box.innerHTML = ''; let done = false;
  for (const a of shown || shuffle(answers)) {
    const b = btn(a, '', () => {
      if (done) return; done = true; const ok = a === answers[0];
      [...box.children].forEach((x) => { x.disabled = true; if (x.dataset.r) { x.classList.add('right'); x.innerHTML = '✓ ' + x.innerHTML; } });
      if (!ok) { b.classList.add('wrong'); b.innerHTML = '✗ ' + b.innerHTML; }
      onDone(ok, a);
    });
    if (a === answers[0]) b.dataset.r = '1';
    box.append(b);
  }
}
function nextBtn(ctl, last, onNext) { ctl.innerHTML = ''; const b = btn(last ? 'Se resultatet' : 'Nästa →', 'primary', onNext); ctl.append(b); b.focus({ preventScroll: true }); }
const okText = (html) => `<b>✓ Rätt.</b> ${html}`;
const noText = (html) => `<b>✗ Inte riktigt.</b> ${html}`;
function endRound(sid, got, max, el, can) { finish(sid, got, max, el, `rätt.<span class="cannow"><b>Det här kan du nu:</b> ${can}</span>`); }

// ---------- Drawing the Svepa phone, the profile and the queue ----------
function drawClip(el, t, title, who, extra = '') {
  el.innerHTML = `<div class="clipart" aria-hidden="true">${TOP[t].e}</div><div class="cliptext"><span class="tag">#${TOP[t].n}</span><b>${esc(title)}</b><small>${esc(who)}</small>${extra}</div>`;
}
function drawBars(el, w) {
  const p = shares(w);
  el.innerHTML = [...TIDS].sort((a, b) => p[b] - p[a]).map((t) => `<div class="barrow"><span class="bl">${TOP[t].e} ${TOP[t].n}</span><span class="bt"><span style="width:${Math.max(1, p[t] * 100)}%"></span></span><span class="bv">${pct(p[t])}</span></div>`).join('');
}
function drawQueue(el, q, mark) {
  el.innerHTML = q.map((t, i) => `<span class="qc${i === 4 ? ' explore' : ''}${mark && t === mark ? ' mark' : ''}" role="img" aria-label="${i + 1}: ${TOP[t].n}${i === 4 ? ', test av något nytt' : ''}">${TOP[t].e}${i === 4 ? '<small>nytt?</small>' : ''}</span>`).join('');
}
const clipFor = (t) => { const [title, who] = CLIPS[t][Math.floor(rnd() * CLIPS[t].length)]; return { t, title, who }; };

// ---------- Station 1: train the feed ----------
function startFeed() {
  const S = { w: flat(), order: shuffle(TIDS), step: 0, clip: null, liked: false, mode: 'guess', clips: 0, half: 0, guess: null, likes: 0, watched: 0 };
  const res = []; let k = 0; let got = 0; let tasks = []; let g = null; let pred = null;
  const q = () => buildQueue(S.w, S.order, S.step);
  const show = () => {
    const qq = q(); drawBars($('feed-bars'), S.w); drawQueue($('feed-queue'), qq, g?.a || pred?.t);
    if (!S.clip) S.clip = clipFor(qq[S.step % 2]);
    drawClip($('feed-clip'), S.clip.t, S.clip.title, S.clip.who, S.liked ? '<em class="liked">❤ gillad</em>' : '');
    $('feed-like').setAttribute('aria-pressed', String(S.liked)); $('feed-like').classList.toggle('on', S.liked);
    const top = [...TIDS].sort((a, b) => countIn(qq, b) - countIn(qq, a))[0];
    $('feed-meta').innerHTML = S.mode === 'steer' ? `Drag kvar: <b>${g.limit - S.clips}</b> · ${tag(g.a)}: <b>${countIn(qq, g.a)} av 10</b>`
      : `Ämnen i kön: <b>${distinct(qq)} av 10</b> · störst: ${tag(top)} (${countIn(qq, top)})`;
    return qq;
  };
  const enable = (on) => ['feed-swipe', 'feed-watch', 'feed-like'].forEach((id) => { $(id).disabled = !on; });
  const actOn = (kind) => {
    if (!S.clip || $('feed-swipe').disabled) return;
    if (kind === 'like') { if (S.liked) return; S.liked = true; S.likes++; act(S.w, S.clip.t, 'like'); G.tone(740, 0.08, 0.1); show(); return; }
    act(S.w, S.clip.t, kind); if (kind === 'watch') S.watched++; S.step++; S.clips++; S.clip = null; S.liked = false; G.tone(kind === 'watch' ? 520 : 330, 0.06, 0.08);
    const qq = show();
    if (S.mode === 'explore') {
      const top = [...TIDS].sort((a, b) => countIn(qq, b) - countIn(qq, a))[0];
      if (!S.half && countIn(qq, top) >= 5) {
        S.half = S.clips; const guessTxt = { lo: 'under 10', mid: '10–30', hi: 'fler än 30' }[S.guess];
        feedback($('feed-fb'), true, `<b>${tag(top)} har nu halva kön – efter ${S.clips} klipp.</b> Du gissade ${guessTxt}. Det du tittar klart på får fler platser, och då tittar du mer på det: en förstärkande loop.`);
      }
      if (S.clips === 15 && !S.half) $('feed-fb').innerHTML = 'Tips: titta klart på samma ämne några gånger och se vad som händer.';
      if (S.clips >= 6 && !$('feed-ctl').children.length) $('feed-ctl').append(btn('Till utmaningen →', 'primary', challenge));
      saveExplore(qq);
    }
    if (S.mode === 'steer') {
      if (steerDone(g, qq)) { enable(false); res.push(true); got++; progress('feed', res, 5);
        feedback($('feed-fb'), true, okText(`Klart på ${S.clips} klipp. Svep förbi det du inte vill ha och titta klart på det du vill ha – mer krävs inte för att forma ett flöde.`)); nextBtn($('feed-ctl'), k === 4, nextTask); }
      else if (S.clips >= g.limit) { enable(false); res.push(false); progress('feed', res, 5);
        feedback($('feed-fb'), false, noText(`Dragen tog slut. Så här: titta klart (▶) varje gång ${tag(g.a)} kommer, och svep förbi (⏭) allt annat. Gilla hjälper lite, men tittartid väger tyngre i den här modellen.`)); nextBtn($('feed-ctl'), k === 4, nextTask); }
    }
  };
  $('feed-swipe').onclick = () => actOn('swipe'); $('feed-watch').onclick = () => actOn('watch'); $('feed-like').onclick = () => actOn('like');
  function saveExplore(qq) {
    const p = shares(S.w); const top = [...TIDS].sort((a, b) => p[b] - p[a]).slice(0, 3).map((t) => [t, p[t]]);
    store.set('explore', { top, clips: S.clips, half: S.half, guess: S.guess, distinct: distinct(qq), likes: S.likes, watched: S.watched });
  }
  // the explore phase: guess first, then play
  $('feed-task').innerHTML = 'Du är ny i appen Svepa. Appen vet ingenting om dig – alla ämnen har lika mycket plats.<br><b>Gissa först:</b> hur många klipp tar det innan ett ämne har halva kön (5 av 10)?';
  $('feed-prog').innerHTML = '<span class="streak">Utforska</span>'; $('feed-count').textContent = '';
  $('feed-fb').className = 'feedback'; $('feed-fb').innerHTML = ''; $('feed-ctl').innerHTML = '';
  $('feed-split').hidden = false; const gb = $('feed-guess'); gb.innerHTML = ''; enable(false);
  for (const [v, txt] of [['lo', 'Under 10'], ['mid', '10–30'], ['hi', 'Fler än 30']]) gb.append(btn(txt, '', () => {
    S.guess = v; S.mode = 'explore'; gb.innerHTML = ''; enable(true);
    $('feed-task').innerHTML = `Du gissade <b>${txt.toLowerCase()}</b>. Svep förbi, titta klart och gilla – och se profilen och kön ändras.`;
  }));
  show();
  function challenge() {
    S.mode = 'challenge'; tasks = shuffle(['fler', 'lika', 'färre']); tasks = [{ s: STEER[0] }, { p: tasks[0] }, { p: tasks[1] }, { s: STEER[1] }, { p: tasks[2] }];
    k = 0; got = 0; res.length = 0; runTask();
  }
  function nextTask() { k++; if (k < 5) runTask(); else end(); }
  function runTask() {
    const tk = tasks[k]; $('feed-fb').className = 'feedback'; $('feed-fb').innerHTML = ''; $('feed-ctl').innerHTML = ''; $('feed-guess').innerHTML = ''; progress('feed', res, 5);
    S.w = flat(); S.order = shuffle(TIDS); S.step = 0; S.clips = 0; S.clip = null; S.liked = false; g = null; pred = null;
    if (tk.s) {
      S.mode = 'steer'; g = { ...tk.s, a: TIDS[Math.floor(rnd() * 10)] };
      $('feed-task').innerHTML = `<b>Styr ett nytt konto.</b> ${g.text(g.a)} Du har ${g.limit} klipp på dig.`; enable(true); show();
    } else {
      S.mode = 'predict'; pred = makePredict(rnd, tk.p); S.w = { ...pred.w }; S.order = pred.order; S.clip = clipFor(pred.t); enable(false); show();
      $('feed-task').innerHTML = `<b>Förutsäg.</b> Det här kontot har använt appen ett tag. Du ska <b>${KIND[pred.kind]}</b> på klippet med ${tag(pred.t)}. Det har nu <b>${pred.before} av 10</b> platser. Hur många får det efter?`;
      const L = { fler: 'Fler', lika: 'Lika många', färre: 'Färre' };
      pick($('feed-guess'), [L[tk.p], ...Object.values(L).filter((x) => x !== L[tk.p])], (ok) => {
        act(S.w, pred.t, pred.kind); S.step = 0; drawBars($('feed-bars'), S.w); drawQueue($('feed-queue'), buildQueue(S.w, S.order, 0), pred.t);
        $('feed-meta').innerHTML = `${tag(pred.t)}: <b>${pred.before} → ${pred.after}</b> platser`;
        const why = pred.kind === 'watch' ? 'Titta klart är en stark signal (+1 i den här modellen).' : pred.kind === 'like' ? 'Gilla är en svagare signal (+0,4) än att titta klart.' : 'Svep förbi sänker intresset (× 0,8).';
        const lika = pred.after === pred.before ? ' Intresset ändrades, men inte tillräckligt för att flytta en hel plats – kön har bara tio platser.' : '';
        res.push(ok); if (ok) got++; progress('feed', res, 5);
        feedback($('feed-fb'), ok, (ok ? okText : noText)(`Före ${pred.before}, efter ${pred.after}. ${why}${lika}`));
        nextBtn($('feed-ctl'), k === 4, nextTask);
      }, Object.values(L));
    }
  }
  function end() {
    enable(false); $('feed-split').hidden = true; $('feed-task').innerHTML = ''; $('feed-guess').innerHTML = ''; $('feed-fb').className = 'feedback'; $('feed-fb').innerHTML = '';
    endRound('feed', got, 5, $('feed-ctl'), 'förklara hur signaler som tittartid, svep och gillningar formar ett flöde – och varför det smalnar av.');
  }
}

// ---------- Station 2: guess what comes next ----------
function startRank() {
  const tasks = [['r1', false], ['r2', false], ['r3', false], ['r4', false], ['r5', false], [rnd() < 0.5 ? 'r3' : 'r4', true]];
  const res = []; let k = 0; let got = 0;
  const run = () => {
    const [rid, r3] = tasks[k]; const T = makeRank(rid, rnd, r3); const cands = $('rank-cands'); const ctl = $('rank-ctl');
    progress('rank', res, 6); $('rank-fb').className = 'feedback'; $('rank-fb').innerHTML = ''; ctl.innerHTML = '';
    $('rank-rule').innerHTML = `<span class="rl">Regel</span> ${RULE[rid].text}${k === 0 ? '<small>Algoritmen räknar ut poäng för varje klipp och visar högst poäng först.</small>' : ''}`;
    $('rank-int').innerHTML = `<b>Ditt intresse (0–5):</b> ${T.ts.map((t) => `<span class="ichip">${TOP[t].e} ${TOP[t].n} <b>${T.P[t]}</b></span>`).join(' ')}`;
    $('rank-task').innerHTML = r3 ? '<b>Tryck på de tre klipp som visas först – i ordning.</b>' : '<b>Vilket klipp visas först?</b> Räkna, och tryck.';
    const chosen = []; let done = false;
    cands.innerHTML = '';
    T.cands.forEach((c, i) => {
      const b = btn(`<span class="ck">${c.k}</span><span class="cm"><span class="tag">${TOP[c.t].e} #${TOP[c.t].n}</span><b>${esc(c.title)}</b><small>${esc(c.who)}</small>
        <span class="feats"><span>trend ${'🔥'.repeat(c.trend) || '–'} <b>${c.trend}</b></span>${c.seen ? '<span class="flag">👁 sett kreatören i dag</span>' : ''}${c.ad ? '<span class="flag ad">Annons</span>' : ''}</span></span><span class="pos" aria-hidden="true"></span><span class="sc"></span>`, 'cand', () => {
        if (done) return;
        if (!r3) { chosen.push(i); check(); return; }
        if (chosen.includes(i)) return; chosen.push(i); b.querySelector('.pos').textContent = chosen.length; b.classList.add('picked');
        if (chosen.length === 3) check();
      }, `Klipp ${c.k}: ${TOP[c.t].n}, ${c.title}, trend ${c.trend}${c.seen ? ', sett kreatören i dag' : ''}${c.ad ? ', annons' : ''}`);
      cands.append(b);
    });
    const hint = btn('💡 Visa en uträkning', 'back', () => { hint.disabled = true; G.sk('hint'); const c = T.cands[0]; $('rank-fb').className = 'feedback'; $('rank-fb').innerHTML = `Klipp ${c.k}: ${how(rid, c, T.P)} poäng. Räkna likadant för de andra.`; });
    ctl.append(hint);
    if (r3) ctl.append(btn('Ångra', 'back', () => { if (done) return; chosen.length = 0; cands.querySelectorAll('.pos').forEach((p) => { p.textContent = ''; }); cands.querySelectorAll('.picked').forEach((p) => p.classList.remove('picked')); }));
    function check() {
      done = true; const want = T.order.slice(0, r3 ? 3 : 1); const ok = want.every((v, j) => chosen[j] === v);
      [...cands.children].forEach((b, i) => { b.disabled = true; b.querySelector('.sc').innerHTML = `${how(rid, T.cands[i], T.P)} p`; const place = T.order.indexOf(i);
        if (place < want.length) { b.classList.add('right'); b.querySelector('.pos').textContent = `${place + 1}:a ✓`; } else if (chosen.includes(i)) { b.classList.add('wrong'); b.querySelector('.pos').textContent = '✗'; } });
      const W = T.cands[T.order[0]]; const P = T.cands[chosen[0]];
      let why = `Klipp ${W.k} får flest poäng (${T.scores[T.order[0]]}).`;
      if (!ok && !r3) {
        const maxI = Math.max(...T.cands.map((c) => T.P[c.t])); const maxT = Math.max(...T.cands.map((c) => c.trend));
        if (rid === 'r4' && P.seen) why += ' Du valde ett klipp vars kreatör du redan sett i dag – det får −3, så att flödet inte bara visar samma person.';
        else if (rid === 'r5' && !P.ad) why += ` Annonsen får +4 för att någon betalat – den går före fast intresset är lägre.`;
        else if (T.P[P.t] === maxI && rid !== 'r1') why += ' Du valde efter högst intresse, men trenden räknas också – räkna ihop båda.';
        else if (P.trend === maxT && rid === 'r3') why += ' Du valde efter trend, men intresset räknas dubbelt med den här regeln.';
        else why += ' Räkna poängen för varje klipp med regeln och jämför.';
      }
      if (r3) why = `Ordningen: ${T.order.slice(0, 3).map((i) => `${T.cands[i].k} (${T.scores[i]})`).join(' → ')}. ${ok ? '' : 'Räkna alla fyra först, sortera sedan.'}`;
      const lesson = { r1: 'Den enklaste regeln: mer av det du redan gillar.', r2: 'Trend lyfter det som många andra tittar på just nu.', r3: 'Vikter (× 2) bestämmer vad som betyder mest.', r4: 'En variationsregel bromsar så att du inte bara ser samma konto.', r5: 'Betald plats: annonser märks ”Annons” eller ”Sponsrat”.' }[rid];
      res.push(ok); if (ok) got++; progress('rank', res, 6);
      feedback($('rank-fb'), ok, (ok ? okText : noText)(`${why} <i>${lesson}</i>`));
      nextBtn(ctl, k === 5, () => { k++; if (k < 6) run(); else end(); });
    }
  };
  const end = () => { $('rank-rule').innerHTML = ''; $('rank-int').innerHTML = ''; $('rank-task').innerHTML = ''; $('rank-cands').innerHTML = ''; $('rank-fb').className = 'feedback'; $('rank-fb').innerHTML = '';
    endRound('rank', got, 6, $('rank-ctl'), 'räkna som en rankningsregel och förklara hur intresse, trend, variation och betald plats styr ordningen.'); };
  run();
}

// ---------- Station 3: two feeds ----------
function startBubble() {
  const st = { pers: 0, mode: 'new' }; const res = []; let k = 0; let got = 0; let tasks = []; let cur = null; let tried = false;
  const draw = () => {
    $('bubble-pers').value = st.pers; $('bubble-pv').textContent = `${st.pers} %`;
    $('bubble-new').setAttribute('aria-pressed', String(st.mode === 'new')); $('bubble-eng').setAttribute('aria-pressed', String(st.mode === 'eng'));
    const A = feedOf('sam', st.pers, st.mode); const B = feedOf('kim', st.pers, st.mode);
    const col = (u, F, O) => `<div class="feedcol"><h3>${USERS[u].n}s flöde <small>(har gillat ${USERS[u].lean === 'for' ? 'inlägg för' : 'inlägg emot'})</small></h3>
      <p class="mix" aria-label="För ${countS(F, 'for')}, emot ${countS(F, 'mot')}, fakta ${countS(F, 'fakta')}">👍 ${countS(F, 'for')} · 👎 ${countS(F, 'mot')} · 📰 ${countS(F, 'fakta')}</p>
      ${F.map((i) => { const p = POSTS[i]; return `<div class="post s-${p.s}"><span class="st">${STANCE[p.s]}${p.h ? ' · 🔥 upprörd' : ''}${O.includes(i) ? ' · <b>↔ båda</b>' : ''}</span><span class="px">${esc(p.x)}</span><small>${p.who} · ${p.age} tim · ${fmt(p.eng)} reaktioner</small></div>`; }).join('')}</div>`;
    $('bubble-feeds').innerHTML = col('sam', A, B) + col('kim', B, A);
    $('bubble-stat').innerHTML = `Samma inlägg hos båda: <b>${overlap(A, B)} av 5</b>`;
    return [A, B];
  };
  const setCtl = (on) => { $('bubble-pers').disabled = !on; $('bubble-new').disabled = !on; $('bubble-eng').disabled = !on; };
  $('bubble-pers').oninput = () => { st.pers = +$('bubble-pers').value; draw(); };
  $('bubble-new').onclick = () => { st.mode = 'new'; draw(); }; $('bubble-eng').onclick = () => { st.mode = 'eng'; draw(); };
  const clear = () => { $('bubble-fb').className = 'feedback'; $('bubble-fb').innerHTML = ''; $('bubble-ctl').innerHTML = ''; $('bubble-choices').innerHTML = ''; };
  // explore first
  clear(); setCtl(true); $('bubble-controls').hidden = false; $('bubble-feeds').hidden = false; $('bubble-stat').hidden = false;
  $('bubble-prog').innerHTML = '<span class="streak">Utforska</span>'; $('bubble-count').textContent = '';
  $('bubble-task').innerHTML = 'Ekbacka kommun funderar på en skatepark i stadsparken. <b>Sam</b> har gillat inlägg för, <b>Kim</b> inlägg emot. Dra i personaliseringen och byt sortering – <b>vad händer med deras flöden?</b>';
  draw(); $('bubble-ctl').append(btn('Till utmaningen →', 'primary', () => {
    const sets = shuffle(SETTASKS).slice(0, 3); tasks = [{ set: sets[0] }, { read: shuffle(READS)[0] }, { set: sets[1] }, { con: shuffle(CONCEPTS)[0] }, { set: sets[2] }]; run();
  }));
  function after(ok, html, look = ok) { res.push(ok); if (ok) got++; progress('bubble', res, 5); feedback($('bubble-fb'), look, html); nextBtn($('bubble-ctl'), k === 4, () => { k++; if (k < 5) run(); else end(); }); }
  function run() {
    clear(); progress('bubble', res, 5); cur = tasks[k]; tried = false;
    const showFeeds = !cur.con; $('bubble-controls').hidden = !showFeeds; $('bubble-feeds').hidden = !showFeeds; $('bubble-stat').hidden = !showFeeds;
    if (cur.set) {
      setCtl(true); const t = cur.set;
      do { st.pers = [0, 25, 50, 75, 100][Math.floor(rnd() * 5)]; st.mode = rnd() < 0.5 ? 'new' : 'eng'; } while (t.ok(feedOf('sam', st.pers, st.mode), feedOf('kim', st.pers, st.mode)));
      draw(); $('bubble-task').innerHTML = `<b>Ställ in.</b> ${t.text} Tryck sedan Kolla.`;
      const c = btn('Kolla', 'primary', () => {
        const [A, B] = draw(); if (t.ok(A, B)) { c.remove(); setCtl(false); after(!tried, (tried ? '<b>✓ Nu stämmer det</b> (räknas inte som första försöket). ' : okText('')) + t.why, true); return; }
        if (!tried) { tried = true; G.sk('hint'); feedback($('bubble-fb'), false, noText(`Inte än. Ledtråd: ${t.why}`)); }
        else feedback($('bubble-fb'), false, noText('Prova en annan kombination av personalisering och sortering.'));
      });
      $('bubble-ctl').append(c);
    } else if (cur.read) {
      const [p, m, qq, ...ans] = cur.read; const why = ans.pop(); st.pers = p; st.mode = m; setCtl(false); draw();
      $('bubble-task').innerHTML = `<b>Läs flödena.</b> Personalisering ${p} %, ${m === 'eng' ? 'mest engagemang' : 'nyast'} först. ${qq}`;
      pick($('bubble-choices'), ans, (ok) => after(ok, (ok ? okText : noText)(why)));
    } else {
      const [qq, ...ans] = cur.con; const why = ans.pop();
      $('bubble-task').innerHTML = `<b>Begrepp.</b> ${qq}`;
      pick($('bubble-choices'), ans, (ok) => after(ok, (ok ? okText : noText)(why)));
    }
  }
  function end() { clear(); $('bubble-task').innerHTML = ''; $('bubble-controls').hidden = true; $('bubble-feeds').hidden = true; $('bubble-stat').hidden = true;
    endRound('bubble', got, 5, $('bubble-ctl'), 'förklara hur personalisering och sortering på engagemang kan ge två personer olika bilder av samma fråga.');
    $('bubble-ctl').querySelector('.cannow')?.insertAdjacentHTML('afterend', '<span class="cannow"><b>Fundera:</b> borde du själv kunna stänga av personaliseringen helt? Vad skulle du vinna – och förlora?</span>'); }
}

// ---------- Station 4: the free app ----------
function startFree() {
  const res = []; let k = 0; let got = 0; let calc = null;
  const kr = (ore) => `${fmt(ore / 100, ore % 100 ? 2 : 0)} kr`;
  const read = () => ({ m: +$('free-min').value, L: +$('free-len').value, e: +$('free-every').value });
  const draw = (hide) => {
    const { m, L, e } = read(); $('free-mv').textContent = `${m} min`; $('free-lv').textContent = `${L} s`; $('free-ev').textContent = `var ${e}:e klipp`;
    const clips = Math.floor((m * 60) / L); const ads = Math.floor(clips / e);
    $('free-out').innerHTML = hide ? '<span class="big">? annonser</span><small>Svaret syns när du trycker Kolla.</small>'
      : `<span><b>${fmt(clips)}</b> klipp per dag</span><span class="big"><b>${fmt(ads)}</b> annonser per dag</span><span><b>${fmt(ads * 365)}</b> annonser per år</span>
        <small>Påhittat exempel: om appen tjänar 5 öre per visad annons blir det ${kr(ads * 365 * 5)} per år – från en enda användare. Gånger miljoner användare.</small>`;
  };
  ['free-min', 'free-len', 'free-every'].forEach((id) => { $(id).oninput = () => draw(calc && !calc.done); });
  const lock = (on) => { $('free-len').disabled = on; $('free-every').disabled = on; };
  const clear = () => { $('free-fb').className = 'feedback'; $('free-fb').innerHTML = ''; $('free-ctl').innerHTML = ''; $('free-choices').innerHTML = ''; };
  clear(); calc = null; lock(false); $('free-min').disabled = false; $('free-calc').hidden = false; draw(false);
  $('free-prog').innerHTML = '<span class="streak">Utforska</span>'; $('free-count').textContent = '';
  $('free-task').innerHTML = 'Svepa är gratis. Ändå kostar det miljoner att driva. <b>Dra i reglagen:</b> hur blir din tid till annonser – och pengar?';
  $('free-ctl').append(btn('Till utmaningen →', 'primary', run));
  const kinds = ['calc', 'infer', 'rights', 'calc', 'infer', 'rights']; const inf = shuffle(INFER); const rig = shuffle(RIGHTS);
  function after(ok, html) { res.push(ok); if (ok) got++; progress('free', res, 6); feedback($('free-fb'), ok, html); nextBtn($('free-ctl'), k === 5, () => { k++; if (k < 6) run(); else end(); }); }
  function run() {
    clear(); progress('free', res, 6); const kind = kinds[k];
    if (kind === 'calc') {
      calc = makeCalc(rnd); $('free-calc').hidden = false; $('free-len').value = calc.L; $('free-every').value = calc.every; lock(true); $('free-min').disabled = false;
      let start; do { start = 5 * (2 + Math.floor(rnd() * 30)); } while (start === calc.m); $('free-min').value = start; draw(true);
      $('free-task').innerHTML = `<b>Räkna och ställ in.</b> Ett klipp är ${calc.L} s och var ${calc.every}:e klipp är en annons. Hur länge ska du titta för att se exakt <b>${calc.ads} annonser</b>? Ställ in tiden.`;
      const c = btn('Kolla', 'primary', () => {
        c.remove(); calc.done = true; $('free-min').disabled = true; draw(false); const m = +$('free-min').value; const ok = m === calc.m;
        after(ok, (ok ? okText : noText)(`${calc.ads} annonser × ${calc.every} = ${calc.clips} klipp. ${calc.clips} × ${calc.L} s = ${fmt(calc.clips * calc.L)} s = <b>${calc.m} minuter</b>.${ok ? '' : ` Du ställde in ${m} min.`} Räkna baklänges: annonser → klipp → sekunder → minuter.`));
      });
      $('free-ctl').append(c);
    } else {
      calc = null; $('free-calc').hidden = true;
      const item = kind === 'infer' ? inf[k >> 1] : rig[k >> 1]; const [qq, ...ans] = item; const why = ans.pop();
      $('free-task').innerHTML = kind === 'infer' ? `<b>Vad kan appen lista ut?</b> ${qq}` : `<b>Pengar och regler.</b> ${qq}`;
      pick($('free-choices'), ans, (ok) => after(ok, (ok ? okText : noText)(why)));
    }
  }
  function end() { clear(); $('free-task').innerHTML = ''; $('free-calc').hidden = true;
    endRound('free', got, 6, $('free-ctl'), 'förklara hur en gratis app tjänar pengar på din uppmärksamhet, vad din data kan avslöja och vilka rättigheter du har.'); }
}

// ---------- Station 5: take control ----------
function startControl() {
  const list = shuffle(MISSIONS.filter((m) => !m.kluring)).slice(0, 4).concat(MISSIONS.filter((m) => m.kluring));
  const res = []; let k = 0; let got = 0; const S = {};
  const q = () => buildQueue(S.w, S.order, 0);
  const draw = () => {
    const qq = q(); $('control-mode').textContent = S.mode === 'follow' ? 'Följer' : 'För dig';
    if (S.mode === 'follow') {
      $('control-queue').innerHTML = FOLLOWING.map(([who, x, t]) => `<span class="fpost"><b>${who}</b> ${x} <small>${t}</small></span>`).join('');
      $('control-clip').innerHTML = '<div class="clipart" aria-hidden="true">📋</div><div class="cliptext"><span class="tag">Följer</span><b>Bara konton du följer, nyast först</b><small>Ingen poäng, ingen gissning</small></div>';
      $('control-meta').innerHTML = `Drag kvar: <b>${S.m.limit - S.moves}</b>`;
    } else {
      drawQueue($('control-queue'), qq, S.g.a); const c = clipFor(qq[0]); drawClip($('control-clip'), c.t, c.title, c.who, '<em class="liked">på skärmen nu</em>');
      const top = [...TIDS].sort((a, b) => countIn(qq, b) - countIn(qq, a))[0];
      $('control-meta').innerHTML = `Drag kvar: <b>${S.m.limit - S.moves}</b> · Ämnen i kön: <b>${distinct(qq)}</b> · störst: ${tag(top)} (${countIn(qq, top)})`;
    }
    return qq;
  };
  const tools = $('control-tools'); const topics = $('control-topics');
  function use(kind, t) {
    if (S.over) return; S.moves++; topics.hidden = true;
    if (kind === 'follow') S.mode = 'follow'; else { S.mode = 'feed'; tool(S.w, kind, kind === 'nope' ? q()[0] : t); }
    G.tone(kind === 'reset' ? 300 : 520, 0.06, 0.08); const qq = draw();
    if (S.m.ok(qq, S.mode, S.g)) return over(true);
    if (S.moves >= S.m.limit) return over(false);
  }
  function over(ok) {
    S.over = true; tools.querySelectorAll('button').forEach((b) => { b.disabled = true; }); topics.hidden = true; $('control-ctl').innerHTML = '';
    const first = ok && !S.restarted; res.push(first); if (first) got++; progress('control', res, 5);
    feedback($('control-fb'), ok, ok ? `${S.restarted ? '<b>✓ Klart</b> (efter en omstart).' : okText('')} Du använde ${S.moves} drag. ${S.m.how}` : noText(`Dragen tog slut. ${S.m.how}`));
    nextBtn($('control-ctl'), k === 4, () => { k++; if (k < 5) run(); else end(); });
  }
  function setup(fresh) {
    if (fresh) { const [a, b, c] = shuffle(TIDS); S.g = { a, b, c }; S.order = shuffle(TIDS); S.restarted = false; }
    S.w = narrowStart(S.g.a, S.g.b); S.mode = 'feed'; S.moves = 0; S.over = false;
    $('control-fb').className = 'feedback'; $('control-fb').innerHTML = ''; draw();
    tools.innerHTML = ''; topics.hidden = true;
    for (const kind of S.m.tools) tools.append(btn(`${TOOLS[kind].n}<small>${TOOLS[kind].d}</small>`, 'tool', () => {
      if (kind !== 'search') return use(kind);
      topics.hidden = !topics.hidden; if (!topics.hidden) topics.querySelector('button')?.focus();
    }));
    topics.innerHTML = '<span class="tl">Sök efter:</span>'; TIDS.forEach((t) => topics.append(btn(`${TOP[t].e} ${TOP[t].n}`, 'tp', () => use('search', t), `Sök ${TOP[t].n}`)));
    $('control-ctl').innerHTML = ''; $('control-ctl').append(btn('↺ Börja om uppdraget', 'back', () => { if (S.over) return; S.restarted = true; G.sk('hint'); setup(false); }));
  }
  function run() {
    S.m = list[k]; progress('control', res, 5); $('control-split').hidden = false;
    setup(true); $('control-task').innerHTML = `<b>Uppdrag:</b> ${S.m.text(S.g.a, S.g.b, S.g.c)} Du har <b>${S.m.limit} drag</b>.`;
  }
  function end() {
    tools.innerHTML = ''; topics.hidden = true; $('control-split').hidden = true; $('control-task').innerHTML = ''; $('control-fb').className = 'feedback'; $('control-fb').innerHTML = '';
    store.set('control', { got, at: Date.now() });
    endRound('control', got, 5, $('control-ctl'), 'använda verktyg som ”Inte intresserad”, sök, återställning och följer-flöde för att själv styra vad du ser.');
  }
  run();
}

// ---------- The final quiz: one try, an explanation, a missed question comes back once ----------
function startQuiz() {
  const n = 8; const qs = shuffle(QUIZ).slice(0, n).map((x) => ({ x, again: false })); const res = []; let i = 0; let got = 0;
  const show = () => {
    const it = qs[i]; const [qq, ...ans] = it.x; let why = ans.pop();
    $('quiz-fb').className = 'feedback'; $('quiz-fb').innerHTML = ''; $('quiz-ctl').innerHTML = ''; progress('quiz', res, n);
    if (it.again) $('quiz-count').textContent = 'en gång till';
    $('quiz-q').innerHTML = (it.again ? '<span class="again">Igen – den här missade du:</span> ' : '') + qq;
    pick($('quiz-choices'), ans, (ok, a) => {
      if (!ok) why = `Du valde ”${a}”, men rätt är ”${ans[0]}”. ${why}`;
      if (!it.again) { res.push(ok); if (ok) got++; else qs.push({ x: it.x, again: true }); progress('quiz', res, n); }
      feedback($('quiz-fb'), ok, (ok ? okText : noText)(why));
      nextBtn($('quiz-ctl'), i === qs.length - 1, () => { i++; if (i < qs.length) show(); else end(); });
    });
  };
  const end = () => { $('quiz-q').innerHTML = ''; $('quiz-choices').innerHTML = ''; $('quiz-fb').className = 'feedback'; $('quiz-fb').innerHTML = ''; $('quiz-count').textContent = '';
    endRound('quiz', got, n, $('quiz-ctl'), 'förklara hur flöden, rankning, affärsmodellen och dina rättigheter hänger ihop.');
    $('quiz-ctl').querySelector('.done')?.insertAdjacentHTML('beforeend', '<br><button class="secondary" type="button" data-go="profile">📊 Se din flödesprofil</button>');
    $('quiz-ctl').querySelector('[data-go="profile"]')?.addEventListener('click', () => { G.go('profile'); drawProfile(); }); };
  show();
}

// ---------- Din flödesprofil ----------
function drawProfile() {
  const ex = store.get('explore', null); const stars = store.get('stars', {}); const ctl = store.get('control', null);
  const maxes = { feed: 5, rank: 6, bubble: 5, free: 6, control: 5, quiz: 8 };
  const names = { feed: 'Träna flödet', rank: 'Gissa nästa', bubble: 'Två flöden', free: 'Gratis-appen', control: 'Ta kontrollen', quiz: 'Slutfrågor' };
  let type = ['🧭', 'Nyfiken', 'Du har inte tränat ett flöde än – börja med station 1.'];
  if (ex) {
    const share = ex.top[0][1];
    type = share >= 0.5 ? ['🎯', 'Specialisten', `Ditt flöde blev smalt: ${pct(share)} ${TOP[ex.top[0][0]].n}. Bra när du vet vad du vill ha – men du ser lite av annat.`]
      : share >= 0.3 ? ['🔀', 'Blandaren', 'Ditt flöde har en favorit men plats för annat. Algoritmen har inte bestämt sig än.']
        : ['🧭', 'Utforskaren', 'Ditt flöde är brett. Du gav algoritmen blandade signaler – den vet inte riktigt vad du gillar.'];
  }
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  $('profile-card').innerHTML = `
    <div class="ptype"><span class="pe" aria-hidden="true">${type[0]}</span><div><small>Din flödestyp</small><b>${type[1]}</b><p>${type[2]}</p></div></div>
    ${ex ? `<div class="pbox"><h3>Ditt tränade flöde</h3>${ex.top.map(([t, s]) => `<div class="barrow"><span class="bl">${TOP[t].e} ${TOP[t].n}</span><span class="bt"><span style="width:${s * 100}%"></span></span><span class="bv">${pct(s)}</span></div>`).join('')}
      <p>${ex.clips} klipp · ${ex.watched} tittade klart · ${ex.likes} gillade · ${ex.distinct} ämnen kvar i kön.
      ${ex.half ? `Ett ämne tog halva kön efter <b>${ex.half} klipp</b>.` : 'Inget ämne tog halva kön.'}</p></div>` : ''}
    <div class="pbox"><h3>Stationerna</h3><div class="pst">${Object.keys(maxes).map((s) => `<span>${names[s]}<b>${stars[s] ? `${stars[s]}/${maxes[s]} ⭐` : '–'}</b></span>`).join('')}</div>
      <p>Totalt ⭐ ${total} av 35.${ctl ? ` Ta kontrollen: ${ctl.got} av 5 uppdrag på första försöket.` : ''}</p></div>
    <div class="pbox"><h3>Tre saker att prova i ditt riktiga flöde</h3><ul>
      <li>Leta efter ”Inte intresserad” eller ”Visa färre” – och se vad som händer efter en dag.</li>
      <li>Titta på följer-flödet i stället för ”För dig” en vecka.</li>
      <li>Sök upp något helt nytt – och något från ”den andra sidan” i en fråga du bryr dig om.</li></ul></div>
    <p class="fine">Profilen räknas fram av det du gjort i appen och sparas bara på den här enheten. Mer om algoritmer och flöden: <a href="https://www.statensmedierad.se" target="_blank" rel="noopener">statensmedierad.se</a> · <a href="https://internetstiftelsen.se" target="_blank" rel="noopener">internetstiftelsen.se</a></p>`;
  const c = $('profile-ctl'); c.innerHTML = '';
  c.append(btn('Stationer', 'secondary', () => G.go('home')));
  c.append(btn('🗑 Radera profilen', 'back', () => { try { localStorage.removeItem('flodet:explore'); localStorage.removeItem('flodet:control'); } catch { /* private mode */ } drawProfile(); }));
}
$('open-profile').addEventListener('click', drawProfile);
$('info-lgr').innerHTML = LGR.map(([id, t]) => `<li><b>${id}</b> ${t}</li>`).join('');
