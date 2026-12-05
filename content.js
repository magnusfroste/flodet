'use strict';
// Flödet – the content and the models. Pure data and functions (no DOM), so tests/model.test.cjs can run them.
// Every app, account, place and person here is invented.

// ---------- The short-video app "Svepa": topics, clips and the recommendation model ----------
const TOPICS = [
  { id: 'fotboll', e: '⚽', n: 'fotboll' }, { id: 'gaming', e: '🎮', n: 'gaming' }, { id: 'mat', e: '🍜', n: 'mat' },
  { id: 'djur', e: '🐾', n: 'djur' }, { id: 'musik', e: '🎵', n: 'musik' }, { id: 'mode', e: '👟', n: 'mode' },
  { id: 'humor', e: '😂', n: 'humor' }, { id: 'vetenskap', e: '🔬', n: 'vetenskap' }, { id: 'traning', e: '💪', n: 'träning' },
  { id: 'natur', e: '🌲', n: 'natur' },
];
const TIDS = TOPICS.map((t) => t.id);
const TOP = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
const tag = (id) => `${TOP[id].e} #${TOP[id].n}`;

const CLIPS = {
  fotboll: [['Frisparken från mittlinjen', '@planen7'], ['Målvaktens tre bästa räddningar', '@burenvakt'], ['Bollkontroll på en kvadratmeter', '@touchbollen'], ['Lokalderbyt på 60 sekunder', '@planen7']],
  gaming: [['Speedrun: banan på under två minuter', '@pixelsnabb'], ['Fem dolda saker i nya kartan', '@kartjakt'], ['När laget ger upp mitt i matchen', '@respawnrut'], ['Bygget som tog 40 timmar', '@blockbyggarn']],
  mat: [['Nudlar på fem minuter', '@snabbkok'], ['Krispiga pommes – tre sätt testade', '@friteraren'], ['Kanelbullar utan jäst?', '@bakfickan'], ['Smaktest: dyr ketchup mot billig', '@smaklokarna']],
  djur: [['Katten som öppnar kylskåpet', '@morrhar'], ['Valpen möter snö för första gången', '@tassavtryck'], ['Kråkan som löser ett pussel', '@fagelvakten'], ['Hamstern i minilabyrinten', '@smadjuren']],
  musik: [['En låt på tre instrument samtidigt', '@enmansband'], ['Ackordet som finns i alla låtar', '@gitarrhornan'], ['Kör i trapphuset – lyssna på ekot', '@trappkoren'], ['Beat gjord av köksljud', '@kastrullbeat']],
  mode: [['Tre sätt att knyta skosnören', '@snorsnyggt'], ['Second hand-fynd för 50 kr', '@loppisjakt'], ['Sy om en gammal hoodie', '@omsytt'], ['Färger som funkar ihop', '@fargkollen']],
  humor: [['När någon säger ”vi har mat hemma”', '@vardagsskratt'], ['Klassrummet när läraren går ut', '@rasten'], ['Vad katten egentligen menar', '@kattolkare'], ['Gruppchatten klockan 23', '@vardagsskratt']],
  vetenskap: [['Varför är himlen blå? 30 sekunder', '@fragalabbet'], ['Elefanttandkräm – experimentet', '@kemikalle'], ['Så snabbt går ljudet från en blixt', '@vaderkollen'], ['Mikroskop: en droppe dammvatten', '@smavarlden']],
  traning: [['Fem minuter rörlighet efter skolan', '@rorligheten'], ['Armhävningar: vanligaste felet', '@formkollen'], ['Löprunda i regn – värt det?', '@springsvensk'], ['Hopprep-utmaningen', '@hopprepet']],
  natur: [['Norrsken över fjället', '@fjallfoto'], ['Tidsförlopp: en svamp växer', '@skogsgolvet'], ['Fågelholken – vem flyttade in?', '@holkkameran'], ['Vågor vid havet i storm', '@kustlinjen']],
};

