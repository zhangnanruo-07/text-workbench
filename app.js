'use strict';

/* =====================================================================
 * 文本分析工作台
 * 纯前端实现：分词 → 停用词过滤 → 统计 → 词频/词云 → TF-IDF → 情感
 * 所有计算都在浏览器本地完成，不依赖后端、不联网。
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * 1. 词典资源
 * ------------------------------------------------------------------- */

// 中文停用词（可在代码中自行增删）
const STOP_ZH = new Set((
  '的 了 和 是 在 也 就 都 而 及 与 着 或 一个 没有 我们 你们 他们 她们 它们 这 那 ' +
  '这些 那些 之 其 为 以 于 上 下 不 很 到 说 要 去 你 我 他 她 它 们 个 中 对 等 被 把 ' +
  '让 从 但 并 如果 因为 所以 可以 已经 还 又 再 只 更 最 会 能 这样 那样 一些 什么 ' +
  '怎么 这个 那个 自己 现在 以及 关于 由于 然后 其中 一种 上述 同时 此外 因此 不过 ' +
  '而且 或者 不是 就是 还是 只是 也是 都是 时候 表示 认为 目前 主要 方面 情况 进行 ' +
  '通过 包括 成为 作为 需要 应该 必须 可能 具有 有关 相关 使得 从而 因而 于是 例如 ' +
  '比如 等等 一 二 三 四 五 六 七 八 九 十 两 个 些 每 各 该 此 等 者 所 由 向 给 跟 同'
).split(/\s+/).filter(Boolean));

// 英文停用词
const STOP_EN = new Set((
  'a an the and or but if then than that this these those of to in on at by for with from ' +
  'as is are was were be been being it its it\'s they them their theirs we our ours you your ' +
  'yours he she his her him hers i me my mine not no nor so such can could would should may ' +
  'might must will shall do does did done doing have has had having about into over under ' +
  'again further once here there when where why how all any both each few more most other ' +
  'some only own same too very just now also however while because during before after above ' +
  'below between out up down off who whom which what whose whether per via etc'
).split(/\s+/).filter(Boolean));

// 正面情感词
const POS_WORDS = new Set((
  '好 优秀 优质 成功 提升 提高 增长 增加 改善 改进 完善 加强 促进 推动 发展 繁荣 稳定 安全 ' +
  '保护 支持 鼓励 希望 信心 满意 喜欢 美好 美丽 丰富 重要 关键 有效 高效 积极 乐观 优势 ' +
  '机遇 突破 创新 进步 领先 卓越 出色 精彩 顺利 便捷 方便 快速 温暖 幸福 快乐 开心 值得 ' +
  '认可 肯定 信任 可靠 稳健 兴旺 和谐 友好 合作 共赢 收获 成果 成就 奖励 荣誉 称赞 表扬 ' +
  '感谢 推荐 回升 恢复 受益 福音 惊喜 高明 稳妥 强大 坚强 坚定 勇敢 热情 真诚 善良 负责 ' +
  '严谨 规范 清晰 透明 公平 公正 合理 科学 可行 实用 好用 易用 便利 优惠 补贴 惠及 惠农 ' +
  '宝贵 珍贵 稀有 独特 鲜明 优美 舒适 安心 放心 省心 显著 扎实 有序 平稳 顺畅 活力 ' +
  'good great excellent outstanding remarkable impressive wonderful brilliant superb perfect ' +
  'beautiful lovely pleasant delightful enjoyable happy glad pleased satisfied satisfied delight ' +
  'delighted joyful cheerful hopeful optimistic confident proud grateful thankful love loved ' +
  'loving like liked enjoy enjoyed admire admire appreciate appreciated praise recommend ' +
  'recommended prefer favorite favourite best better fine nice success successful succeed ' +
  'achieved achievement accomplish accomplished progress improve improved improvement benefit ' +
  'beneficial advantage strength opportunity hope promising positive effective efficient ' +
  'helpful useful valuable important significant meaningful clear obvious simple easy convenient ' +
  'comfortable safe secure stable reliable trustworthy honest fair just equal free peaceful ' +
  'calm quiet warm friendly kind generous gentle caring sincere loyal brave courageous strong ' +
  'powerful healthy wealthy rich prosperous thriving growing growth increase rise gain win won ' +
  'victory reward honor honour award celebrate celebrated famous respected popular well wisely ' +
  'smoothly properly correctly accurately successfully happily gladly truly indeed innovative ' +
  'creative inspiring inspired motivated engaging interesting fascinating exciting amazing ' +
  'extraordinary exceptional superior advanced modern clean fresh bright clever smart talent ' +
  'talented skillful skillful brilliant graceful elegant vivid lively thoughtful honest sincere'
).split(/\s+/).filter(Boolean));

