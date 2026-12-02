/* ============================================================
   解读文本生成  v1.0
   设计原则：
   1. 每句断语都由盘面客观数据推出，可回溯，不写“万能句”。
   2. 先讲依据，再讲推论，最后给可操作建议。
   3. 措辞克制：不用“必定”“一定”，多用“倾向”“宜”“易”。
   ============================================================ */
(function (root) {
  'use strict';

  var WX_COLOR = { 木: '青绿', 火: '赤红', 土: '黄褐', 金: '白金', 水: '玄黑' };
  var WX_DIR = { 木: '东', 火: '南', 土: '中', 金: '西', 水: '北' };
  var WX_NUM = { 木: '3、8', 火: '2、7', 土: '5、10', 金: '4、9', 水: '1、6' };
  var WX_GOODS = { 木: '文教、出版、木作、医药、园林', 火: '能源、电子、传媒、餐饮、演艺', 土: '地产、建筑、农业、仓储、中介', 金: '金融、机械、法律、五金、军警', 水: '贸易、物流、旅游、水产、信息' };

  var GAN_DESC = {
    甲: '甲木如栋梁，正直向上，有担当，喜掌事而不喜受制',
    乙: '乙木如藤萝，柔韧灵活，善借力，能屈能伸',
    丙: '丙火如太阳，光明外放，热情直率，喜被看见',
    丁: '丁火如灯烛，细腻专注，内热外静，讲情义',
    戊: '戊土如高山，厚重稳健，能承载，讲究信用',
    己: '己土如田园，包容细致，善经营，重实际',
    庚: '庚金如刀剑，果断刚毅，讲义气，执行力强',
    辛: '辛金如珠玉，精致敏锐，重品味，有洁癖式标准',
    壬: '壬水如江海，视野开阔，善变通，格局大',
    癸: '癸水如雨露，敏感细腻，善洞察，重感受'
  };

  function pctText(p) { return (Math.round(p * 1000) / 10).toFixed(1) + '%'; }
  function listText(a) { return a.filter(Boolean).join('、'); }

  /* ---------- 1. 命局总览 ---------- */
  function secOverview(c) {
    var dm = c.dayMaster, st = c.strength;
    var strong = st.ratio >= 0.5;
    var body = [];
    body.push('日主' + dm.gan + dm.wx + '（' + dm.yy + '）生于' + c.pillars[1].zhi + '月，四柱为' +
      c.pillars.map(function (p) { return p.gz; }).join(' '));
    body.push('\n按通根、透干、月令三项加权：生扶日主的力量占比 ' + pctText(st.ratio) + '，判为「' + st.level + '」。' + st.desc);

    var wx = c.wuxing.pct;
    var arr = Object.keys(wx).map(function (k) { return { k: k, v: wx[k] }; }).sort(function (a, b) { return b.v - a.v; });
    body.push('\n五行分布上，' + arr.map(function (x) { return x.k + ' ' + pctText(x.v); }).join('、') +
      '。其中' + arr[0].k + '最旺，' + arr[4].k + '最弱' +
      (arr[4].v < 0.08 ? '，' + arr[4].k + '近乎缺位，需从后天补' : '') + '。');

    body.push('\n格局取「' + c.pattern.name + '」，' + c.pattern.note);
    body.push('\n喜用取 ' + listText(c.xiyong.xi) + '，忌 ' + listText(c.xiyong.ji) + '。' +
      (c.xiyong.tiaohou ? '另，' + c.xiyong.tiaohou + '。' : ''));
    return body.join('');
  }

  /* ---------- 2. 性格底色 ---------- */
  function secCharacter(c) {
    var dm = c.dayMaster, out = [];
    out.push(GAN_DESC[dm.gan] + '。');
    var dayZhi = c.pillars[2].zhi;
    var zhiChar = {
      子: '心思细密、反应快，善于观察而不轻吐露', 丑: '能忍能熬、务实蓄力，慢热但持久',
      寅: '主动进取、爱开新局，不喜原地踏步', 卯: '温雅有礼、重审美与人情，讲究分寸',
      辰: '包容多面、能容事，想法多而易反复', 巳: '内敛机敏、洞察力强，擅长蓄势而发',
      午: '热情直给、行动力足，来得快去得也快', 未: '温和念旧、重情义，愿为他人兜底',
      申: '机变灵巧、学习力强，喜新鲜与效率', 酉: '讲究标准与条理，审美精细、要求高',
      戌: '忠诚守正、责任感重，认死理', 亥: '宽厚随和、想得深，易为情绪所困'
    };
    out.push('日支坐' + dayZhi + '（' + (ZHI_SS(c, dayZhi)) + '），' + zhiChar[dayZhi] + '。');

    // 十神主导
    var main = c.ssSorted.slice(0, 2);
    var ssDesc = {
      比肩: '自我意识清晰，凡事靠自己，不惯依附他人',
      劫财: '竞争心强、敢抢敢拼，但易与人争利',
      食神: '心态松弛、有才艺，善于把兴趣做成手艺',
      伤官: '才华外露、不服管束，表达欲与批判力强',
      偏财: '大方活络、人面广，机会嗅觉灵',
      正财: '务实持家、重积累，对钱有规划',
      七杀: '抗压性强、果决有魄力，习惯在压力下出成绩',
      正官: '守规矩、重名誉，适合体制与规范环境',
      偏印: '思维独特、直觉准，喜欢冷门领域',
      正印: '重学识与名分，心软念旧，靠积累取胜'
    };
    if (main.length) {
      out.push('十神以' + main.join('、') + '为主：' + main.map(function (s) { return ssDesc[s] || ''; }).filter(Boolean).join('；') + '。');
    }
    if (c.shensha.length) {
      var names = c.shensha.slice(0, 3).map(function (s) { return s.name; });
      out.push('神煞带' + names.join('、') + '，' + names.map(function (n) {
        var hit = c.shensha.filter(function (s) { return s.name === n; })[0];
        return hit ? hit.note : '';
      }).filter(Boolean).join(''));
    }
    return out.join('\n');
  }

  function ZHI_SS(c, zhi) {
    var hide = c.pillars[0].hide;
    // 取该地支本气十神
    var map = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };
    var g = map[zhi];
    if (!g) return '';
    var dmGan = c.dayMaster.gan;
    var GAN = '甲乙丙丁戊己庚辛壬癸';
    var ss = root.BaziEngine.shiShen(dmGan, g);
    return ss + '透气';
  }

  /* ---------- 3. 事业与格局 ---------- */
  function secCareer(c) {
    var out = [], st = c.strength, xi = c.xiyong.xi;
    var gw = c.pattern.name.replace('格', '');
    out.push('以「' + c.pattern.name + '」立身求事，最适合的工作方式是由' + gw + '这条线展开：' + patternAdvice(gw) + '。');
    out.push('五行喜' + listText(xi) + '，对应行业与' + listText(xi.map(function (w) { return WX_GOODS[w]; })) + '相关，若本身在这些行业，与命局方向同频，容易积累出名堂。');

    if (c.ssCount['正官'] || c.ssCount['七杀']) {
      out.push('命中见官杀，可担责任、受约束，适合有明确职级与规则的环境（大机构、专业序列、团队负责人）；自由度极高的个体路径需以专业壁垒为底。');
    }
    if (c.ssCount['伤官'] >= 1) {
      out.push('伤官有力，创意、表达、技术输出是强项，适合以作品与专业能力直接换取回报；但对纯粹听命执行的环境耐性有限，宜找“看结果不看形式”的位置。');
    }
    if (c.ssCount['正印'] || c.ssCount['偏印']) {
      out.push('印星有力，学习吸收快，适合需要长期积累与资质门槛的领域，考取资质、持续进修对你是杠杆。');
    }
    if (st.ratio >= 0.55) {
      out.push('日主偏旺，宜“用事”而非“等事”，把力气放在具体项目上；同时要主动泄秀（作品、发表、带人），否则易内耗或与人争。');
    } else if (st.ratio < 0.42) {
      out.push('日主偏弱，单打独斗消耗大，宜借平台、借团队、借合作之力，先稳根基再谋扩张。');
    }
    return out.join('\n');
  }

  function patternAdvice(gw) {
    var m = {
      正官: '规则、职责、管理线清晰，靠资历与信誉上位',
      七杀: '强对抗、高压力场景，靠解决难问题立威',
      正财: '经营实务、成本与现金流，靠稳健积累',
      偏财: '资源整合、渠道与机会捕捉，靠人脉与嗅觉',
      食神: '技艺、内容与服务体验，靠口碑与作品',
      伤官: '创新、技术与表达，靠不可替代的专业度',
      正印: '学问、资质、平台背书，靠信任与专业积累',
      偏印: '专精小众领域、研究与咨询，靠独特视角',
      比肩: '自主经营、合伙创业，靠自身战斗力',
      劫财: '竞争性行业、销售与开拓，靠速度与胆量'
    };
    return m[gw] || '以本命优势为主线，先做深一个方向再横向扩展';
  }

  /* ---------- 4. 财富与资源 ---------- */
  function secWealth(c) {
    var out = [], wx = c.wuxing.pct, dm = c.dayMaster.wx;
    var caiWx = root.WX_KE[dm];           // 我克者为财
    var caiPct = wx[caiWx] || 0;
    var shengCai = null;
    for (var k in root.WX_SHENG) if (root.WX_SHENG[k] === caiWx) shengCai = k; // 生财者
    out.push('以' + dm + '论财，财星为' + caiWx + '，盘面占 ' + pctText(caiPct) + '。');
    if (caiPct >= 0.24) {
      out.push('财星偏旺，机会多、进项路径不少，但“财多身弱”时最忌摊大摊多 —— 判断标准是：同时铺开的事是否超过你能亲自盯住的数量。');
    } else if (caiPct >= 0.12) {
      out.push('财星适中，属“一分投入一分回报”的格局，靠主业与专业能力稳步增厚，比追风口更有效。');
    } else {
      out.push('财星偏弱，不宜以“追钱”为主线，宜先建能力壁垒与信任资产；财随事来，事成财至。');
    }
    if (c.ssCount['偏财'] >= 1) out.push('命中偏财，除工资外易有项目分成、渠道、副业类进项，但波动也大，宜留出安全垫。');
    if (c.ssCount['正财'] >= 1) out.push('命中正财，适合长期稳定积累与资产化（房产、稳健理财、长期持有），这类方式与你的节奏契合。');
    if (c.ssCount['劫财'] >= 1) out.push('有劫财，合作与借贷需白纸黑字，尤其涉及“朋友介绍的项目”，宜先小人后君子。');
    out.push('开运方位取' + WX_DIR[caiWx] + '，可留意该方向的机会与人事；日常用色可参' + WX_COLOR[c.xiyong.xi[0]] + '系。');
    return out.join('\n');
  }

  /* ---------- 5. 感情与婚姻 ---------- */
  function secLove(c) {
    var out = [], g = c.input.gender;
    var spouseGan = g === '男' ? '正财' : '正官';
    var spouseAlt = g === '男' ? '偏财' : '七杀';
    var dayZhi = c.pillars[2].zhi;
    out.push('日支为夫妻宫，坐' + dayZhi + '。' + spousePalace(dayZhi) + '。');
    var hasSpouse = (c.ssCount[spouseGan] || 0) + (c.ssCount[spouseAlt] || 0);
    if (hasSpouse >= 1.5) {
      out.push('命中' + (g === '男' ? '财' : '官') + '星不弱，感情机会不缺，主动选择权在你；关键在筛，不在求。');
    } else if (hasSpouse > 0) {
      out.push('命中' + (g === '男' ? '财' : '官') + '星有而不重，感情多由熟人圈、工作场景自然发生，比刻意相亲更顺。');
    } else {
      out.push('命中' + (g === '男' ? '财' : '官') + '星偏弱，早年易“看得多、定得少”，宜扩大真实社交面，不必自我怀疑。');
    }
    if (c.shensha.some(function (s) { return s.name === '桃花'; })) out.push('带桃花，人缘与吸引力都不错，需守住分寸与边界，避免“好意被误读”。');
    if (c.shensha.some(function (s) { return s.name === '孤辰' || s.name === '寡宿'; })) out.push('带孤辰/寡宿，独处时最自在，但亲密关系里需要刻意表达需求，别让对方猜。');
    if (c.pillars[2].zhi === c.pillars[3].zhi || c.pillars[0].zhi === c.pillars[2].zhi) out.push('日支与他柱同气，感情与家庭、子女议题交织较深，重大决定宜两人共同参与。');
    out.push('相处建议：' + loveAdvice(c));
    return out.join('\n');
  }
  function spousePalace(zhi) {
    var m = {
      子: '配偶聪明灵活，重精神交流，忌冷淡与敷衍', 丑: '配偶踏实能持家，慢热但可靠',
      寅: '配偶积极有主见，家里常由对方推动向前', 卯: '配偶温和重感受，讲究生活品质',
      辰: '配偶包容多面，家庭关系网较复杂', 巳: '配偶内敛精明，擅长安排与规划',
      午: '配偶热情直接，情绪来去快，宜多包容', 未: '配偶温和顾家，念旧重情',
      申: '配偶机敏能干，行动力强，注意沟通节奏', 酉: '配偶讲究条理与品质，标准较高',
      戌: '配偶忠诚守正，责任重，稍固执', 亥: '配偶宽厚随和，心思细腻'
    };
    return m[zhi] || '';
  }
  function loveAdvice(c) {
    var st = c.strength;
    if (st.ratio >= 0.55) return '你偏强，容易“先做决定再告知”，把商量前置，关系会顺很多。';
    if (st.ratio < 0.42) return '你偏弱，容易迁就与内耗，把真实需求说清楚，比一味体贴更有用。';
    return '你偏中和，关系中最大的功课是稳定节奏：不因一时情绪改变长期安排。';
  }

  /* ---------- 6. 身心与起居 ---------- */
  function secHealth(c) {
    var out = [], wx = c.wuxing.pct;
    var weak = Object.keys(wx).sort(function (a, b) { return wx[a] - wx[b]; });
    var w1 = weak[0], w2 = weak[1];
    var organ = {
      木: '肝胆、筋膜、眼目与情绪疏泄', 火: '心与小肠、血脉、睡眠与精神',
      土: '脾胃、肌肉、消化与代谢', 金: '肺与大肠、皮肤、呼吸道', 水: '肾与膀胱、泌尿、骨骼与精力'
    };
    out.push('五行中' + w1 + '（' + pctText(wx[w1]) + '）、' + w2 + '（' + pctText(wx[w2]) + '）偏弱。' +
      '按五行配属，' + w1 + '主' + organ[w1] + '，' + w2 + '主' + organ[w2] + '，日常宜多留意这两条线：' +
      '不是“必然生病”，而是“易感、易累”的方向，规律作息即可大幅降低风险。');
    var season = { 木: '春', 火: '夏', 土: '四季月（每季末 18 天）', 金: '秋', 水: '冬' };
    out.push('偏弱的' + w1 + '对应' + season[w1] + '，' + season[w1] + '季容易状态起伏，提前调整比事后补救省力。');
    out.push('起居建议：睡点固定在 23 点前；' + (c.strength.ratio >= 0.55 ? '你精力足但易透支，运动以“出微汗”为度，避免长期高压硬扛。' : '你精力偏紧，运动以轻中强度、规律为上，切忌间歇性拼命。'));
    out.push('饮食取向：' + dietOf(c.xiyong.xi[0]) );
    out.push('注：以上为命理层面的养生倾向，不构成医学诊断，身体不适请就医。');
    return out.join('\n');
  }
  function dietOf(w) {
    var m = {
      木: '多青绿蔬菜、少熬夜伤肝；酸味适量，忌长期压抑情绪',
      火: '苦味入心，适量即可；少浓茶咖啡叠加，护睡眠',
      土: '甘味养脾，但忌过甜过饱；规律三餐比进补更重要',
      金: '辛味宣肺，注意空气与温差；多喝温水，少久坐闭气',
      水: '咸味入肾，忌过咸；护腰护足，注意保暖与水量'
    };
    return m[w] || '饮食清淡规律，按季节调整';
  }

  /* ---------- 7. 大运走势 ---------- */
  function secLuck(c) {
    var out = [], dy = c.dayun;
    out.push('起运：' + (dy.forward ? '顺行' : '逆行') + '，出生后 ' + dy.qi.year + ' 年 ' + dy.qi.month + ' 个月起运，' +
      '即 ' + dy.qi.date.y + ' 年 ' + dy.qi.date.m + ' 月前后换运。');
    var xi = c.xiyong.xi, ji = c.xiyong.ji;
    var scored = dy.list.map(function (d) {
      var s = 0;
      if (xi.indexOf(d.gan ? root.BaziEngine ? '' : '' : '') >= 0) s += 0;
      var gw = WXOFGAN(d.gan), zw = WXOFZHI(d.zhi);
      if (xi.indexOf(gw) >= 0) s += 1;
      if (xi.indexOf(zw) >= 0) s += 1;
      if (ji.indexOf(gw) >= 0) s -= 1;
      if (ji.indexOf(zw) >= 0) s -= 1;
      return { d: d, s: s };
    });
    var best = scored.slice().sort(function (a, b) { return b.s - a.s; })[0];
    var worst = scored.slice().sort(function (a, b) { return a.s - b.s; })[0];
    out.push('十步大运中，' + best.d.gz + '运（' + Math.round(best.d.startAge) + ' 岁起，' + best.d.startYear + ' 年起）与喜用同气，是相对顺的阶段，宜主动争取、加大投入；');
    out.push(worst.d.gz + '运（' + Math.round(worst.d.startAge) + ' 岁起，' + worst.d.startYear + ' 年起）与忌神同气，宜守成、控风险、少做重大扩张。');
    var now = new Date().getUTCFullYear();
    var cur = dy.list.filter(function (d) { return d.startYear <= now && now < d.startYear + 10; })[0];
    if (cur) {
      var cs = scored.filter(function (x) { return x.d === cur; })[0];
      out.push('当前行' + cur.gz + '运（' + Math.round(cur.startAge) + '–' + Math.round(cur.startAge + 10) + ' 岁），' +
        '十神为' + cur.ss + '，' + luckTone(cs.s) + '。');
    }
    var ln = c.liunian.filter(function (l) { return l.year === now; })[0];
    if (ln) out.push('今年' + ln.year + '（' + ln.gz + '，' + ln.ss + '）与' + (cur ? cur.gz : '') + '运相遇，' + yearTone(ln.ss) + '。');
    return out.join('\n');
  }
  function WXOFGAN(g) {
    var m = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
    return m[g] || '';
  }
  function WXOFZHI(z) {
    var m = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
    return m[z] || '';
  }
  function luckTone(s) {
    if (s >= 2) return '干支皆与喜用同气，是十年里最能“顺势而为”的一段，宜谋事、宜扩张、宜立名';
    if (s === 1) return '半吉半平，有助力也有牵扯，重在抓重点、不铺太宽';
    if (s === 0) return '平运，成败多取决于自身节奏与选择，稳中求进即可';
    return '与忌神同气，宜“守”：控成本、护健康、少做超出能力的承诺';
  }
  function yearTone(ss) {
    var m = {
      正官: '制度、职位、责任类议题突出，宜稳守规则、争取正式认可',
      七杀: '压力与机会并存，宜迎难而上但留退路',
      正财: '收入与资产议题实在，宜做长期安排',
      偏财: '外部机会与变动多，宜甄别，不宜全接',
      食神: '状态松弛、产出顺，宜做作品与口碑',
      伤官: '表达欲强，宜创作与突破，忌口舌争执',
      正印: '学习、资质、贵人助力明显，宜进修与借力',
      偏印: '思虑多、易钻牛角尖，宜定目标再动',
      比肩: '同行与同伴议题多，宜合作但明确分账',
      劫财: '竞争与破财风险抬头，开支宜紧、合作宜慎'
    };
    return m[ss] || '平稳过渡，按既定节奏推进';
  }

  /* ---------- 8. 速览 ---------- */
  function quickList(c) {
    var out = [];
    out.push('日主 ' + c.dayMaster.gan + c.dayMaster.wx + '，' + c.strength.level + '（生扶占比 ' + pctText(c.strength.ratio) + '）');
    out.push('格局 ' + c.pattern.name + '，喜 ' + listText(c.xiyong.xi) + '，忌 ' + listText(c.xiyong.ji));
    out.push('五行最旺 ' + topOf(c.wuxing.pct) + '，最弱 ' + bottomOf(c.wuxing.pct));
    var dy = c.dayun.list.filter(function (d) { return d.startYear <= new Date().getUTCFullYear() && new Date().getUTCFullYear() < d.startYear + 10; })[0];
    if (dy) out.push('现行大运 ' + dy.gz + '（' + dy.ss + '），' + Math.round(dy.startAge) + ' 岁起');
    if (c.shensha.length) out.push('主要神煞 ' + c.shensha.slice(0, 4).map(function (s) { return s.name; }).join('、'));
    return out;
  }
  function topOf(p) { return Object.keys(p).sort(function (a, b) { return p[b] - p[a]; })[0]; }
  function bottomOf(p) { return Object.keys(p).sort(function (a, b) { return p[a] - p[b]; })[0]; }

  root.BaziReading = {
    sections: function (c) {
      return [
        { key: 'overview', title: '一 · 命局总览', text: secOverview(c) },
        { key: 'character', title: '二 · 性格底色', text: secCharacter(c) },
        { key: 'career', title: '三 · 事业与格局', text: secCareer(c) },
        { key: 'wealth', title: '四 · 财富与资源', text: secWealth(c) },
        { key: 'love', title: '五 · 感情与婚姻', text: secLove(c) },
        { key: 'health', title: '六 · 身心与起居', text: secHealth(c) },
        { key: 'luck', title: '七 · 大运走势', text: secLuck(c) }
      ];
    },
    quick: quickList,
    pctText: pctText
  };
})(typeof window !== 'undefined' ? window : globalThis);