// The signals in this model. Real apps use many more, and do not publish their exact weights.
const SIGNAL = { swipe: 0.8, watch: 1, like: 0.4 };
const flat = () => Object.fromEntries(TIDS.map((t) => [t, 1]));
function shares(w) { // squaring the interest makes the strongest topics grow fastest: the feed narrows
  const sq = TIDS.map((t) => w[t] ** 2); const s = sq.reduce((a, b) => a + b, 0);
  return Object.fromEntries(TIDS.map((t, i) => [t, sq[i] / s]));
}
// The next ten clips: nine places shared by interest (largest remainder), one place tests something new.
function buildQueue(w, order, step = 0) {
  const p = shares(w); const cnt = {}; let used = 0; const rank = (t) => order.indexOf(t);
  for (const t of TIDS) { cnt[t] = Math.floor(p[t] * 9 + 1e-9); used += cnt[t]; }
  const rest = [...TIDS].sort((a, b) => (p[b] * 9 - cnt[b]) - (p[a] * 9 - cnt[a]) || w[b] - w[a] || rank(a) - rank(b));
  for (let i = 0; used < 9; i++, used++) cnt[rest[i]]++;
  const ord = [...order].sort((a, b) => w[b] - w[a] || rank(a) - rank(b));
  const seq = []; const placed = {};
  for (let i = 0; i < 9; i++) {
    let best = null; let bv = -1;
    for (const t of ord) { const pl = placed[t] || 0; if (pl >= cnt[t]) continue; const v = cnt[t] / (pl + 1); if (v > bv + 1e-9) { bv = v; best = t; } }
    seq.push(best); placed[best] = (placed[best] || 0) + 1;
  }
  const cand = order.filter((t) => !seq.includes(t));
  const explore = cand.length ? cand[step % cand.length] : order[step % order.length];
  seq.splice(4, 0, explore);
  return seq;
}
const countIn = (q, t) => q.filter((x) => x === t).length;
const distinct = (q) => new Set(q).size;
function act(w, t, kind) {
  if (kind === 'swipe') w[t] = Math.max(0.2, w[t] * SIGNAL.swipe);
  if (kind === 'watch') w[t] += SIGNAL.watch;
  if (kind === 'like') w[t] += SIGNAL.like;
}
// Station 1's goals: steer a new account's feed
const STEER = [
  { need: 4, limit: 14, text: (a) => `Få ${tag(a)} att ta minst <b>4 av 10</b> platser i kön.` },
  { need: 5, limit: 14, text: (a) => `Få ${tag(a)} att ta minst <b>5 av 10</b> platser – halva flödet.` },
];
// Predict, then see: what does one action do to a topic's places in the queue?
const KIND = { swipe: '⏭ svep förbi', watch: '▶ titta klart', like: '❤ gilla' };
function makePredict(rnd, want) { // want: 'fler' | 'lika' | 'färre'
  const order = [...TIDS].sort(() => rnd() - 0.5);
  for (let tries = 0; tries < 2000; tries++) {
    const w = flat(); for (const t of TIDS) w[t] = 0.6 + rnd() * 3;
    const q = buildQueue(w, order, 0); const t = q[Math.floor(rnd() * 3)];
    const kind = want === 'färre' ? 'swipe' : ['watch', 'like', 'like', 'swipe'][Math.floor(rnd() * 4)];
    const w2 = { ...w }; act(w2, t, kind); const q2 = buildQueue(w2, order, 0);
    const d = countIn(q2, t) - countIn(q, t); const got = d > 0 ? 'fler' : d < 0 ? 'färre' : 'lika';
    if (got === want) return { w, order, t, kind, before: countIn(q, t), after: countIn(q2, t), q, q2 };
  }
  return null;
}
function steerDone(g, q) { return countIn(q, g.a) >= g.need; }