// 负面情感词
const NEG_WORDS = new Set((
  '坏 差 失败 下降 减少 降低 恶化 严重 危险 风险 危机 损失 亏损 衰退 萎缩 困难 问题 矛盾 ' +
  '冲突 争议 批评 质疑 抗议 反对 拒绝 违规 违法 犯罪 腐败 失信 欺骗 虚假 谣言 事故 灾害 ' +
  '灾难 伤亡 死亡 污染 破坏 损害 侵犯 侵权 处罚 罚款 警告 担忧 担心 忧虑 恐慌 悲观 消极 ' +
  '负面 劣势 威胁 挑战 压力 负担 沉重 落后 混乱 低效 无效 延误 拖延 缺乏 短缺 不足 削弱 ' +
  '削减 下跌 下滑 崩溃 破产 失业 贫困 贫穷 痛苦 悲伤 愤怒 不满 抱怨 投诉 谴责 抵制 暴力 ' +
  '紧张 尴尬 遗憾 失望 绝望 麻烦 困扰 隐患 漏洞 故障 制约 阻碍 限制 干扰 骚扰 歧视 不公 ' +
  'bad worse worst terrible awful horrible dreadful poor poorest fail failed failing failure ' +
  'lose lost loss losing decline decreased decrease drop dropped fall falling fell cut reduce ' +
  'reduced damage damaged destroy destroyed destruction harm harmful hurt injured injury ' +
  'attack attacked threaten threatened threat danger dangerous risky crisis disaster accident ' +
  'emergency problem problems issue issues trouble difficult difficulty hard tough challenging ' +
  'struggle struggled stress stressful pressure burden worry worried anxious anxiety fear ' +
  'afraid scared frightened terrified panic shock shocked upset angry anger furious mad hate ' +
  'hated dislike disgusting annoying annoyed boring bored tired exhausted weak weakness slow ' +
  'slower late delayed delay wrong mistake error errors bug bugs broken break broke collapse ' +
  'collapsed crash crashed bankrupt unemployment unemployed poverty hungry sick illness disease ' +
  'pain painful suffering sad sadness unhappy depressed depression disappointed disappointing ' +
  'disappointment regret sorry shame guilty blame complain complaint complaints criticize ' +
  'criticized criticism protest protested conflict dispute argue argument fight fighting ' +
  'violence violent war kill killed killing death dead died corrupt corruption cheat cheating ' +
  'lie lying fake fraud illegal crime criminal punish punishment penalty fined ban forbid ' +
  'restrict refuse refused reject rejected deny denied ignore ignored neglect abandoned waste ' +
  'pollution pollute threatens weaken damaged useless'
).split(/\s+/).filter(Boolean));

/* ---------------------------------------------------------------------
 * 2. 内置示例文本
 * ------------------------------------------------------------------- */

const SAMPLE_REVIEW = `I finished this novel on a rainy weekend and could not put it down. The story follows a young teacher who returns to her hometown and slowly rebuilds a relationship with her father, a stubborn fisherman who has never learned to say sorry. The writing is quiet and precise: there are no dramatic confrontations, only small, painful recognitions. Some readers may find the middle section slow, and the ending is perhaps too neat, but the characters feel honest and true.

What impressed me most is how the author handles silence. Whole pages pass without dialogue, and yet the tension never drops. The language is simple, almost plain, but every sentence is doing work. I would recommend this book to anyone who enjoyed her earlier collection of short stories.

The plot itself is simple: a return, a reconciliation, a quiet acceptance. What makes the book worth reading is the patience of its observation. The father repairs nets on the porch, the daughter grades papers at the kitchen table, and neither of them says the thing that matters. I found myself rereading certain paragraphs simply to hear the rhythm again.

It is not a flawless book. The secondary characters are thin, and one subplot about the family boat never quite earns its place. But these are small complaints about a novel that is honest, warm, and carefully made. If you are looking for a story that rewards slow reading, this is a good choice.`;

const SAMPLE_NEWS = `Researchers say that reading habits among university students have changed sharply over the past decade. A survey of two thousand undergraduates found that students now spend nearly four hours a day on short digital texts but less than thirty minutes on long-form reading.

Teachers warn that this shift may weaken the ability to follow complex arguments, although some scholars argue that digital reading simply develops a different set of skills. The report recommends that universities protect time for sustained reading, and that writing courses give students more practice with long academic texts.

Supporters of the new habits point out that students read more words than ever before, and that online discussion has made some kinds of writing more public and more collaborative. Critics remain worried, however, that speed is being mistaken for understanding, and that difficult books are quietly disappearing from the curriculum.`;

