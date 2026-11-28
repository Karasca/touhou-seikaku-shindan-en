// 東方キャラ性格診断 — 設問・採点・マッチングのロジック(ブラウザと Node の両方で動く)
(function (root) {
  'use strict';

  // 8軸。前半4つが MBTI の基本軸、後半4つが 16タイプを細分化するサブ軸。
  // スコアは -1〜+1。正が pos 側、負が neg 側。
  const AXES = [
    { key: 'ei', main: true, pos: 'E', neg: 'I', posLabel: 'Extroverted', negLabel: 'Introverted', posDesc: 'I feel energized when I\'m surrounded by people', negDesc: 'I recharge when I\'m alone' },
    { key: 'sn', main: true, pos: 'N', neg: 'S', posLabel: 'Intuition', negLabel: 'Sensation', posDesc: 'Chasing Fantasies and Flashes of Inspiration', negDesc: 'Valuing reality and a sense of reality' },
    { key: 'tf', main: true, pos: 'T', neg: 'F', posLabel: 'Reflection', negLabel: 'Relationships', posDesc: 'Decide based on logic and reasoning', negDesc: 'Decide based on feelings and emotions' },
    { key: 'jp', main: true, pos: 'J', neg: 'P', posLabel: 'Planning', negLabel: 'On a Whim', posDesc: 'Prefers structure and discipline', negDesc: 'Embraces spontaneity and freedom' },
    { key: 'at', main: false, posLabel: 'Composed', negLabel: 'Sensitive', posDesc: 'Confident and unflappable', negDesc: 'Meticulous and prone to worrying' },
    { key: 'hs', main: false, posLabel: 'Scheming', negLabel: 'Upfront', posDesc: 'Master of the art of negotiation', negDesc: 'Straightforward and genuine' },
    { key: 'ag', main: false, posLabel: 'Belligirent', negLabel: 'Agreeable', posDesc: 'Stand up to them with determination', negDesc: 'Avoids conflict and is gentle' },
    { key: 'mt', main: false, posLabel: 'Mature', negLabel: 'Innocent', posDesc: 'Calm and mature', negDesc: 'Innocent and Curious' },
  ];

  // dir: +1 なら「そう思う」が pos 側、-1 なら neg 側に加点
  // 文は小学生でも読めるように、漢字には {漢字|よみ} の形でふりがなを付けてある(画面側で <ruby> にする)
  const QUESTIONS = [
    { axis: 'ei', dir: +1, text: 'Whenever I hear there\'s a party at a shrine, I feel like going even if I haven\'t been invited.' },
    { axis: 'sn', dir: +1, text: 'I like to imagine "what if..." scenarios.' },
    { axis: 'tf', dir: +1, text: 'When a friend confides in me about a problem, before I even say, “I understand,” I find myself thinking about what they should do.' },
    { axis: 'jp', dir: +1, text: 'I can\'t relax unless I make plans in advance.' },
    { axis: 'at', dir: +1, text: 'I\'m generally confident in my abilities and my thoughts.' },
    { axis: 'ei', dir: -1, text: 'If I don\'t have some quiet time to myself, I get completely exhausted.' },
    { axis: 'sn', dir: -1, text: 'I prefer practical knowledge I can use right away to stories that might not be useful.' },
    { axis: 'tf', dir: -1, text: 'Even if something is true, if it might hurt the other person, I\'ll either rephrase it or keep it to myself.' },
    { axis: 'jp', dir: -1, text: 'When it comes to homework or commitments, I\'m the type who doesn\'t really get serious until the last minute.' },
    { axis: 'hs', dir: +1, text: 'I think it\'s only natural to hide your true feelings or play games when it comes to achieving your goals.' },
    { axis: 'ei', dir: +1, text: 'I tend to strike up a conversation easily, even with people I\'m meeting for the first time.' },
    { axis: 'sn', dir: +1, text: 'I\'m more interested in the overall meaning and "why things turn out that way" than in the details.' },
    { axis: 'tf', dir: +1, text: 'When making a decision, I prioritize whether it “makes sense” over how I feel.' },
    { axis: 'jp', dir: +1, text: 'The area around my desk and my room are usually tidy.' },
    { axis: 'ag', dir: +1, text: 'When someone challenges me to a contest, I can\'t help but accept the challenge.' },
    { axis: 'ei', dir: -1, text: 'I find it more relaxing to have a quiet, in-depth conversation with a small group of people than to be in a large, noisy crowd.' },
    { axis: 'sn', dir: -1, text: 'Rather than trying new methods, I trust the tried-and-true methods of the past.' },
    { axis: 'tf', dir: -1, text: 'When I see someone in trouble, I can\'t just walk away, regardless of whether it\'s in my best interest or not.' },
    { axis: 'jp', dir: -1, text: 'It\'s actually fun to change my plans depending on how I feel that day.' },
    { axis: 'mt', dir: +1, text: 'People around me often tell me, “You\'re so calm” or “You seem so mature.”' },
    { axis: 'ei', dir: +1, text: 'I\'d rather sort out my thoughts by talking them through with someone than just keeping them to myself.' },
    { axis: 'sn', dir: +1, text: 'I\'m really drawn to a world that feels like it\'s on the other side of a barrier, a world no one has ever seen before.' },
    { axis: 'tf', dir: +1, text: 'When I realize during a conversation that what the other person is saying doesn\'t make sense, I can\'t help but want to say something.' },
    { axis: 'jp', dir: +1, text: 'Even if it\'s a bit of a hassle, I want to make sure I follow the rules and keep my promises.' },
    { axis: 'at', dir: -1, text: 'I tend to dwell on my failures and the things people have said to me long after the fact.' },
    { axis: 'hs', dir: -1, text: 'Whatever I\'m thinking shows immediately on my face or in my attitude.' },
    { axis: 'ag', dir: -1, text: 'If it\'s going to lead to an argument, I\'d rather give in and smooth things over.' },
    { axis: 'mt', dir: -1, text: 'Whenever I find something that looks interesting, I get completely absorbed in it without thinking about what comes next.' },
    { axis: 'ei', dir: -1, text: 'On my days off, I like nothing better than to stay in my room or at the library.' },
    { axis: 'sn', dir: -1, text: 'Rather than talking about distant dreams, I\'d rather enjoy the meal and tea right in front of me, as well as the seasonal scenery.' },
    { axis: 'tf', dir: -1, text: 'Above all, it\'s important that the atmosphere and everyone\'s mood are relaxed and pleasant.' },
    { axis: 'jp', dir: -1, text: 'Even when I have things to do, if I find something that looks interesting, I end up getting sidetracked by it.' },
    { axis: 'at', dir: +1, text: 'Even when something unexpected happens, I usually don\'t panic.' },
    { axis: 'hs', dir: +1, text: 'I\'m pretty good at teasing people and talking my way out of things.' },
    { axis: 'ag', dir: +1, text: 'If I don\'t agree with something, I\'ll speak up clearly, no matter who I\'m talking to.' },
    { axis: 'mt', dir: +1, text: 'I often end up taking care of younger kids.' },
  ];
  // {漢字|よみ} を外した素の文(コピー用や読み上げ用)
  const plainText = s => String(s).replace(/\{([^|{}]+)\|[^}]*\}/g, '$1');

  const CHOICES = [
    { value: 2, label: 'I agree' },
    { value: 1, label: 'I somewhat agree' },
    { value: 0, label: 'I don\'t know' },
    { value: -1, label: 'I somewhat don\'t agree' },
    { value: -2, label: 'I don\'t agree' },
  ];

  // 16タイプの呼び名(本診断オリジナル)と気質グループ
  const TYPES = {
    INTJ: { name: '孤高の策謀家', group: 'NT', blurb: 'The type who sees far into the future, maps out a plan on their own, and quietly puts it into action' },
    INTP: { name: '探究する書斎派', group: 'NT', blurb: 'Their greatest joy is getting to the bottom of whatever they want to know. The type who lives in a world of logic and knowledge.' },
    ENTJ: { name: '堂々たる統率者', group: 'NT', blurb: 'The type who sets big goals and moves things forward, shaping them into reality.' },
    ENTP: { name: '型破りの仕掛け人', group: 'NT', blurb: 'The type who challenges conventions with curiosity and clever arguments, often becoming the spark for change.' },
    INFJ: { name: '静かな導き手', group: 'NF', blurb: 'The type who thinks deeply about people and the future, guiding with conviction and support.' },
    INFP: { name: '夢見る幻想家', group: 'NF', blurb: 'The type who values their inner world and emotions, being sensitive and imaginative.' },
    ENFJ: { name: '慈愛の旗振り役', group: 'NF', blurb: 'The type who speaks of ideals and draws people in, leading them toward a better direction.' },
    ENFP: { name: '天真爛漫な自由人', group: 'NF', blurb: 'The type who jumps from idea to idea with excitement and curiosity, bringing energy to those around them.' },
    ISTJ: { name: '実直な番人', group: 'SJ', blurb: 'A reliable person who sticks to their duties and follows the rules, quietly and reliably getting the job done.' },
    ISFJ: { name: '献身的な支え手', group: 'SJ', blurb: 'The type of person who quietly goes out of their way to take care of the people and places that matter most to them.' },
    ESTJ: { name: '規律の仕切り役', group: 'SJ', blurb: 'The type who draws clear lines between right and wrong and manages things in a practical way.' },
    ESFJ: { name: '世話焼きの人気者', group: 'SJ', blurb: 'They\'re sociable and caring, the kind of person who\'s at the center of the group and keeps the atmosphere warm.' },
    ISTP: { name: '一匹狼の職人', group: 'SP', blurb: 'A cool, down-to-earth type who doesn\'t follow the crowd but relies on his own skills and instincts.' },
    ISFP: { name: '気ままな風流人', group: 'SP', blurb: 'The type who values their own pace and what they like, being gentle and sensory.' },
    ESTP: { name: '豪快な勝負師', group: 'SP', blurb: 'The type who acts before thinking, enjoying competition and excitement.' },
    ESFP: { name: '宴の主役', group: 'SP', blurb: 'The type who fully enjoys the moment, bringing brightness and energy to the atmosphere.' },
  };
  const TYPE_ORDER = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
  const GROUPS = {
    NT: { name: 'The Strategists', note: 'Intuition × Thinking' },
    NF: { name: 'The Ideal Ones', note: 'Intuition × Emotion' },
    SJ: { name: 'The Order Ones', note: 'Intuition × Planning' },
    SP: { name: 'The Free Ones', note: 'Sensations × Spontaneity' },
  };

  // 回答(設問順に -2〜+2、未回答は null)→ 8軸スコア(-1〜+1)
  function score(answers) {
    const sum = {}, cnt = {};
    AXES.forEach(a => { sum[a.key] = 0; cnt[a.key] = 0; });
    QUESTIONS.forEach((q, i) => {
      const v = answers[i];
      cnt[q.axis] += 1;
      if (typeof v === 'number') sum[q.axis] += v * q.dir;
    });
    return AXES.map(a => sum[a.key] / (cnt[a.key] * 2));
  }

  // MBTI 4文字(E/I, S/N, T/F, J/P の順)。0 のときは neg 側の文字になるので、
  // 表示用には match() が返すキャラ側のタイプを使う。
  function typeOf(vec) {
    return (vec[0] > 0 ? 'E' : 'I') + (vec[1] > 0 ? 'N' : 'S') + (vec[2] > 0 ? 'T' : 'F') + (vec[3] > 0 ? 'J' : 'P');
  }

  function distance(u, c) {
    let d = 0;
    for (let i = 0; i < 8; i++) { const x = u[i] - c[i]; d += x * x; }
    return d;
  }
  // 距離 → 一致度(%)。8軸すべて正反対(差2)で 0%。
  function similarity(d) {
    return Math.round(100 * (1 - Math.sqrt(d / 32)));
  }

  // 人の回答は「ややそう思う」が多く、キャラの値より穏やかに出る(回答ベクトルの長さは 1.4 ほど、キャラは 1.8 ほど)。
  // そのまま距離を取ると、同じタイプの中で値の穏やかなキャラが誰にとってもいちばん近くなってしまう
  // (公開初日はマエリベリーが INFP の 65%、ルナチャイルドが INTP の 69% を取った)。
  // そこで、回答ベクトルの向きは変えずに、長さだけキャラの平均まで伸ばしてから比べる。v1.1.0 から。
  let meanLenCache = null;
  function meanLen(chars) {
    if (!meanLenCache || meanLenCache.n !== chars.length) {
      const sum = chars.reduce((a, c) => a + Math.sqrt(c.v.reduce((x, y) => x + y * y, 0)), 0);
      meanLenCache = { n: chars.length, len: sum / chars.length };
    }
    return meanLenCache.len;
  }
  function stretch(userVec, chars) {
    const len = Math.sqrt(userVec.reduce((a, x) => a + x * x, 0));
    if (!len) return userVec.slice();
    const k = meanLen(chars) / len;
    return userVec.map(x => x * k);
  }

  // まず基本4軸の向きで 16タイプを決め(ちょうど 0 の軸はどちらも可)、
  // そのタイプに属するキャラの中から、8軸の距離がいちばん近いキャラを選ぶ(距離は伸ばした回答ベクトルで取る)。
  function match(userVec, chars) {
    const u = stretch(userVec, chars);
    const fits = c => {
      for (let i = 0; i < 4; i++) {
        if (userVec[i] === 0) continue;
        if ((userVec[i] > 0) !== (c.v[i] > 0)) return false;
      }
      return true;
    };
    let pool = chars.filter(fits);
    let relaxed = false;
    if (!pool.length) { pool = chars.slice(); relaxed = true; }
    const ranked = pool
      .map(c => ({ c, d: distance(u, c.v) }))
      .sort((a, b) => a.d - b.d || (a.c.id < b.c.id ? -1 : 1));
    const best = ranked[0].c;
    const sameType = chars
      .filter(c => c.mbti === best.mbti && c.id !== best.id)
      .map(c => ({ c, d: distance(u, c.v) }))
      .sort((a, b) => a.d - b.d);
    const others = chars
      .filter(c => c.mbti !== best.mbti)
      .map(c => ({ c, d: distance(u, c.v) }))
      .sort((a, b) => a.d - b.d);
    return { best, d: ranked[0].d, type: best.mbti, relaxed, sameType, others, u };
  }


  // 同じタイプの中で表示上の一致度(%)が同じ候補が複数いるときは、
  // 回答内容から決まる固定の1人を選ぶ。同じ回答なら必ず同じキャラになる。
  // v1.1.1 では 5 ポイント以内を「僅差」として散らしたが、仲間欄に自分より高い%のキャラが見えて
  // 「なぜ選ばれない?」になったので、v1.1.2 で同率(0 ポイント差)のときだけに戻した。
  const SPREAD_MARGIN = 0;
  function answerHash(vec) {
    let h = 2166136261;
    for (const x of vec) { h ^= Math.round((x + 1) * 1000); h = Math.imul(h, 16777619) >>> 0; }
    return h / 4294967296;
  }
  function spread(result, userVec, margin = SPREAD_MARGIN) {
    const top = similarity(result.d);
    const cands = [{ c: result.best, d: result.d }, ...result.sameType].filter(x => top - similarity(x.d) <= margin);
    if (cands.length < 2) return { ...result, spread: 1 };
    const pick = cands[Math.floor(answerHash(userVec) * cands.length)];
    const sameType = [{ c: result.best, d: result.d }, ...result.sameType].filter(x => x.c.id !== pick.c.id);
    return { ...result, best: pick.c, d: pick.d, sameType, spread: cands.length };
  }
  // ---------- ドパガキモード ----------
  // 36問は多いという人向けに、5問だけで無理やり決める。基本4軸は1問ずつ、サブ軸は4つのうち1つを1問。
  // どの5問にするかは seed から毎回ランダムに選ぶ。答えなかった軸と「どちらでもない」だった軸は
  // サイコロで決めるので、当たらなくても文句は言えない。
  const QUICK_COUNT = 5;

  // seed から決まる疑似乱数(同じ seed なら同じ列を返す。結果ページを開き直しても同じ結果になるように)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // seed → 今回の5問(QUESTIONS の添字)。基本4軸から1問ずつ、サブ4軸のうち1軸から1問
  function quickPick(seed) {
    const r = rng(seed ^ 0x5bd1e995);
    const pickFrom = axis => {
      const idx = QUESTIONS.map((q, i) => (q.axis === axis ? i : -1)).filter(i => i >= 0);
      return idx[Math.floor(r() * idx.length)];
    };
    const picks = AXES.filter(a => a.main).map(a => pickFrom(a.key));
    const subs = AXES.filter(a => !a.main);
    picks.push(pickFrom(subs[Math.floor(r() * subs.length)].key));
    return picks;
  }

  // 5問の回答(quickPick(seed) の順に -2〜+2)と seed → { vec: 8軸スコア, dice: サイコロで決めた軸の番号 }
  function quickScore(answers5, seed) {
    const r = rng(seed);
    const vec = AXES.map(() => 0);
    quickPick(seed).forEach((qi, k) => {
      const q = QUESTIONS[qi];
      const v = answers5[k];
      const i = AXES.findIndex(a => a.key === q.axis);
      vec[i] = (typeof v === 'number' ? v * q.dir : 0) / 2;
    });
    const dice = [];
    AXES.forEach((a, i) => {
      if (vec[i] !== 0) return;
      vec[i] = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 3)) / 3;
      dice.push(i);
    });
    return { vec, dice };
  }

  // ---------- 相性 ----------
  // 直観/感覚だけ同じで、ほかの7軸は反対の相手を「足りないところを補い合う相性」とみなす
  function partnerVec(u) { return u.map((v, i) => (i === 1 ? v : -v)); }
  // 相性のいい順に並べたキャラ(exclude は結果に出たキャラなど外したい id)
  function compat(userVec, chars, exclude) {
    const p = partnerVec(stretch(userVec, chars));
    return chars
      .filter(c => c.id !== exclude)
      .map(c => ({ c, d: distance(p, c.v) }))
      .sort((a, b) => a.d - b.d || (a.c.id < b.c.id ? -1 : 1));
  }

  const api = { AXES, QUESTIONS, CHOICES, TYPES, TYPE_ORDER, GROUPS, QUICK_COUNT, quickPick, plainText, score, quickScore, typeOf, distance, similarity, stretch, match, spread, SPREAD_MARGIN, partnerVec, compat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TohoLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