// ---------- Station 2: guess what the ranking rule shows first ----------
const RULES = [
  { id: 'r1', text: 'Poäng = ditt intresse för ämnet', f: (c, P) => P[c.t] },
  { id: 'r2', text: 'Poäng = intresse + trend', f: (c, P) => P[c.t] + c.trend },
  { id: 'r3', text: 'Poäng = intresse × 2 + trend', f: (c, P) => 2 * P[c.t] + c.trend },
  { id: 'r4', text: 'Poäng = intresse + trend − 3 om du redan sett kreatören i dag', f: (c, P) => P[c.t] + c.trend - (c.seen ? 3 : 0) },
  { id: 'r5', text: 'Poäng = intresse + trend, och en betald annons får +4', f: (c, P) => P[c.t] + c.trend + (c.ad ? 4 : 0) },
];
const RULE = Object.fromEntries(RULES.map((r) => [r.id, r]));
const how = (rid, c, P) => {
  const i = P[c.t]; const parts = rid === 'r1' ? [`${i}`] : rid === 'r3' ? [`${i} × 2`, `${c.trend}`] : [`${i}`, `${c.trend}`];
  let s = parts.join(' + '); if (rid === 'r4' && c.seen) s += ' − 3'; if (rid === 'r5' && c.ad) s += ' + 4';
  return `${s} = <b>${RULE[rid].f(c, P)}</b>`;
};
// rnd: a function returning [0,1). Returns { rid, P, cands, scores, order } with a unique winner (and a unique top 3 when rank3)
function makeRank(rid, rnd, rank3 = false) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  for (let tries = 0; tries < 500; tries++) {
    const ts = [...TIDS].sort(() => rnd() - 0.5).slice(0, 5); const P = {};
    ts.forEach((t) => { P[t] = Math.floor(rnd() * 6); });
    const ct = [...ts].sort(() => rnd() - 0.5).slice(0, 4);
    const cands = ct.map((t, i) => { const [title, who] = pick(CLIPS[t]); return { k: 'ABCD'[i], t, title, who, trend: Math.floor(rnd() * 4), seen: false, ad: false }; });
    if (rid === 'r4') { const s = [...cands].sort(() => rnd() - 0.5); s[0].seen = true; if (rnd() < 0.5) s[1].seen = true; }
    if (rid === 'r5') { const a = pick(cands); a.ad = true; a.who = '@annons_' + a.t; }
    const scores = cands.map((c) => RULE[rid].f(c, P));
    const order = [...cands.keys()].sort((a, b) => scores[b] - scores[a]);
    const top = scores[order[0]];
    if (scores.filter((s) => s === top).length > 1) continue;
    if (rank3 && new Set(order.slice(0, 4).map((i) => scores[i])).size < 4) continue;
    const maxI = Math.max(...cands.map((c) => P[c.t]));
    if (rid !== 'r1' && P[cands[order[0]].t] === maxI && rnd() < 0.75) continue; // most rounds: the most interesting is not the winner
    return { rid, P, ts, cands, scores, order };
  }
  throw new Error('no task');
}