const SAMPLE_ZH = `语言数据分析是把文本变成证据的过程。一段文字看起来只是连续的字符，但经过分词、清洗和统计之后，它会显露出词频分布、用词偏好和情感倾向。

在中文里，分词是第一步，也是最容易出错的一步：「研究生命起源」既可以切成「研究生／命／起源」，也可以切成「研究／生命／起源」。切分方式不同，后面的词频、主题和结论都会跟着改变。因此，做文本分析的人必须先想清楚自己的语料是什么、想回答什么问题，再去选择工具。

工具只是工具，问题才是起点。一份好的分析报告，应当能够用一句话说清楚：这批文本到底告诉了我们什么。`;

/* ---------------------------------------------------------------------
 * 3. 英文词形还原
 * ------------------------------------------------------------------- */

// 常见不规则变化
const IRREGULAR = {
  children: 'child', men: 'man', women: 'woman', people: 'person', teeth: 'tooth',
  feet: 'foot', mice: 'mouse', geese: 'goose', oxen: 'ox', data: 'datum',
  was: 'be', were: 'be', is: 'be', am: 'be', are: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', having: 'have', does: 'do', did: 'do', done: 'do', doing: 'do',
  went: 'go', gone: 'go', goes: 'go', said: 'say', says: 'say', made: 'make',
  took: 'take', taken: 'take', came: 'come', saw: 'see', seen: 'see',
  knew: 'know', known: 'know', thought: 'think', brought: 'bring', bought: 'buy',
  found: 'find', gave: 'give', given: 'give', told: 'tell', became: 'become',
  left: 'leave', felt: 'feel', kept: 'keep', began: 'begin', begun: 'begin',
  wrote: 'write', written: 'write', spoke: 'speak', spoken: 'speak', ran: 'run',
  held: 'hold', stood: 'stand', heard: 'hear', meant: 'mean', met: 'meet',
  paid: 'pay', sat: 'sit', sent: 'send', grew: 'grow', grown: 'grow', lost: 'lose',
  fell: 'fall', fallen: 'fall', spent: 'spend', built: 'build', understood: 'understand',
  drew: 'draw', drawn: 'draw', broke: 'break', broken: 'break', wore: 'wear',
  worn: 'wear', chose: 'choose', chosen: 'choose', drove: 'drive', driven: 'drive',
  ate: 'eat', eaten: 'eat', sold: 'sell', won: 'win', led: 'lead', rose: 'rise',
  risen: 'rise', threw: 'throw', thrown: 'throw', caught: 'catch', fought: 'fight',
  sought: 'seek', taught: 'teach', better: 'good', best: 'good', worse: 'bad',
  worst: 'bad', further: 'far', farther: 'far',
};

// 以 s 结尾但不是复数的词，避免误还原
const KEEP_S = new Set((
  'news series species means physics mathematics economics politics lens gas bias canvas atlas ' +
  'yes always perhaps across process access unless nevertheless wilderness business witness ' +
  'conscious famous various previous serious obvious nervous dangerous religious delicious ' +
  'analysis basis crisis thesis emphasis hypothesis diagnosis campus status virus census'
).split(/\s+/).filter(Boolean));

