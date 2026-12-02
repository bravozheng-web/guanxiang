/* ============================================================
   观象 · 交互层
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 日期选择器初始化 ---------- */
  var now = new Date();
  function fill(sel, from, to, cur) {
    var html = '';
    for (var i = from; i <= to; i++) {
      html += '<option value="' + i + '"' + (i === cur ? ' selected' : '') + '>' + i + '</option>';
    }
    sel.innerHTML = html;
  }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function refreshDays() {
    var y = +$('#by').value, m = +$('#bm').value, d = +$('#bd').value;
    var dim = daysInMonth(y, m);
    fill($('#bd'), 1, dim, Math.min(d, dim));
  }

  function mmText(v) { return (v < 10 ? '0' : '') + v; }

  function initDate() {
    var y = $('#by'), m = $('#bm'), d = $('#bd');
    fill(y, 1900, 2100, 1990);
    fill(m, 1, 12, 6);
    fill(d, 1, 31, 15);
    refreshDays();
    y.addEventListener('change', refreshDays);
    m.addEventListener('change', refreshDays);

    // 时分
    var hh = $('#bh'), mi = $('#bmi');
    var hhHtml = '', miHtml = '';
    for (var i = 0; i < 24; i++) hhHtml += '<option value="' + i + '"' + (i === 10 ? ' selected' : '') + '>' + mmText(i) + ' 时</option>';
    for (var j = 0; j < 60; j++) miHtml += '<option value="' + j + '"' + (j === 30 ? ' selected' : '') + '>' + mmText(j) + ' 分</option>';
    hh.innerHTML = hhHtml; mi.innerHTML = miHtml;

    // 经度
    $('#blon').value = '121.47';
  }

  /* ---------- 历法切换 ---------- */
  function initCalendar() {
    $$('.cal-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.cal-tab').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        var mode = btn.dataset.cal;
        document.body.dataset.cal = mode;
        $('#leapWrap').style.display = mode === 'lunar' ? 'block' : 'none';
      });
    });
  }

  /* ---------- 提交 ---------- */
  function collect() {
    var mode = document.body.dataset.cal || 'solar';
    var input = {
      calendar: mode,
      y: +$('#by').value, m: +$('#bm').value, d: +$('#bd').value,
      h: +$('#bh').value, mi: +$('#bmi').value,
      gender: $('input[name="gender"]:checked').value,
      lon: parseFloat($('#blon').value) || 120,
      useTST: $('#tst').checked,
      ziRule: $('#ziRule').value
    };
    if (mode === 'lunar') input.leap = $('#leap').checked;
    return input;
  }

  function onSubmit(e) {
    e.preventDefault();
    var input = collect();
    var err = $('#formErr');
    err.textContent = '';

    if (input.useTST && (input.lon < 73 || input.lon > 135)) {
      err.textContent = '经度请填 73 到 135 之间（中国范围）；不确定可先关掉真太阳时。';
      return;
    }

    var chart;
    try { chart = BaziEngine.buildChart(input); }
    catch (ex) { err.textContent = '排盘失败：' + ex.message; return; }
    if (!chart || chart.error) { err.textContent = (chart && chart.error) || '排盘失败'; return; }

    render(chart);
    var res = $('#result');
    res.hidden = false;
    setTimeout(function () {
      var top = res.getBoundingClientRect().top + window.pageYOffset - 12;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }, 60);
  }

  /* ---------- 渲染 ---------- */
  function render(c) {
    renderChart(c);
    renderWuxing(c);
    renderShensha(c);
    renderDayun(c);
    renderReading(c);
    renderTrace(c);
    $('#resTime').textContent = c.solarText + '　' + c.lunarText + '　' + c.input.gender + '命';
    $('#resMode').textContent = c.input.useTST
      ? '真太阳时（经度 ' + c.input.lon + '°，修正 ' + (c.tst.offset >= 0 ? '+' : '') + c.tst.offset + ' 分钟）'
      : '北京时间（未做真太阳时修正）';
  }

  function renderChart(c) {
    var box = $('#pillars');
    box.innerHTML = c.pillars.map(function (p, i) {
      return '<div class="pil' + (i === 2 ? ' pil-day' : '') + '">' +
        '<div class="pil-h">' + p.name + '<em>十神</em></div>' +
        '<div class="pil-ss">' + (p.ganSS || '—') + '</div>' +
        '<div class="pil-gz">' +
          '<span class="pg pg-' + p.ganWx + '">' + p.gan + '</span>' +
          '<span class="pz pz-' + p.zhiWx + '">' + p.zhi + '</span>' +
        '</div>' +
        '<div class="pil-hide">' + p.hide.map(function (h) {
          return '<i>' + h.gan + '<em>' + h.ss + '</em></i>';
        }).join('') + '</div>' +
        '<dl class="pil-info">' +
          '<dt>纳音</dt><dd>' + p.nayin + '</dd>' +
          '<dt>星运</dt><dd>' + p.cs + '</dd>' +
          '<dt>自坐</dt><dd>' + p.zizuo + '</dd>' +
          '<dt>空亡</dt><dd>' + p.kong + '</dd>' +
        '</dl>' +
        '<div class="pil-tag">' + p.tag + '</div>' +
      '</div>';
    }).join('');
  }

  function renderWuxing(c) {
    var wx = c.wuxing.pct;
    var order = ['木', '火', '土', '金', '水'];
    $('#wxBars').innerHTML = order.map(function (k) {
      var v = wx[k] || 0;
      return '<div class="wx-row">' +
        '<span class="wx-k wx-' + k + '">' + k + '</span>' +
        '<span class="wx-bar"><i class="bar-fill wx-' + k + '" style="width:' + (v * 100).toFixed(1) + '%"></i></span>' +
        '<span class="wx-v">' + (v * 100).toFixed(1) + '%</span>' +
      '</div>';
    }).join('');

    $('#strengthBox').innerHTML =
      '<div class="st-level">' + c.strength.level + '</div>' +
      '<div class="st-desc">生扶日主之力占 <b>' + (c.strength.ratio * 100).toFixed(1) + '%</b>；' + c.strength.desc + '</div>';

    $('#xiyongBox').innerHTML =
      '<div class="xy-row"><span class="xy-k">喜用</span>' + c.xiyong.xi.map(function (w) {
        return '<span class="chip chip-xi wx-' + w + '">' + w + '</span>';
      }).join('') + '</div>' +
      '<div class="xy-row"><span class="xy-k">所忌</span>' + c.xiyong.ji.map(function (w) {
        return '<span class="chip chip-ji wx-' + w + '">' + w + '</span>';
      }).join('') + '</div>' +
      (c.xiyong.tiaohou ? '<div class="xy-note">' + c.xiyong.tiaohou + '</div>' : '');

    $('#patternBox').innerHTML =
      '<div class="pt-name">' + c.pattern.name + '</div>' +
      '<div class="pt-note">' + c.pattern.note + '</div>';
  }

  function renderShensha(c) {
    var box = $('#shenshaBox');
    if (!c.shensha.length) { box.innerHTML = '<div class="empty">本盘神煞不显</div>'; return; }
    box.innerHTML = c.shensha.map(function (s) {
      return '<div class="ss-item">' +
        '<span class="ss-n">' + s.name + '</span>' +
        '<span class="ss-w">' + (s.where || '') + '</span>' +
        '<span class="ss-t">' + (s.note || '') + '</span>' +
      '</div>';
    }).join('');
  }

  function renderDayun(c) {
    var curYear = new Date().getUTCFullYear();
    $('#qiInfo').textContent = '出生后 ' + c.dayun.qi.year + ' 年 ' + c.dayun.qi.month + ' 个月起运（约 ' +
      c.dayun.qi.date.y + ' 年 ' + c.dayun.qi.date.m + ' 月），大运' + (c.dayun.forward ? '顺' : '逆') + '行。';

    $('#dayunRow').innerHTML = c.dayun.list.map(function (d) {
      var on = d.startYear <= curYear && curYear < d.startYear + 10;
      return '<div class="dy' + (on ? ' on' : '') + '">' +
        '<div class="dy-age">' + Math.round(d.startAge) + '岁</div>' +
        '<div class="dy-gz">' + d.gz + '</div>' +
        '<div class="dy-ss">' + d.ss + '</div>' +
        '<div class="dy-yr">' + d.startYear + '</div>' +
      '</div>';
    }).join('');

    $('#liunianRow').innerHTML = c.liunian.map(function (l) {
      return '<div class="ln' + (l.year === curYear ? ' on' : '') + '">' +
        '<div class="ln-y">' + l.year + '</div>' +
        '<div class="ln-gz">' + l.gz + '</div>' +
        '<div class="ln-ss">' + l.ss + '</div>' +
      '</div>';
    }).join('');
  }

  function renderReading(c) {
    var secs = BaziReading.sections(c);
    $('#quickList').innerHTML = BaziReading.quick(c).map(function (t) {
      return '<li>' + t + '</li>';
    }).join('');
    $('#readingBox').innerHTML = secs.map(function (s) {
      return '<section class="read-sec" id="sec-' + s.key + '">' +
        '<h3>' + s.title + '</h3>' +
        '<div class="read-txt">' + s.text.split('\n').filter(Boolean).map(function (p) {
          return '<p>' + p.replace(/^\s+/, '') + '</p>';
        }).join('') + '</div>' +
      '</section>';
    }).join('');
  }

  function renderTrace(c) {
    var inp = c.input;
    var steps = [
      ['① 读取输入', '公历 ' + c.solarText + '，性别' + inp.gender + '；农历校验为 ' + c.lunarText.replace('农历', '') + '。'],
      ['② 定时修正', inp.useTST
        ? '按经度 ' + inp.lon + '° 计算地方时偏差 ' + (c.tst.lonOffset >= 0 ? '+' : '') + c.tst.lonOffset + ' 分钟，均时差 ' + c.tst.eot + ' 分钟，合计 ' + (c.tst.offset >= 0 ? '+' : '') + c.tst.offset + ' 分钟；排盘用 ' + c.chartTime.y + '-' + mmText(c.chartTime.m) + '-' + mmText(c.chartTime.d) + ' ' + mmText(c.chartTime.h) + ':' + mmText(c.chartTime.mi) + '。'
        : '未启用真太阳时，直接取北京时间 ' + c.solarText + ' 排盘。'],
      ['③ 定节令', '落在「' + c.monthJie.name + '」之后，月支取 ' + c.pillars[1].zhi + '；年柱以立春为界，取 ' + c.pillars[0].gz + '。'],
      ['④ 推日时', '按干支纪日推得日柱 ' + c.pillars[2].gz + '，时支为 ' + c.pillars[3].zhi + '，以日干起五鼠遁得时干 ' + c.pillars[3].gan + '。'],
      ['⑤ 量强弱', '通根、透干、月令三项加权，生扶占比 ' + (c.strength.ratio * 100).toFixed(1) + '%，判为' + c.strength.level + '；取喜用 ' + c.xiyong.xi.join('、') + '。'],
      ['⑥ 推大运', (c.dayun.forward ? '阳男阴女顺行' : '阴男阳女逆行') + '，距下一节 ' + (c.monthJie.name ? '' : '') + '折算起运 ' + c.dayun.qi.year + ' 年 ' + c.dayun.qi.month + ' 个月，排出十步大运。'],
      ['⑦ 成文', '按格局、十神、神煞、大运四条线索逐项比对规则库，生成上方七段解读。']
    ];
    $('#traceBox').innerHTML = steps.map(function (s) {
      return '<div class="tr-step"><div class="tr-t">' + s[0] + '</div><div class="tr-d">' + s[1] + '</div></div>';
    }).join('');
  }

  /* ---------- 启动 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initDate();
    initCalendar();
    $('#baziForm').addEventListener('submit', onSubmit);
    $('#blon').addEventListener('blur', function () {
      var v = parseFloat(this.value);
      if (isNaN(v)) this.value = '120';
    });
  });
})();