// ---------- Station 3: two feeds about one local question ----------
// The question: should the (invented) municipality Ekbacka build a skatepark in the town park?
const POSTS = [
  { s: 'for', h: 0, who: '@ungdomsradet_ekb', x: 'Ungdomsrådet har samlat 400 namn för en skatepark. Vi vill ha en plats att vara på.', age: 1, eng: 310 },
  { s: 'for', h: 1, who: '@rullbrada99', x: 'VUXNA BESTÄMMER ALLTID ÖVER OSS. Nu räcker det!!', age: 6, eng: 2400 },
  { s: 'for', h: 0, who: '@fritid_grannby', x: 'I vår kommun blev skateparken en mötesplats. Fråga gärna oss hur det gick.', age: 7, eng: 150 },
  { s: 'for', h: 1, who: '@ekbackaung', x: 'Pinsamt att kommunen hellre bygger parkering än något för unga.', age: 9, eng: 1900 },
  { s: 'for', h: 0, who: '@skejtklubben', x: 'Skateboard är en OS-gren. Vi vill kunna träna här hemma.', age: 12, eng: 220 },
  { s: 'mot', h: 0, who: '@parkgrannen', x: 'Jag bor vid parken och oroar mig för ljud sent på kvällen.', age: 3, eng: 260 },
  { s: 'mot', h: 1, who: '@ekbacka_rasar', x: 'Skräp och oväsen – och vem ska betala när det går sönder?!', age: 5, eng: 2100 },
  { s: 'mot', h: 0, who: '@grona_ekbacka', x: 'Parken är en av få gröna platser i centrum. Kan skateparken ligga vid idrottsplatsen?', age: 8, eng: 340 },
  { s: 'mot', h: 1, who: '@40arihuset', x: 'Ingen frågade oss som bott här i 40 år. Typiskt!', age: 10, eng: 1700 },
  { s: 'mot', h: 0, who: '@fritidsgarden_fan', x: 'Kan pengarna gå till fritidsgården i stället?', age: 13, eng: 180 },
  { s: 'fakta', h: 0, who: '@ekbacka_kommun', x: 'Fritidsnämnden beslutar i mars. Två platser utreds: stadsparken och idrottsplatsen.', age: 2, eng: 90 },
  { s: 'fakta', h: 0, who: '@ekbacka_kuriren', x: 'Vi reder ut: så tycker grannarna, ungdomsrådet och politikerna om skateparken.', age: 4, eng: 120 },
  { s: 'fakta', h: 0, who: '@ekbacka_kommun', x: 'Öppet möte om skateparken på biblioteket. Alla får ställa frågor.', age: 11, eng: 60 },
  { s: 'fakta', h: 0, who: '@ekbacka_kuriren', x: 'Kostnaden i kommunens förslag: 3 miljoner kronor. Så räknade de.', age: 14, eng: 80 },
];
const STANCE = { for: '👍 För', mot: '👎 Emot', fakta: '📰 Fakta' };
const USERS = { sam: { n: 'Sam', lean: 'for' }, kim: { n: 'Kim', lean: 'mot' } };
// pers: 0–100 (how much the feed follows what you clicked before), mode: 'new' (newest first) or 'eng' (most engagement first)
function feedOf(user, pers, mode) {
  const lean = USERS[user].lean;
  const score = (p) => {
    const m = p.s === lean ? 1 : p.s === 'fakta' ? 0 : -1;
    const base = mode === 'eng' ? p.eng / 600 : (15 - p.age) / 5;
    return (pers / 100) * 4 * m + base;
  };
  return [...POSTS.keys()].sort((a, b) => score(POSTS[b]) - score(POSTS[a]) || a - b).slice(0, 5);
}
const overlap = (a, b) => a.filter((i) => b.includes(i)).length;
const countS = (f, s) => f.filter((i) => POSTS[i].s === s).length;
const countHot = (f) => f.filter((i) => POSTS[i].h).length;
const SETTASKS = [
  { id: 'same4', text: 'Ställ in så att Sam och Kim har minst <b>4 inlägg gemensamt</b>.', ok: (A, B) => overlap(A, B) >= 4,
    why: 'Låg personalisering: då får båda samma inlägg, oavsett vad de klickat på förut.' },
  { id: 'kimNoFor', text: 'Ställ in så att Kim <b>inte ser ett enda inlägg för</b> skateparken.', ok: (A, B) => countS(B, 'for') === 0,
    why: 'Hög personalisering: flödet följer det Kim klickat på förut och sorterar bort den andra sidan.' },
  { id: 'samHot3', text: 'Ställ in så att Sam ser minst <b>3 upprörda inlägg 🔥</b>.', ok: (A) => countHot(A) >= 3,
    why: 'Sortera på engagemang: arga inlägg får många kommentarer och delningar, så de hamnar högst.' },
  { id: 'fakta2', text: 'Ställ in så att <b>båda</b> ser minst <b>2 faktainlägg 📰</b>.', ok: (A, B) => countS(A, 'fakta') >= 2 && countS(B, 'fakta') >= 2,
    why: 'Nyast först och låg personalisering: då kommer kommunens och tidningens inlägg med, fast de får få gillningar.' },
  { id: 'noSame', text: 'Ställ in så att Sam och Kim <b>inte har ett enda inlägg gemensamt</b>.', ok: (A, B) => overlap(A, B) === 0,
    why: 'Hög personalisering delar upp dem helt: två personer i samma kommun ser två olika verkligheter.' },
];
const READS = [ // shown at a fixed setting; [pers, mode, question, right, wrong1, wrong2, why]
  [100, 'eng', 'Kim har bara sett sitt eget flöde. Vad tror Kim troligen om de andra i Ekbacka?', 'Att nästan alla är emot skateparken', 'Att de flesta är för', 'Att folk tycker olika', 'Kims flöde visar bara den ena sidan – och det argaste av den. Det ser ut som att alla håller med.'],
  [100, 'eng', 'Varför står de upprörda inläggen högst hos båda?', 'De får mest gillningar och kommentarer', 'De är nyast', 'Kommunen har valt dem', 'Sorterat på engagemang: det som får många reaktioner hamnar först – arga inlägg får ofta många.'],
  [0, 'new', 'Nu är personaliseringen 0 och flödet sorteras på nyast. Vad stämmer?', 'Sam och Kim ser samma inlägg', 'Sam ser bara inlägg för', 'Kim ser bara arga inlägg', 'Utan personalisering är flödet lika för alla – bara tiden avgör ordningen.'],
  [100, 'new', 'Vilken sorts inlägg försvinner först när personaliseringen höjs?', 'Den andra sidans inlägg', 'Faktainläggen', 'De nyaste inläggen', 'Inlägg från den sida du inte klickat på får minuspoäng och trycks ner först. Fakta ligger mitt emellan.'],
];
const CONCEPTS = [
  ['Vad är en filterbubbla?', 'När ett flöde väljer bort sådant du inte klickat på, så att du ser allt mindre av annat', 'När appen filtrerar bort olagligt innehåll', 'När du själv blockerar konton', 'Begreppet blev känt genom Eli Pariser 2011: algoritmen väljer åt dig, och du märker det inte.'],
  ['Vad är en ekokammare?', 'En grupp där alla håller med varandra, så att samma åsikt studsar runt och känns som sanningen', 'Ett flöde som bara visar nyheter', 'En chatt där ingen svarar', 'I en ekokammare hör man sina egna åsikter som ett eko – motargument kommer inte in.'],
  ['Skillnaden mellan filterbubbla och ekokammare?', 'Bubblan skapas av algoritmen, ekokammaren av människor som väljer att hålla ihop', 'Ingen – det är samma sak', 'Ekokammare finns bara i tv', 'De förstärker ofta varandra: du följer likasinnade, och algoritmen visar mer av dem.'],
  ['Varför vill en app visa inlägg som gör dig upprörd?', 'De får många reaktioner, och reaktioner håller kvar folk längre', 'För att de är mest sanna', 'Det är ett lagkrav', 'Engagemang mäter inte om något stämmer – bara att folk reagerar.'],
  ['Hur stora är filterbubblorna egentligen?', 'Forskare är oense – många ser mer än de tror, men mekanismen finns', 'Alla lever i helt slutna bubblor', 'Filterbubblor är en myt', 'Studier pekar åt olika håll. Klokt: veta hur det fungerar och själv söka upp andra perspektiv.'],
  ['Du vill förstå skatepark-frågan ordentligt. Vad hjälper mest?', 'Leta upp båda sidorna och en källa som reder ut fakta', 'Läsa fler inlägg i ditt eget flöde', 'Kolla vilket inlägg som har flest gillningar', 'Ditt flöde visar redan det du gillar. Du får söka upp resten själv.'],
  ['Vad betyder ”personaliserat flöde”?', 'Varje användare får en egen ordning, räknad på vad den gjort förut', 'Du väljer ordningen själv', 'Alla får samma flöde', 'Personligt = algoritmen använder din historik för att välja åt just dig.'],
  ['Sam och Kim bor i samma kommun men ser helt olika inlägg. Vad kan det leda till?', 'Att de tror att olika saker är normalt eller sant', 'Att de får bättre nyheter', 'Ingenting', 'När man ser olika verkligheter blir det svårare att prata med varandra om samma fråga.'],
  ['Vilket flöde är minst personaliserat?', 'Konton du följer, sorterat på nyast först', '”För dig”-flödet', 'Sökförslagen', 'Ett kronologiskt följer-flöde visar det de du valt lagt upp, i tidsordning – inget gissande.'],
];