/** 轻量规则词形还原：处理复数、第三人称单数、-ed、-ing 与常见不规则变化 */
function lemmatize(word) {
  if (!/^[a-z]+$/.test(word)) return word;      // 只处理纯英文
  if (IRREGULAR[word]) return IRREGULAR[word];
  if (word.length <= 3 || KEEP_S.has(word)) return word;

  // 复数 / 第三人称单数
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (/(sses|xes|ches|shes|zes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);

  // 过去式 / 过去分词
  if (word.endsWith('ied') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('ed') && word.length > 4) {
    let s = word.slice(0, -2);
    if (/([bdfgklmnprt])\1$/.test(s)) return s.slice(0, -1);          // stopped → stop
    if (/[^aeiouy][aeiouy][^aeiouwxy]$/.test(s) && s.length <= 5) return s + 'e'; // liked → like
    return s;
  }

  // 现在分词
  if (word.endsWith('ing') && word.length > 5) {
    const s = word.slice(0, -3);
    if (/([bdfgklmnprt])\1$/.test(s)) return s.slice(0, -1);          // running → run
    if (/[^aeiouy][aeiouy][^aeiouwxy]$/.test(s) && s.length <= 5) return s + 'e'; // making → make
    return s;
  }
  return word;
}

/* ---------------------------------------------------------------------
 * 3.1 可读性指标（Flesch Reading Ease）
 * ------------------------------------------------------------------- */

/** 估算音节数：元音组计数 + 常见词尾处理 */
function countSyllables(word) {
  const w = String(word).toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Flesch Reading Ease：分数越高越容易读 */
function fleschScore(words, sentences) {
  if (!words.length || sentences === 0) return null;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const wps = words.length / sentences;
  const spw = syllables / words.length;
  const score = 206.835 - 1.015 * wps - 84.6 * spw;
  return {
    score: Math.max(-20, Math.min(120, score)),
    grade: readabilityLabel(score),
    syllables,
  };
}

function readabilityLabel(score) {
  if (score >= 80) return '容易';
  if (score >= 70) return '较容易';
  if (score >= 60) return '标准';
  if (score >= 50) return '较难';
  if (score >= 30) return '难';
  return '很难';
}

/* ---------------------------------------------------------------------
 * 3. 基础工具
 * ------------------------------------------------------------------- */

const FONT_STACK = '"Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif';

const segmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
  ? new Intl.Segmenter('zh-Hans', { granularity: 'word' })
  : null;

const sentenceSegmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
  ? new Intl.Segmenter('zh-Hans', { granularity: 'sentence' })
  : null;

/** 粗粒度分词：优先使用浏览器内置分词器，失败时降级为双字切分 */
function rawTokens(text) {
  if (segmenter) {
    const out = [];
    for (const part of segmenter.segment(text)) {
      if (part.isWordLike) out.push(part.segment);
    }
    return out;
  }
  // 降级方案：英文按单词、中文按双字窗口切分
  const out = [];
  const re = /[A-Za-z][A-Za-z'’-]*|[\u4e00-\u9fff]+|\d+(?:\.\d+)?/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const tok = m[0];
    if (/^[\u4e00-\u9fff]+$/.test(tok) && tok.length > 2) {
      for (let i = 0; i < tok.length; i += 2) out.push(tok.slice(i, i + 2));
    } else {
      out.push(tok);
    }
  }
  return out;
}

/** 分句 */
function splitSentences(text) {
  if (sentenceSegmenter) {
    const out = [];
    for (const part of sentenceSegmenter.segment(text)) {
      const s = part.segment.trim();
      if (s) out.push(s);
    }
    return out;
  }
  return text.split(/[。！？!?；;\n]+/).map(s => s.trim()).filter(s => s.length > 0);
}

/** 归一化：英文转小写、去掉两端标点 */
function normalize(tok) {
  return String(tok)
    .toLowerCase()
    .replace(/^[^\w\u4e00-\u9fff]+/, '')
    .replace(/[^\w\u4e00-\u9fff]+$/, '');
}

/** 判断一个词是否算是「有效词」 */
function isContent(word, opts) {
  if (!word) return false;
  if (/^[\d_.]+$/.test(word)) return false;          // 纯数字/符号
  if (word.length < opts.minLen) return false;        // 过短
  if (opts.stop && (STOP_ZH.has(word) || STOP_EN.has(word))) return false;
  return true;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || lo));
const fmtInt = n => n.toLocaleString('zh-CN');

/* ---------------------------------------------------------------------
 * 4. 核心分析
 * ------------------------------------------------------------------- */

/** 情感打分：词典法，返回正面/负面词数量与极性 */
function scoreSentiment(words) {
  let pos = 0, neg = 0;
  const posHits = new Map(), negHits = new Map();
  for (const w of words) {
    if (POS_WORDS.has(w)) {
      pos += 1;
      posHits.set(w, (posHits.get(w) || 0) + 1);
    } else if (NEG_WORDS.has(w)) {
      neg += 1;
      negHits.set(w, (negHits.get(w) || 0) + 1);
    }
  }
  const total = pos + neg;
  const polarity = total === 0 ? 0 : (pos - neg) / total;
  return {
    pos, neg, polarity, total,
    posTop: [...posHits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]),
    negTop: [...negHits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]),
  };
}

/** 把长文本切成若干「文档」，用于计算 TF-IDF */
function splitDocs(text) {
  let docs = text.split(/\n+/).map(s => s.trim()).filter(s => s.length >= 12);
  if (docs.length >= 2) return docs;
  // 段落太少时按句子每 3 句合成一篇
  const sents = splitSentences(text);
  if (sents.length >= 4) {
    docs = [];
    for (let i = 0; i < sents.length; i += 3) docs.push(sents.slice(i, i + 3).join(''));
    return docs;
  }
  return [text];
}

/** TF-IDF：tf = 词频 / 篇长，idf = ln((N+1)/(df+1)) + 1 */
function computeTfidf(text, opts) {
  const docs = splitDocs(text);
  const docTokens = docs.map(d => rawTokens(d).map(normalize).filter(w => isContent(w, opts)));

  const df = new Map();
  docTokens.forEach(toks => {
    new Set(toks).forEach(w => df.set(w, (df.get(w) || 0) + 1));
  });

  const N = docTokens.length || 1;
  const overall = new Map();
  const perDoc = [];

  docTokens.forEach((toks, i) => {
    const tf = new Map();
    toks.forEach(w => tf.set(w, (tf.get(w) || 0) + 1));
    const scored = [];
    tf.forEach((count, w) => {
      const idf = Math.log((N + 1) / ((df.get(w) || 1) + 1)) + 1;
      const score = (count / Math.max(toks.length, 1)) * idf;
      scored.push([w, score]);
      overall.set(w, (overall.get(w) || 0) + score);
    });
    scored.sort((a, b) => b[1] - a[1]);
    perDoc.push({
      index: i + 1,
      preview: docs[i] ? docs[i].replace(/\s+/g, ' ').slice(0, 46) : '',
      top: scored.slice(0, 6).map(x => x[0]),
    });
  });

  const global = [...overall.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([word, score]) => ({ word, score, df: df.get(word) || 1 }));

  return { docCount: docs.length, global, perDoc };
}

