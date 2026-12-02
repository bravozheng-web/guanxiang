/* ============================================================
   四柱八字排盘引擎  v1.0
   数据：1900-2100 节气时刻表（分钟级）、农历月表（由 data.js 提供）
   说明：纯前端、无依赖；data.js 需先于本文件加载
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------------- 0. 基础常量 ---------------- */
  var GAN = '甲乙丙丁戊己庚辛壬癸';
  var ZHI = '子丑寅卯辰巳午未申酉戌亥';
  var GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  var ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
  var GAN_YIN_YANG = [1, -1, 1, -1, 1, -1, 1, -1, 1, -1]; // 1 阳 -1 阴
  var WX_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
  var WX_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };    // 我克

  var ZHI_HIDE = {
    子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
    辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
    申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲']
  };
  var HIDE_W = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.28, 0.12] };

  var NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
    '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
    '覆灯火', '天河水', '大驿土', '钗鉏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];

  var CHANG_SHENG = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  // 各天干长生所在地支
  var CS_START = { 甲: 11, 乙: 6, 丙: 2, 丁: 9, 戊: 2, 己: 9, 庚: 5, 辛: 0, 壬: 8, 癸: 3 };

  var SHI_SHEN = {
    same: ['比肩', '劫财'], out: ['食神', '伤官'], wealth: ['偏财', '正财'],
    officer: ['七杀', '正官'], seal: ['偏印', '正印']
  };

  /* ---------------- 1. 内联数据解码 ---------------- */
  var __D = (root.BAZI_DATA || {});
  var TERMS_B36 = __D.terms;
  var LUNAR_B36 = __D.lunar;
  var LUNAR_ANCHOR = __D.anchor;
  var B36 = '0123456789abcdefghijklmnopqrstuvwxyz';

  function b36val(ch) { return B36.indexOf(ch); }

  // 节气：每年 12 个“节”，首个为绝对分钟值，之后为差分（3 位 base36）
  var JIE_NAMES = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];
  var JIE_ZHI = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]; // 对应月支：丑寅卯…

  var JIE = (function () {
    var out = [], i = 0, p = 0;
    var s = TERMS_B36;
    // 从头读连续数字作为首值
    var j = 0;
    while (j < s.length && s.charCodeAt(j) <= 57) j++;
    var first = parseInt(s.slice(0, j), 10);
    out.push(first); p = first; i = j;
    while (i < s.length) {
      var d = b36val(s[i]) * 1296 + b36val(s[i + 1]) * 36 + b36val(s[i + 2]);
      p += d; out.push(p); i += 3;
    }
    var arr = [];
    for (var k = 0; k < out.length; k++) {
      var year = 1900 + Math.floor(k / 12), idx = k % 12;
      arr.push({ t: out[k], year: year, idx: idx, name: JIE_NAMES[idx], zhi: JIE_ZHI[idx] });
    }
    return arr;
  })();

  /* ---------------- 2. 时间工具 ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // 公历日期 → 儒略日序数（整数，用于日柱与农历换算）
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
      - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromJdn(n) {
    var a = n + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return {
      d: e - Math.floor((153 * m + 2) / 5) + 1,
      m: m + 3 - 12 * Math.floor(m / 10),
      y: 100 * b + d - 4800 + Math.floor(m / 10)
    };
  }

  // 常规公历（北京时）→ 分钟数（相对 1970-01-01 00:00 +08）
  function toMin(y, m, d, h, mi) {
    return Math.floor(Date.UTC(y, m - 1, d, h, mi) / 60000);
  }
  function fromMin(t) {
    var dt = new Date(t * 60000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: dt.getUTCHours(), mi: dt.getUTCMinutes() };
  }

  // 均时差（分钟）
  function eqTime(y, m, d) {
    var start = Date.UTC(y, 0, 1), cur = Date.UTC(y, m - 1, d);
    var N = Math.floor((cur - start) / 86400000) + 1;
    var B = 2 * Math.PI * (N - 81) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }

  /* ---------------- 3. 农历 ---------------- */
  var LUNAR_YEARS = (function () {
    var arr = [], start = LUNAR_ANCHOR;
    for (var y = 0; y < 201; y++) {
      var seg = LUNAR_B36.substr(y * 7, 7);
      var delta = b36val(seg[0]) * 36 + b36val(seg[1]);
      start += delta;
      var leap = b36val(seg[2]);
      var mask = b36val(seg[3]) * 1296 + b36val(seg[4]) * 36 + b36val(seg[5]);
      var leapLen = leap ? b36val(seg[6]) : 0;
      var months = [], i = 0;
      for (var m = 1; m <= 12; m++) {
        months.push({ m: m, leap: false, days: (mask >> i) & 1 ? 30 : 29 }); i++;
        if (leap === m) { months.push({ m: m, leap: true, days: leapLen }); i++; }
      }
      var total = months.reduce(function (s, x) { return s + x.days; }, 0);
      arr.push({ y: 1900 + y, leap: leap, months: months, start: start, len: total });
    }
    return arr;
  })();

  function lunarYearOf(dn) {
    for (var i = LUNAR_YEARS.length - 1; i >= 0; i--) {
      if (dn >= LUNAR_YEARS[i].start) return LUNAR_YEARS[i];
    }
    return LUNAR_YEARS[0];
  }

  var MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var DAY_CN = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

  // 公历 → 农历
  function solarToLunar(y, m, d) {
    var dn = jdn(y, m, d), ly = lunarYearOf(dn), off = dn - ly.start, acc = 0, res = null;
    for (var i = 0; i < ly.months.length; i++) {
      var mo = ly.months[i];
      if (off < acc + mo.days) { res = { y: ly.y, m: mo.m, d: off - acc + 1, leap: mo.leap }; break; }
      acc += mo.days;
    }
    if (!res) { var last = ly.months[ly.months.length - 1]; res = { y: ly.y, m: last.m, d: last.days, leap: last.leap }; }
    return res;
  }

  // 农历 → 公历
  function lunarToSolar(y, m, d, isLeap) {
    var ly = LUNAR_YEARS[y - 1900];
    if (!ly) return null;
    var acc = 0;
    for (var i = 0; i < ly.months.length; i++) {
      var mo = ly.months[i];
      if (mo.m === m && !!mo.leap === !!isLeap) {
        if (d > mo.days) return null;
        return fromJdn(ly.start + acc + d - 1);
      }
      acc += mo.days;
    }
    return null;
  }

  function lunarDayName(d) { return DAY_CN[d - 1] || ('初' + d); }
  function lunarMonthName(m, leap) { return (leap ? '闰' : '') + MONTH_CN[m - 1] + '月'; }
  function lunarText(l) { return (l.leap ? '闰' : '') + MONTH_CN[l.m - 1] + '月' + lunarDayName(l.d); }

  /* ---------------- 4. 干支与十神 ---------------- */
  function ganzhiByIndex(i) { return GAN[i % 10] + ZHI[i % 12]; }
  function gzIndex(g, z) {
    for (var i = 0; i < 60; i++) if (i % 10 === GAN.indexOf(g) && i % 12 === ZHI.indexOf(z)) return i;
    return 0;
  }
  function nayinOf(g, z) { return NAYIN[Math.floor(gzIndex(g, z) / 2)]; }

  function shiShen(dayGan, other) {
    var dg = GAN.indexOf(dayGan), og = GAN.indexOf(other);
    var dw = GAN_WX[dg], ow = GAN_WX[og];
    var sameYY = GAN_YIN_YANG[dg] === GAN_YIN_YANG[og];
    if (dw === ow) return sameYY ? '比肩' : '劫财';
    if (WX_SHENG[dw] === ow) return sameYY ? '食神' : '伤官';
    if (WX_KE[dw] === ow) return sameYY ? '偏财' : '正财';
    if (WX_KE[ow] === dw) return sameYY ? '七杀' : '正官';
    if (WX_SHENG[ow] === dw) return sameYY ? '偏印' : '正印';
    return '';
  }

  function changSheng(gan, zhi) {
    var start = CS_START[gan], zi = ZHI.indexOf(zhi);
    var step = GAN_YIN_YANG[GAN.indexOf(gan)] === 1 ? (zi - start + 12) % 12 : (start - zi + 12) % 12;
    return CHANG_SHENG[step];
  }

  function kongWang(g, z) {
    var i = gzIndex(g, z), xunStartZhi = (i - i % 10) % 12;
    var a = (xunStartZhi + 10) % 12, b = (xunStartZhi + 11) % 12;
    return ZHI[a] + ZHI[b];
  }

  /* ---------------- 5. 节令查找 ---------------- */
  function findJie(t) { // 返回不晚于 t 的最后一个节
    var lo = 0, hi = JIE.length - 1, ans = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (JIE[mid].t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return ans;
  }

  /* ---------------- 6. 排盘主函数 ---------------- */
  function buildChart(input) {
    var y = input.y, m = input.m, d = input.d, h = input.h, mi = input.mi || 0;
    var gender = input.gender === '女' ? '女' : '男';

    // 农历转公历
    if (input.calendar === 'lunar') {
      var s = lunarToSolar(y, m, d, input.leap);
      if (!s) return { error: '农历日期不存在，请检查是否填了不存在的闰月或日期' };
      y = s.y; m = s.m; d = s.d;
    }

    var lon = (typeof input.lon === 'number') ? input.lon : 120;
    var useTST = input.useTST !== false;

    var baseMin = toMin(y, m, d, h, mi);
    var lonOffset = (lon - 120) * 4;
    var eot = eqTime(y, m, d);
    var tstOffset = useTST ? lonOffset + eot : 0;
    var chartMin = baseMin + Math.round(tstOffset);
    var ct = fromMin(chartMin);

    // 年柱：以立春为界
    var liChun = null, nextLiChun = null;
    for (var i = 0; i < JIE.length; i++) {
      if (JIE[i].name === '立春') {
        if (JIE[i].year === ct.y) liChun = JIE[i];
        if (JIE[i].year === ct.y + 1) { nextLiChun = JIE[i]; break; }
      }
    }
    var yearForPillar = chartMin < liChun.t ? ct.y - 1 : ct.y;
    var yearGZIndex = ((yearForPillar - 4) % 60 + 60) % 60;
    var yearGan = GAN[yearGZIndex % 10], yearZhi = ZHI[yearGZIndex % 12];

    // 月柱：以节为界
    var ji = findJie(chartMin);
    var jie = JIE[ji];
    var monthZhiIdx = jie.zhi;
    var monthOffset = (monthZhiIdx - 2 + 12) % 12;       // 寅 = 0
    var yGanIdx = GAN.indexOf(yearGan);
    var monthGan = GAN[((yGanIdx % 5) * 2 + 2 + monthOffset) % 10];
    var monthZhi = ZHI[monthZhiIdx];

    // 日柱
    var ziRule = input.ziRule === '0' ? '0' : '23'; // 23=子初换日（默认） 0=子正换日
    var baseDayNum = jdn(ct.y, ct.m, ct.d);
    var dayNum = baseDayNum;
    if (ziRule === '23' && ct.h >= 23) dayNum += 1;
    var dayGZIndex = ((dayNum + 49) % 60 + 60) % 60;
    var dayGan = GAN[dayGZIndex % 10], dayZhi = ZHI[dayGZIndex % 12];

    // 时柱（晚子时用次日日干起时，两种换日法一致）
    var hourZhiIdx = Math.floor(((ct.h + 1) % 24) / 2);
    var hourZhi = ZHI[hourZhiIdx];
    var hourBaseGan = dayGan;
    if (ct.h >= 23) {
      var nextIdx = ((baseDayNum + 1 + 49) % 60 + 60) % 60;
      hourBaseGan = GAN[nextIdx % 10];
    }
    var hourGan = GAN[((GAN.indexOf(hourBaseGan) % 5) * 2 + hourZhiIdx) % 10];

    var pillarsRaw = [
      { name: '年柱', gan: yearGan, zhi: yearZhi, tag: '祖上 · 童年' },
      { name: '月柱', gan: monthGan, zhi: monthZhi, tag: '父母 · 事业' },
      { name: '日柱', gan: dayGan, zhi: dayZhi, tag: '自身 · 配偶' },
      { name: '时柱', gan: hourGan, zhi: hourZhi, tag: '子女 · 晚年' }
    ];

    var pillars = pillarsRaw.map(function (p) {
      var hide = ZHI_HIDE[p.zhi];
      var ws = HIDE_W[hide.length];
      return {
        name: p.name, tag: p.tag, gan: p.gan, zhi: p.zhi, gz: p.gan + p.zhi,
        ganSS: p.name === '日柱' ? '日主' : shiShen(dayGan, p.gan),
        hide: hide.map(function (g, k) { return { gan: g, ss: shiShen(dayGan, g), w: ws[k] }; }),
        nayin: nayinOf(p.gan, p.zhi),
        cs: changSheng(dayGan, p.zhi),
        zizuo: changSheng(p.gan, p.zhi),
        kong: kongWang(p.gan, p.zhi),
        ganWx: GAN_WX[GAN.indexOf(p.gan)],
        zhiWx: ZHI_WX[ZHI.indexOf(p.zhi)]
      };
    });

    /* ---- 五行力量 ---- */
    var STEM_W = [0.85, 1.15, 1.0, 0.85];
    var BRANCH_W = [0.9, 1.9, 1.25, 0.9];
    var score = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    pillars.forEach(function (p, k) {
      score[GAN_WX[GAN.indexOf(p.gan)]] += STEM_W[k];
      var hide = ZHI_HIDE[p.zhi], ws = HIDE_W[hide.length];
      hide.forEach(function (g, j) {
        score[GAN_WX[GAN.indexOf(g)]] += BRANCH_W[k] * ws[j];
      });
    });
    var totalScore = 0;
    for (var w in score) totalScore += score[w];
    var pct = {};
    for (var w2 in score) pct[w2] = score[w2] / totalScore;

    var dw = GAN_WX[GAN.indexOf(dayGan)];
    var sameWx = dw;
    var sealWx = null;
    for (var k in WX_SHENG) if (WX_SHENG[k] === dw) sealWx = k; // 生我
    var support = score[sameWx] + score[sealWx];
    var supportRatio = support / totalScore;

    // 月令加权校正
    var monthWx = ZHI_WX[monthZhiIdx];
    if (monthWx === sameWx || monthWx === sealWx) supportRatio += 0.045; else supportRatio -= 0.03;
    supportRatio = Math.max(0.02, Math.min(0.98, supportRatio));

    var level, levelDesc;
    if (supportRatio >= 0.62) { level = '极旺'; levelDesc = '日主气势很足，主观能动性强，宜泄宜克。'; }
    else if (supportRatio >= 0.50) { level = '偏旺'; levelDesc = '日主有力，能担财官，宜适当泄秀或任事。'; }
    else if (supportRatio >= 0.42) { level = '中和'; levelDesc = '日主不弱不强，五行相对均衡，随运而变。'; }
    else if (supportRatio >= 0.30) { level = '偏弱'; levelDesc = '日主根气不足，宜得生扶，忌再耗泄。'; }
    else { level = '极弱'; levelDesc = '日主孤立少助，宜印比生扶，忌财官重压。'; }

    // 喜用
    var xi = [], ji = [];
    if (supportRatio >= 0.50) {
      xi = [WX_SHENG[dw], WX_KE[dw]];
      if (WX_KE[WX_KE[dw]] !== undefined) xi.push(WX_KE[WX_KE[dw]]); // 克我者（官杀）
      ji = [dw, sealWx];
    } else {
      xi = [sealWx, dw];
      ji = [WX_SHENG[dw], WX_KE[dw]];
    }
    // 调候补充
    var tiaohou = null;
    if (monthZhiIdx === 0 || monthZhiIdx === 11 || monthZhiIdx === 1) tiaohou = '冬月生人，喜见火暖局';
    if (monthZhiIdx === 5 || monthZhiIdx === 6 || monthZhiIdx === 4) tiaohou = '夏月生人，喜见水润局';

    /* ---- 格局 ---- */
    var monthHide = ZHI_HIDE[monthZhi];
    var visible = [yearGan, monthGan, hourGan];
    var pattern = { name: '', note: '' };
    var mainQi = monthHide[0];
    var mainSS = shiShen(dayGan, mainQi);
    var tou = visible.indexOf(mainQi) >= 0;
    if (mainSS === '比肩' || mainSS === '劫财') {
      pattern.name = mainSS === '比肩' ? '建禄格' : '月劫格';
    } else {
      pattern.name = mainSS + '格';
    }
    pattern.note = tou ? '月令本气透干，格局清纯，力量集中。' : '月令本气未透，格局取象偏弱，需运助方显。';
    if (!tou) {
      for (var q = 1; q < monthHide.length; q++) {
        if (visible.indexOf(monthHide[q]) >= 0) {
          pattern.name = shiShen(dayGan, monthHide[q]) + '格';
          pattern.note = '月令中余气透干，格局以透出者论。';
          break;
        }
      }
    }

    /* ---- 十神统计 ---- */
    var ssCount = {};
    pillars.forEach(function (p) {
      if (p.name !== '日柱') ssCount[p.ganSS] = (ssCount[p.ganSS] || 0) + 1;
      p.hide.forEach(function (x) { ssCount[x.ss] = (ssCount[x.ss] || 0) + 0.6; });
    });
    var ssSorted = Object.keys(ssCount).sort(function (a, b) { return ssCount[b] - ssCount[a]; });

    /* ---- 神煞 ---- */
    var shensha = [];
    function addSS(name, where, note) { shensha.push({ name: name, where: where, note: note || '' }); }
    var TIANYI = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '巳卯', 癸: '巳卯', 辛: '午寅' };
    var WENCHANG = { 甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
    var LUSHEN = { 甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳', 丁: '午', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
    var YANGREN = { 甲: '卯', 乙: '寅', 丙: '午', 戊: '午', 丁: '巳', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };
    var JINYU = { 甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' };
    var GUOYIN = { 甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑', 己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申' };
    var TAOHUA = { 申: '酉', 子: '酉', 辰: '酉', 寅: '卯', 午: '卯', 戌: '卯', 巳: '午', 酉: '午', 丑: '午', 亥: '子', 卯: '子', 未: '子' };
    var YIMA = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
    var HUAGAI = { 申: '辰', 子: '辰', 辰: '辰', 寅: '戌', 午: '戌', 戌: '戌', 巳: '丑', 酉: '丑', 丑: '丑', 亥: '未', 卯: '未', 未: '未' };
    var JIANGXING = { 申: '子', 子: '子', 辰: '子', 寅: '午', 午: '午', 戌: '午', 巳: '酉', 酉: '酉', 丑: '酉', 亥: '卯', 卯: '卯', 未: '卯' };
    var HONGLUAN = { 子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌', 午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰' };
    var GUCHEN = { 亥: '寅', 子: '寅', 丑: '寅', 寅: '巳', 卯: '巳', 辰: '巳', 巳: '申', 午: '申', 未: '申', 申: '亥', 酉: '亥', 戌: '亥' };
    var GUASU = { 亥: '戌', 子: '戌', 丑: '戌', 寅: '丑', 卯: '丑', 辰: '丑', 巳: '辰', 午: '辰', 未: '辰', 申: '未', 酉: '未', 戌: '未' };
    var YUEDE = { 寅: '丙', 午: '丙', 戌: '丙', 申: '壬', 子: '壬', 辰: '壬', 亥: '甲', 卯: '甲', 未: '甲', 巳: '庚', 酉: '庚', 丑: '庚' };

    var zhis = pillars.map(function (p) { return p.zhi; });
    var allGan = pillars.map(function (p) { return p.gan; });
    function hits(map, key) {
      var v = map[key]; if (!v) return [];
      var out = [];
      for (var i = 0; i < v.length; i++) if (zhis.indexOf(v[i]) >= 0) out.push(v[i]);
      return out;
    }
    var ty = hits(TIANYI, dayGan); if (ty.length) addSS('天乙贵人', ty.join('、'), '逢凶化吉之星，主有贵人相助，遇难有人搭手。');
    var wc = hits(WENCHANG, dayGan); if (wc.length) addSS('文昌贵人', wc.join('、'), '主聪颖好学，利考试文书、研究创作。');
    var ls = hits(LUSHEN, dayGan); if (ls.length) addSS('禄神', ls.join('、'), '主衣食有靠，自身根基稳，宜自立谋生。');
    var yr = hits(YANGREN, dayGan); if (yr.length) addSS('羊刃', yr.join('、'), '性刚果决，执行力强；过旺则易急躁冲动。');
    var jy = hits(JINYU, dayGan); if (jy.length) addSS('金舆', jy.join('、'), '主车马宅第之利，生活品味佳。');
    var gy = hits(GUOYIN, dayGan); if (gy.length) addSS('国印贵人', gy.join('、'), '主掌印掌权，利公职、管理、体制内发展。');
    var th = TAOHUA[yearZhi]; if (zhis.indexOf(th) >= 0) addSS('桃花', th, '主异性缘与才艺，人缘好，宜守分寸。');
    var ym = YIMA[yearZhi]; if (zhis.indexOf(ym) >= 0) addSS('驿马', ym, '主奔波变动、出行迁移，宜动中求财。');
    var hg = HUAGAI[yearZhi]; if (zhis.indexOf(hg) >= 0) addSS('华盖', hg, '主孤高清雅，喜玄学艺术，宜专业深耕。');
    var jx = JIANGXING[yearZhi]; if (zhis.indexOf(jx) >= 0) addSS('将星', jx, '主领导统御之才，能担责任。');
    var hl = HONGLUAN[yearZhi]; if (zhis.indexOf(hl) >= 0) addSS('红鸾', hl, '主婚恋喜事，感情机会多。');
    var tx = ZHI[(ZHI.indexOf(hl) + 6) % 12]; if (zhis.indexOf(tx) >= 0) addSS('天喜', tx, '主喜庆之事，人缘和顺。');
    var gc = GUCHEN[yearZhi]; if (zhis.indexOf(gc) >= 0) addSS('孤辰', gc, '性喜独处，独立性强，注意人际经营。');
    var gs = GUASU[yearZhi]; if (zhis.indexOf(gs) >= 0) addSS('寡宿', gs, '内心自守，重精神世界，宜主动表达。');
    var yd = YUEDE[monthZhi]; if (yd && allGan.indexOf(yd) >= 0) addSS('月德贵人', yd, '主心地仁厚，逢难有解。');
    if (/^(庚辰|庚戌|壬辰|戊戌)$/.test(dayGan + dayZhi)) addSS('魁罡', dayGan + dayZhi, '性格刚烈有魄力，喜掌权，忌受制。');
    var kong = kongWang(dayGan, dayZhi);
    if (kong.indexOf(yearZhi) >= 0 || kong.indexOf(monthZhi) >= 0 || kong.indexOf(dayZhi) >= 0 || kong.indexOf(hourZhi) >= 0) {
      addSS('空亡', kong, '所落之宫位主“虚”，相关事项宜务实经营，不宜执念。');
    }

    /* ---- 大运 ---- */
    var yangYear = GAN_YIN_YANG[yearGZIndex % 10] === 1;
    var forward = (yangYear && gender === '男') || (!yangYear && gender === '女');
    var nextJie = null, prevJie = null;
    for (var j2 = 0; j2 < JIE.length; j2++) {
      if (JIE[j2].t > chartMin) { nextJie = JIE[j2]; prevJie = JIE[j2 - 1]; break; }
    }
    var diffMin = forward ? (nextJie.t - chartMin) : (chartMin - prevJie.t);
    var qiYearsFloat = diffMin / 4320; // 3 天 = 1 年
    var qiYear = Math.floor(qiYearsFloat);
    var qiMonth = Math.round((qiYearsFloat - qiYear) * 12);
    if (qiMonth === 12) { qiYear += 1; qiMonth = 0; }
    var qiDate = fromMin(chartMin + Math.round(qiYearsFloat * 365.2425 * 1440));

    var mIdx = gzIndex(monthGan, monthZhi);
    var dayunList = [];
    for (var k2 = 1; k2 <= 10; k2++) {
      var idx = forward ? (mIdx + k2) % 60 : ((mIdx - k2) % 60 + 60) % 60;
      var g = GAN[idx % 10], z = ZHI[idx % 12];
      var startAge = qiYearsFloat + (k2 - 1) * 10;
      dayunList.push({
        gz: g + z, gan: g, zhi: z, ss: shiShen(dayGan, g), zhiSS: shiShen(dayGan, ZHI_HIDE[z][0]),
        startAge: startAge,
        startYear: qiDate.y + (k2 - 1) * 10,
        cs: changSheng(dayGan, z)
      });
    }

    var currYear = new Date().getUTCFullYear();
    var liuNian = [];
    for (var yy = currYear - 2; yy <= currYear + 6; yy++) {
      var lIdx = ((yy - 4) % 60 + 60) % 60;
      var lg = GAN[lIdx % 10], lz = ZHI[lIdx % 12];
      liuNian.push({ year: yy, gz: lg + lz, gan: lg, zhi: lz, ss: shiShen(dayGan, lg), zhiSS: shiShen(dayGan, ZHI_HIDE[lz][0]) });
    }

    var lunar = solarToLunar(y, m, d);

    return {
      ok: true,
      input: { y: y, m: m, d: d, h: h, mi: mi, gender: gender, lon: lon, useTST: useTST },
      solarText: y + '年' + m + '月' + d + '日 ' + pad2(h) + ':' + pad2(mi),
      lunarText: '农历' + lunarText(lunar),
      lunar: lunar,
      chartTime: fromMin(chartMin),
      tst: { offset: Math.round(tstOffset), lonOffset: Math.round(lonOffset), eot: Math.round(eot * 10) / 10 },
      pillars: pillars,
      dayMaster: { gan: dayGan, zhi: dayZhi, wx: dw, yy: GAN_YIN_YANG[GAN.indexOf(dayGan)] === 1 ? '阳' : '阴' },
      wuxing: { score: score, pct: pct, total: totalScore },
      strength: { ratio: supportRatio, level: level, desc: levelDesc, supportWx: [sameWx, sealWx] },
      xiyong: { xi: xi, ji: ji, tiaohou: tiaohou },
      pattern: pattern,
      ssCount: ssCount,
      ssSorted: ssSorted,
      shensha: shensha,
      dayun: { forward: forward, qi: { year: qiYear, month: qiMonth, date: qiDate, float: qiYearsFloat }, list: dayunList },
      liunian: liuNian,
      monthJie: { name: jie.name, year: jie.year },
      kong: kong
    };
  }

  root.WX_SHENG = WX_SHENG;
  root.WX_KE = WX_KE;

  root.BaziEngine = {
    buildChart: buildChart,
    shiShen: shiShen,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    jdn: jdn,
    _debug: { JIE: JIE, LUNAR_YEARS: LUNAR_YEARS }
  };
})(typeof window !== 'undefined' ? window : globalThis);