// ---------- Station 4: the free app – attention, ads and data ----------
// The calculation: clips = minutes × 60 / clip length, ads = clips / every.
function makeCalc(rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  for (;;) {
    const L = pick([15, 20, 30]); const every = pick([4, 5, 6, 10]); const m = 5 * (2 + Math.floor(rnd() * 23)); // 10–120 min
    const clips = (m * 60) / L; if (clips % every) continue;
    return { L, every, m, clips, ads: clips / every };
  }
}
const INFER = [
  ['Telefonens plats är densamma varje natt.', 'Var du bor', 'Vad du heter', 'Vad du tycker om skolan', 'Där du sover är troligen hemma. Plats säger mycket, även utan adress.'],
  ['Du slutar titta 07:40 varje vardag och börjar igen 15:10.', 'När du är i skolan', 'Vilka betyg du har', 'Vad du åt till frukost', 'Ett mönster i tiden räcker för att gissa ditt schema.'],
  ['Du pausar länge på klipp med en viss sorts skor.', 'Vad du kan tänkas vilja köpa', 'Hur lång du är', 'Vem du är kär i', 'Att du stannar är en signal – även om du aldrig gillar något.'],
  ['Du följer många konton från samma ort och skola.', 'Vilken skola du går i', 'Hur mycket dina föräldrar tjänar', 'Vilken mobil du har', 'Vilka du följer säger var du hör hemma.'],
  ['Du tittar på klipp på både svenska och arabiska.', 'Vilka språk du förstår', 'Var dina föräldrar jobbar', 'Hur gammal du är', 'Språket i det du tittar klart på syns direkt i datan.'],
  ['Du är aktiv i appen mellan 00 och 02 flera nätter i veckan.', 'Att du ofta är vaken sent', 'Att du har lov', 'Att mobilen är trasig', 'Tid på dygnet är en av de enklaste sakerna för en app att se.'],
  ['Du söker på ”snabb träning” och tittar klart på kostklipp.', 'Att du är intresserad av kropp och träning – något annonsörer gärna vill veta', 'Att du är sjuk', 'Att du inte gillar mat', 'Sökord och tittartid tillsammans blir en profil som kan säljas som en målgrupp.'],
  ['Platsen är vid en ishall varje lördag morgon.', 'Vad du gör på fritiden', 'Vilket lag du håller på', 'Vem som skjutsar dig', 'Platsdata över tid avslöjar vanor och fritidsintressen.'],
  ['Du delar ofta klipp till samma tre personer.', 'Vilka som är dina närmaste vänner', 'Vad ni pratar om i skolan', 'Var vännerna bor', 'Vem du delar med visar ditt nätverk – en del av värdet för appen.'],
];
const RIGHTS = [
  ['Appen är gratis. Hur tjänar den mest pengar?', 'Den säljer plats för reklam riktad till användarna', 'Staten betalar den', 'Den tar betalt av skolor', 'Din uppmärksamhet är det som säljs: ju längre du stannar, desto fler annonser.'],
  ['Varför vill appen att du stannar så länge som möjligt?', 'Mer tid ger fler annonser och mer data om dig', 'För att du ska bli bättre på mobilen', 'Det kostar mindre el', 'Tid i appen = annonsvisningar + signaler som gör nästa annons träffsäkrare.'],
  ['Hur gammal måste du vara i Sverige för att själv säga ja till att en app använder dina personuppgifter (när appen bygger på samtycke)?', '13 år', '10 år', '18 år', 'Dataskyddsförordningen (GDPR) låter länderna välja mellan 13 och 16. Sverige valde 13.'],
  ['Vad har du rätt till enligt dataskyddsförordningen (GDPR)?', 'Att få veta vilka uppgifter ett företag har om dig', 'Att få pengar för din data', 'Att se andras data', 'Det kallas registerutdrag: du kan begära en kopia av det som sparats om dig.'],
  ['Vilken myndighet i Sverige granskar att företag följer dataskyddsreglerna?', 'IMY – Integritetsskyddsmyndigheten', 'Skolverket', 'Konsumentverket', 'IMY tar emot klagomål och kan ge företag sanktionsavgifter.'],
  ['Vad säger EU:s regler (DSA) om reklam till minderåriga på plattformar?', 'Den får inte bygga på en profil av personuppgifterna', 'Den är helt förbjuden', 'Det finns inga regler', 'Plattformar får visa reklam, men inte profilerad reklam när de vet att användaren är minderårig.'],
  ['Vad är ”riktad reklam”?', 'Reklam som väljs ut efter vad appen vet om dig', 'Reklam som pekar med en pil', 'Reklam bara på tv', 'Appens profil på dig avgör vilken annons du får – det gör varje visning mer värd.'],
];