/** 一次完整分析 */
function analyze(text, opts) {
  const sentences = splitSentences(text);
  const tokens = rawTokens(text).map(normalize).filter(Boolean);

  let words = tokens.filter(w => isContent(w, opts));
  if (opts.lemma) words = words.map(lemmatize);

  const freq = new Map();
  words.forEach(w => freq.set(w, (freq.get(w) || 0) + 1));

  const sorted = [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
    .map(([word, count]) => ({ word, count }));

  const chars = text.replace(/\s/g, '').length;

  // 英文相关指标：以全文英文词（含功能词）计算，便于与标准 Flesch 值对照
  const englishAll = tokens.filter(w => /^[a-z]+$/.test(w));
  const letters = englishAll.reduce((sum, w) => sum + w.length, 0);
  const longWords = englishAll.filter(w => w.length >= 7).length;
  const readability = fleschScore(englishAll, sentences.length);

  return {
    stats: {
      chars,
      words: words.length,
      types: freq.size,
      sentences: sentences.length,
      ttr: freq.size / Math.max(words.length, 1),
      avgSent: words.length / Math.max(sentences.length, 1),
      tokenCount: englishAll.length,
      avgLen: englishAll.length ? letters / englishAll.length : 0,
      longRatio: englishAll.length ? longWords / englishAll.length : 0,
      flesch: readability ? readability.score : null,
      grade: readability ? readability.grade : '—',
      syllables: readability ? readability.syllables : 0,
    },
    sorted,
    top: sorted.slice(0, opts.topN),
    cloud: sorted.slice(0, 60),
    sentiment: scoreSentiment(words),
    tfidf: computeTfidf(text, opts),
    opts,
    engine: segmenter ? 'Intl.Segmenter' : '降级正则',
  };
}

/* ---------------------------------------------------------------------
 * 5. 可视化
 * ------------------------------------------------------------------- */

/** 让画布适配高分屏 */
function prepareCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 320;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function canvasHint(ctx, w, h, text) {
  ctx.fillStyle = '#c3ccdb';
  ctx.font = '13px ' + FONT_STACK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);
}

function niceMax(value) {
  if (!(value > 0)) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = Math.pow(10, exp);
  const n = value / base;
  let m;
  if (n <= 1) m = 1;
  else if (n <= 2) m = 2;
  else if (n <= 2.5) m = 2.5;
  else if (n <= 5) m = 5;
  else m = 10;
  return m * base;
}

/** 词频柱状图 */
function drawBarChart(canvas, items) {
  const { ctx, w, h } = prepareCanvas(canvas);
  if (!items || items.length === 0) {
    canvasHint(ctx, w, h, '暂无数据，点击「开始分析」后显示词频分布');
    return;
  }

  const m = { l: 52, r: 14, t: 20, b: 58 };
  const plotW = w - m.l - m.r;
  const plotH = h - m.t - m.b;

  const maxValue = Math.max(...items.map(d => d.count));
  const top = niceMax(maxValue);

  // 网格与纵轴刻度
  ctx.strokeStyle = '#eef1f7';
  ctx.lineWidth = 1;
  ctx.font = '12px ' + FONT_STACK;
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const y = m.t + plotH - (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(m.l, y);
    ctx.lineTo(w - m.r, y);
    ctx.stroke();
    const v = (top * i) / 4;
    ctx.fillText(v >= 10 ? Math.round(v) : v.toFixed(1), m.l - 8, y);
  }

  const slot = plotW / items.length;
  const barW = Math.max(6, Math.min(38, slot * 0.62));

  items.forEach((d, i) => {
    const barH = Math.max(1, (plotH * d.count) / top);
    const x = m.l + i * slot + (slot - barW) / 2;
    const y = m.t + plotH - barH;

    const grad = ctx.createLinearGradient(0, y, 0, m.t + plotH);
    grad.addColorStop(0, i < 3 ? '#2563eb' : '#5b9bf8');
    grad.addColorStop(1, i < 3 ? '#60a5fa' : '#a8c9fb');
    ctx.fillStyle = grad;
    const r = Math.min(4, barW / 2);
    ctx.beginPath();
    ctx.moveTo(x, y + barH);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + barW - r, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
    ctx.lineTo(x + barW, y + barH);
    ctx.closePath();
    ctx.fill();

    // 数值
    if (items.length <= 30) {
      ctx.fillStyle = '#475569';
      ctx.font = '11px ' + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(d.count), x + barW / 2, y - 4);
    }

    // 词标签（旋转）
    ctx.save();
    ctx.translate(m.l + i * slot + slot / 2, m.t + plotH + 10);
    ctx.rotate(-Math.PI / 6);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i < 3 ? '#1e293b' : '#64748b';
    ctx.font = (i < 3 ? '700 ' : '') + '12px ' + FONT_STACK;
    const label = d.word.length > 10 ? d.word.slice(0, 9) + '…' : d.word;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  // 坐标轴
  ctx.strokeStyle = '#dbe2ef';
  ctx.beginPath();
  ctx.moveTo(m.l, m.t);
  ctx.lineTo(m.l, m.t + plotH);
  ctx.lineTo(w - m.r, m.t + plotH);
  ctx.stroke();
}

const CLOUD_COLORS = [
  '#2563eb', '#0ea5e9', '#14b8a6', '#16a34a', '#8b5cf6',
  '#ec4899', '#f97316', '#f59e0b', '#6366f1', '#0284c7',
];

const boxOverlap = (a, b) =>
  !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);