// ---------- Station 5: take control ----------
const TOOLS = {
  nope: { n: '🚫 Inte intresserad', d: 'av ämnet på skärmen' },
  search: { n: '🔍 Sök', d: 'aktivt efter ett ämne' },
  reset: { n: '🧹 Rensa historiken', d: 'börja om från noll' },
  follow: { n: '📋 Följer-flödet', d: 'bara konton du följer, nyast först' },
};
function tool(w, kind, t) {
  if (kind === 'nope') w[t] = Math.max(0.1, w[t] * 0.5);
  if (kind === 'search') w[t] += 1.5;
  if (kind === 'reset') for (const k of TIDS) w[k] = 1;
}
const narrowStart = (a, b) => { const w = flat(); w[a] = 5; w[b] = 2.5; return w; };
const topOf = (q) => { const c = {}; q.forEach((t) => { c[t] = (c[t] || 0) + 1; }); return Object.keys(c).sort((x, y) => c[y] - c[x]); };
const MISSIONS = [
  { id: 'away', tools: ['nope', 'search', 'reset'], limit: 2, text: (a) => `Ditt flöde är fullt av ${tag(a)}. Få ner det till <b>högst 1 plats</b> av 10.`,
    ok: (q, m, g) => countIn(q, g.a) <= 1, how: 'Ett tryck på 🧹 Rensa historiken räcker – eller 🚫 två gånger.' },
  { id: 'wide', tools: ['nope', 'search'], limit: 2, text: () => 'Få in <b>minst 6 olika ämnen</b> i kön – utan att rensa (du vill behålla det du gillar).',
    ok: (q) => distinct(q) >= 6, how: '🚫 på det största ämnet gör plats för andra, och 🔍 lyfter fram nya.' },
  { id: 'make', tools: ['nope', 'search', 'reset'], limit: 2, text: (a, b, c) => `Gör ${tag(c)} till <b>det största ämnet</b> i kön.`,
    ok: (q, m, g) => countIn(q, g.c) > Math.max(...TIDS.filter((t) => t !== g.c).map((t) => countIn(q, t))), how: 'Rensa först (🧹), sök sedan (🔍) – eller 🚫 det största och 🔍 det nya.' },
  { id: 'beat', tools: ['nope', 'search'], limit: 2, text: (a, b) => `Få ${tag(b)} att ta <b>fler platser än</b> ${tag(a)} – utan att rensa.`,
    ok: (q, m, g) => countIn(q, g.b) > countIn(q, g.a), how: '🚫 på det största ämnet sänker det. Ett 🔍 på det andra lyfter det.' },
  { id: 'friends', tools: ['nope', 'search', 'reset', 'follow'], limit: 1, text: () => 'Du vill se <b>vad de du följer har lagt upp</b>, i tidsordning – inte vad appen gissar.',
    ok: (q, m) => m === 'follow', how: '📋 Följer-flödet visar bara konton du valt, nyast först.' },
  { id: 'keep', tools: ['nope', 'search'], limit: 3, kluring: true, text: (a) => `Kluring: behåll ${tag(a)} som <b>största ämne</b>, men få in <b>minst 5 olika ämnen</b>.`,
    ok: (q, m, g) => topOf(q)[0] === g.a && countIn(q, g.a) > Math.max(...TIDS.filter((t) => t !== g.a).map((t) => countIn(q, t))) && distinct(q) >= 5,
    how: 'Rensa inte och tryck inte 🚫 på favoriten: sök (🔍) efter två nya ämnen i stället.' },
];
const FOLLOWING = [
  ['@kompis_lo', 'Bild från fotbollsträningen', '12 min'], ['@kusin_ali', 'Nytt hopprep-rekord!', '40 min'], ['@klass8b', 'Glöm inte utflykten i morgon', '1 tim'],
  ['@kompis_lo', 'Vår katt i snön', '3 tim'], ['@morfar_bengt', 'Fångade en gädda', '5 tim'],
];