/** 词云（螺旋线布局 + 矩形碰撞检测） */
function drawWordCloud(canvas, items) {
  const { ctx, w, h } = prepareCanvas(canvas);
  if (!items || items.length === 0) {
    canvasHint(ctx, w, h, '暂无数据，点击「开始分析」后生成词云');
    return;
  }

  const maxV = items[0].count;
  const minV = items[items.length - 1].count;
  const maxFont = Math.min(54, Math.max(30, w / 12));
  const minFont = 13;
  const boxes = [];
  const cx = w / 2;
  const cy = h / 2;

  items.forEach((item, idx) => {
    const ratio = maxV === minV ? 1 : (item.count - minV) / (maxV - minV);
    const size = Math.round(minFont + Math.pow(ratio, 0.85) * (maxFont - minFont));
    ctx.font = '700 ' + size + 'px ' + FONT_STACK;

    const tw = ctx.measureText(item.word).width;
    const th = size * 1.15;

    let placed = false;
    for (let step = 0; step < 700 && !placed; step++) {
      const angle = step * 0.32;
      const radius = 1.15 * step;
      const px = cx + Math.cos(angle) * radius - tw / 2;
      const py = cy + Math.sin(angle) * radius - th / 2;

      if (px < 4 || py < 4 || px + tw > w - 4 || py + th > h - 4) continue;

      const box = { x: px - 3, y: py - 2, w: tw + 6, h: th + 4 };
      if (boxes.some(b => boxOverlap(b, box))) continue;

      boxes.push(box);
      ctx.fillStyle = CLOUD_COLORS[idx % CLOUD_COLORS.length];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(item.word, px, py);
      placed = true;
    }
  });
}

/* ---------------------------------------------------------------------
 * 6. 渲染
 * ------------------------------------------------------------------- */

const $ = id => document.getElementById(id);

const el = {
  input: $('input'),
  charHint: $('charHint'),
  status: $('status'),
  stats: $('stats'),
  sentiment: $('sentiment'),
  barChart: $('barChart'),
  wordCloud: $('wordCloud'),
  barHint: $('barHint'),
  cloudHint: $('cloudHint'),
  kwHint: $('kwHint'),
  kwGlobal: $('kwGlobal'),
  kwDocs: $('kwDocs'),
  freqTable: $('freqTable'),
  btnCsv: $('btnCsv'),
  btnJson: $('btnJson'),
};

let lastResult = null;

function setStatus(msg, kind) {
  el.status.textContent = msg;
  el.status.className = 'status' + (kind ? ' ' + kind : '');
}

function renderStats(s) {
  const cards = [
    { k: '字符数（不含空白）', v: fmtInt(s.chars) },
    { k: '有效词数', v: fmtInt(s.words), brand: true },
    { k: '词种数', v: fmtInt(s.types) },
    { k: '词汇丰富度 TTR', v: s.ttr.toFixed(3) },
    { k: '句子数', v: fmtInt(s.sentences) },
    { k: '平均句长', v: s.avgSent.toFixed(1), unit: '词/句' },
    { k: '平均词长', v: s.avgLen.toFixed(2), unit: '字母/词' },
    {
      k: '可读性 Flesch',
      v: s.flesch === null ? '—' : s.flesch.toFixed(1),
      unit: s.flesch === null ? '' : s.grade,
    },
  ];
  el.stats.innerHTML = cards.map(c => `
    <div class="stat">
      <div class="k">${c.k}</div>
      <div class="v${c.brand ? ' brand' : ''}">${c.v}${c.unit ? `<small>${c.unit}</small>` : ''}</div>
    </div>`).join('');
}