// ---------- The final quiz: [question, right, wrong ×3, why] ----------
const QUIZ = [
  ['Vad är en algoritm i ett flöde?', 'En regel som räknar ut vad du ska se härnäst', 'En person som väljer klipp åt dig', 'En sorts reklam', 'En algoritm är en serie steg – här: räkna poäng och sortera.'],
  ['Vilken signal räknas oftast starkt i kortvideoappar?', 'Om du tittar klart på klippet', 'Hur snabbt din mobil är', 'Vilken färg skalet har', 'Plattformar har själva berättat att tittartid och att titta klart är viktiga signaler.'],
  ['Du sveper förbi alla klipp om mat utan att gilla eller skriva något. Märker appen det?', 'Ja – att du sveper förbi är också en signal', 'Nej, bara gillningar räknas', 'Bara om du blockerar', 'Det du inte gör syns också: kort tittartid sänker ämnet.'],
  ['Varför smalnar ett flöde ofta av?', 'Det du tittar på får fler platser, och då tittar du mer på det', 'Appen får slut på klipp', 'Telefonen blir full', 'En förstärkande loop: mer av X → du tittar på X → ännu mer av X.'],
  ['Varför testar algoritmen ibland något helt nytt i ditt flöde?', 'För att se om du gillar något den inte vet om än', 'Av misstag', 'För att du ska tröttna', 'Utforskning: utan nya prov skulle algoritmen aldrig lära sig något nytt om dig.'],
  ['Vad är en filterbubbla?', 'När algoritmen väljer bort det du inte brukar klicka på', 'Ett skydd mot virus', 'En chattgrupp', 'Du ser mindre av andra perspektiv – utan att ha valt det själv.'],
  ['Två personer söker samma sak men får olika resultat. Varför kan det bli så?', 'Resultaten anpassas efter vad var och en gjort förut', 'Den ena har fel på mobilen', 'Det är slumpen, alltid', 'Personalisering använder historik, plats och mer.'],
  ['Hur tjänar en gratis app pengar?', 'Annonsörer betalar för att nå användarnas uppmärksamhet', 'Den tjänar inga pengar', 'Användarna betalar via skatten', 'Om tjänsten är gratis är det din tid och data som är varan.'],
  ['Ett klipp är 20 sekunder och var 5:e klipp är en annons. Hur många annonser ser du på 10 minuter?', '6', '10', '30', '10 min = 600 s → 600 / 20 = 30 klipp → 30 / 5 = 6 annonser.'],
  ['Vilken knapp säger tydligast till algoritmen att du vill se mindre av något?', '”Inte intresserad”', 'Gilla', 'Titta klart', '”Inte intresserad” är en direkt signal. Att titta klart – även på något du ogillar – räknas som intresse.'],
  ['Du blir arg på ett klipp och skriver en lång kommentar. Vad tror algoritmen?', 'Att klippet engagerar dig – du får troligen mer sådant', 'Att du vill se mindre av det', 'Ingenting, kommentarer räknas inte', 'Engagemang är engagemang, även när det är ilska.'],
  ['Vad gör ”Rensa historiken” (eller ”återställ flödet”) i många appar?', 'Algoritmen börjar om och glömmer det du gjort', 'Den raderar ditt konto', 'Den tar bort alla du följer', 'Flödet blir brett igen – och börjar sedan lära sig från början.'],
  ['Vilket flöde är kronologiskt?', 'Konton du följer, nyast först', '”För dig”', 'Trendande', 'Kronologiskt = i tidsordning. Inget poängsystem gissar åt dig.'],
  ['Vad kan appen lista ut av att din mobil är på samma plats varje natt?', 'Var du bor', 'Vad du heter', 'Vilka betyg du har', 'Platsdata över tid avslöjar hem, skola och vanor.'],
  ['Vilken rättighet har du enligt GDPR?', 'Att få ut en kopia av uppgifterna om dig', 'Att få betalt för dina klick', 'Att se andras profiler', 'Ett registerutdrag kan du begära av företag som behandlar dina uppgifter.'],
  ['En regel ger poäng = intresse × 2 + trend. Klipp A: intresse 3, trend 0. Klipp B: intresse 1, trend 3. Vilket visas först?', 'A (6 poäng mot 5)', 'B (5 poäng mot 4)', 'Lika', 'A: 3 × 2 + 0 = 6. B: 1 × 2 + 3 = 5. Intresset väger dubbelt.'],
  ['Varför kan en betald annons hamna först i flödet?', 'Den får extra poäng för att någon betalat', 'Den är alltid bäst', 'Den är nyast', 'Annonser märks med ”Annons” eller ”Sponsrat” – kolla efter ordet.'],
  ['Vad betyder engagemang i ett flöde?', 'Reaktioner: gillningar, kommentarer, delningar, tittartid', 'Hur sant något är', 'Hur många som följer dig', 'Engagemang mäter reaktioner, inte kvalitet.'],
  ['Vad är en ekokammare?', 'En grupp där alla håller med varandra och åsikterna studsar runt', 'Ett rum utan wifi', 'En sorts filter i kameran', 'Människor väljer den – algoritmen kan förstärka den.'],
  ['Vad är ett bra sätt att få ett bredare flöde?', 'Söka upp och titta på nya ämnen, och trycka ”Inte intresserad” på det du fått nog av', 'Titta klart på allt', 'Gilla allt du ser', 'Algoritmen lär sig av signaler – ge den andra signaler.'],
  ['Får plattformar i EU visa profilerad reklam till någon de vet är minderårig?', 'Nej, enligt EU:s DSA', 'Ja, alltid', 'Bara på helger', 'Reklam får finnas, men inte reklam som bygger på en profil av en minderårigs personuppgifter.'],
  ['Algoritmen vet inte vad du TYCKER – vad vet den?', 'Vad du GÖR: tittar, sveper, gillar, söker', 'Allt du tänker', 'Ingenting', 'Den drar slutsatser av beteende. Ibland blir de fel – du stannade kanske bara för att du blev chockad.'],
  ['Varför är det svårt för någon utanför att granska en algoritm?', 'Företagen visar sällan exakt hur den räknar', 'Algoritmer är hemliga enligt lag', 'De ändras aldrig', 'Reglerna är företagens egna och ändras ofta. Därför behövs granskning och regler som DSA.'],
  ['I Sverige: från vilken ålder får du själv säga ja till att en app behandlar dina uppgifter (när den bygger på samtycke)?', '13 år', '15 år', '18 år', 'GDPR låter länderna välja 13–16. Sverige valde 13.'],
];