function renderSentiment(sen) {
  const total = sen.pos + sen.neg;
  let tag = '<span class="sent-tag neu">中性 · 情感倾向不明显</span>';
  if (sen.polarity > 0.15) tag = `<span class="sent-tag pos">正面 · 极性 ${sen.polarity.toFixed(2)}</span>`;
  else if (sen.polarity < -0.15) tag = `<span class="sent-tag neg">负面 · 极性 ${sen.polarity.toFixed(2)}</span>`;
  else if (total > 0) tag = `<span class="sent-tag neu">中性 · 极性 ${sen.polarity.toFixed(2)}</span>`;

  const posPct = total ? (sen.pos / total) * 100 : 50;

  el.sentiment.innerHTML = `
    <div class="sent-head">
      <span class="sent-title">情感倾向（词典法）</span>
      ${tag}
    </div>
    <div class="sent-bar">
      <div class="fill" style="width:${posPct}%;background:linear-gradient(90deg,#34d399,#16a34a)"></div>
      <div class="fill" style="left:${posPct}%;width:${100 - posPct}%;background:linear-gradient(90deg,#f87171,#ef4444)"></div>
      <div class="mid"></div>
    </div>
    <div class="sent-meta">
      <span><span class="dot pos"></span>正面词 ${sen.pos} 个（${total ? Math.round(posPct) : 0}%）</span>
      <span><span class="dot neg"></span>负面词 ${sen.neg} 个（${total ? Math.round(100 - posPct) : 0}%）</span>
      <span>命中情感词共 ${total} 个</span>
    </div>
    <div class="sent-words">
      <b>正面示例：</b>${sen.posTop.length ? sen.posTop.join('、') : '—'}
      <br />
      <b>负面示例：</b>${sen.negTop.length ? sen.negTop.join('、') : '—'}
    </div>`;
}

function renderKeywords(kw) {
  el.kwHint.textContent = `共 ${kw.docCount} 个文档片段`;
  el.kwGlobal.innerHTML = kw.global.map(k =>
    `<span class="chip">${escapeHtml(k.word)}<span>${k.score.toFixed(3)}</span></span>`
  ).join('') || '<span class="hint">暂无关键词</span>';

  el.kwDocs.innerHTML = kw.perDoc.map(d => `
    <div class="doc-item">
      <div class="idx">${d.index}</div>
      <div class="txt">${escapeHtml(d.preview)}…<br /><em>${d.top.map(escapeHtml).join(' · ') || '—'}</em></div>
    </div>`).join('');
}

function renderTable(list) {
  const body = el.freqTable.querySelector('tbody');
  if (!list.length) {
    body.innerHTML = '<tr class="empty-row"><td colspan="5">暂无数据</td></tr>';
    return;
  }
  const max = list[0].count;
  body.innerHTML = list.map((d, i) => {
    const pct = (d.count / (lastResult ? lastResult.result.stats.words : 1)) * 100;
    return `<tr>
      <td class="num">${i + 1}</td>
      <td class="word">${escapeHtml(d.word)}</td>
      <td class="num">${d.count}</td>
      <td class="num">${pct.toFixed(2)}%</td>
      <td><div class="mini-bar"><i style="width:${Math.max(4, (d.count / max) * 100)}%"></i></div></td>
    </tr>`;
  }).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* ---------------------------------------------------------------------
 * 7. 导出
 * ------------------------------------------------------------------- */

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function exportCsv() {
  if (!lastResult) return;
  const { result } = lastResult;
  const rows = [['排名', '词语', '频次', '占比']];
  result.sorted.forEach((d, i) => {
    rows.push([i + 1, d.word, d.count, (d.count / result.stats.words * 100).toFixed(2) + '%']);
  });
  const csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  download('词频统计.csv', csv, 'text/csv;charset=utf-8');
}

function exportJson() {
  if (!lastResult) return;
  const { result } = lastResult;
  const payload = {
    generatedAt: new Date().toLocaleString('zh-CN'),
    engine: result.engine,
    options: result.opts,
    statistics: result.stats,
    readability: {
      flesch: result.stats.flesch === null ? null : Number(result.stats.flesch.toFixed(2)),
      level: result.stats.grade,
      averageWordLength: Number(result.stats.avgLen.toFixed(3)),
      longWordRatio: Number(result.stats.longRatio.toFixed(4)),
      syllables: result.stats.syllables,
    },
    sentiment: {
      positive: result.sentiment.pos,
      negative: result.sentiment.neg,
      polarity: Number(result.sentiment.polarity.toFixed(4)),
      positiveWords: result.sentiment.posTop,
      negativeWords: result.sentiment.negTop,
    },
    topWords: result.top,
    tfidfKeywords: result.tfidf.global.map(k => ({
      word: k.word, score: Number(k.score.toFixed(4)), documentFrequency: k.df,
    })),
  };
  download('分析结果.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
}

/* ---------------------------------------------------------------------
 * 8. 主流程与事件
 * ------------------------------------------------------------------- */

function readOptions() {
  return {
    stop: $('optStop').checked,
    lemma: $('optLemma').checked,
    topN: clamp($('optTopN').value, 5, 50),
    minLen: clamp($('optMinLen').value, 1, 4),
  };
}

async function runAnalysis() {
  const text = el.input.value.trim();
  if (!text) {
    setStatus('请先输入文本，或点击右上角「示例：中文」载入示例文本。', 'err');
    el.input.focus();
    return;
  }

  const btn = $('btnAnalyze');
  btn.disabled = true;
  setStatus('正在分析……');
  // 让浏览器先刷新一次界面，再执行计算
  await new Promise(r => setTimeout(r, 16));

  const t0 = performance.now();
  try {
    const opts = readOptions();
    const result = analyze(text, opts);
    lastResult = { result };
    const ms = Math.max(1, Math.round(performance.now() - t0));

    renderStats(result.stats);
    renderSentiment(result.sentiment);
    drawBarChart(el.barChart, result.top);
    drawWordCloud(el.wordCloud, result.cloud);
    renderKeywords(result.tfidf);
    renderTable(result.sorted.slice(0, 40));

    el.barHint.textContent = `Top ${result.top.length} · 最高频：${result.top[0] ? result.top[0].word : '—'}`;
    el.cloudHint.textContent = `取前 ${result.cloud.length} 个词`;
    el.btnCsv.disabled = false;
    el.btnJson.disabled = false;

    setStatus(
      `分析完成：有效词 ${fmtInt(result.stats.words)} 个，词种 ${fmtInt(result.stats.types)} 个，` +
      `切分为 ${fmtInt(result.stats.sentences)} 句` +
      (result.stats.flesch === null ? '' : `，可读性 ${result.stats.flesch.toFixed(1)}（${result.stats.grade}）`) +
      `，用时 ${ms} ms。分词引擎：${result.engine}。`, 'ok');
  } catch (err) {
    console.error(err);
    setStatus('分析失败：' + (err && err.message ? err.message : String(err)), 'err');
  } finally {
    btn.disabled = false;
  }
}

function loadSample(text) {
  el.input.value = text;
  updateCharHint();
  runAnalysis();
}

function updateCharHint() {
  const n = el.input.value.replace(/\s/g, '').length;
  el.charHint.textContent = fmtInt(n) + ' 字';
}

function clearAll() {
  el.input.value = '';
  updateCharHint();
  lastResult = null;
  el.stats.innerHTML = '';
  el.sentiment.innerHTML = '';
  el.kwGlobal.innerHTML = '';
  el.kwDocs.innerHTML = '';
  el.freqTable.querySelector('tbody').innerHTML =
    '<tr class="empty-row"><td colspan="5">暂无数据</td></tr>';
  el.barHint.textContent = '';
  el.cloudHint.textContent = '';
  el.kwHint.textContent = '';
  el.btnCsv.disabled = true;
  el.btnJson.disabled = true;
  drawBarChart(el.barChart, []);
  drawWordCloud(el.wordCloud, []);
  setStatus('已清空。粘贴文本后点击「开始分析」。');
  el.input.focus();
}

// 事件绑定
$('btnAnalyze').addEventListener('click', runAnalysis);
$('btnSampleReview').addEventListener('click', () => loadSample(SAMPLE_REVIEW));
$('btnSampleNews').addEventListener('click', () => loadSample(SAMPLE_NEWS));
$('btnSampleZh').addEventListener('click', () => loadSample(SAMPLE_ZH));
$('btnClear').addEventListener('click', clearAll);
el.btnCsv.addEventListener('click', exportCsv);
el.btnJson.addEventListener('click', exportJson);

el.input.addEventListener('input', updateCharHint);
el.input.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runAnalysis();
  }
});

$('fileInput').addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    el.input.value = String(reader.result || '');
    updateCharHint();
    setStatus(`已导入「${file.name}」（${fmtInt(el.input.value.length)} 字符）。`, 'ok');
    runAnalysis();
  };
  reader.onerror = () => setStatus('文件读取失败，请确认文件为 UTF-8 编码的纯文本。', 'err');
  reader.readAsText(file, 'utf-8');
  e.target.value = '';
});

// 窗口尺寸变化时重绘（防抖）
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (lastResult) {
      drawBarChart(el.barChart, lastResult.result.top);
      drawWordCloud(el.wordCloud, lastResult.result.cloud);
    } else {
      drawBarChart(el.barChart, []);
      drawWordCloud(el.wordCloud, []);
    }
  }, 160);
});

// 初始状态
(function init() {
  updateCharHint();
  drawBarChart(el.barChart, []);
  drawWordCloud(el.wordCloud, []);
  console.log('[文本分析工作台] 就绪，分词引擎：' + (segmenter ? 'Intl.Segmenter' : '降级正则'));
})();
