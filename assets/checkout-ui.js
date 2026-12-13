// The calculator on the checkout page. Logic lives in checkout-core.js; strings in CHECKOUT_STRINGS.
(function () {
  var S = window.CHECKOUT_STRINGS;
  var core = window.CheckoutCore;
  var input = document.getElementById('score');
  var route = document.getElementById('route');
  var status = document.getElementById('status');
  var kicker = document.getElementById('kicker');
  var altsWrap = document.getElementById('alts-wrap');
  var alts = document.getElementById('alts');
  var badges = document.getElementById('badges');
  var boardTitle = document.getElementById('board-label');
  var SVGNS = 'http://www.w3.org/2000/svg';

  function fill(text, values) {
    return text.replace(/\{(\w)\}/g, function (_, k) { return values[k]; });
  }

  // "T20" -> the board ids it lights, and where its badge sits.
  var ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  function target(dart) {
    if (dart === 'Bull') return { ids: ['b-50'], wedge: [], x: 30, y: -30 };
    if (dart === '25') return { ids: ['b-25'], wedge: [], x: 30, y: -30 };
    var n = parseInt(dart.slice(1), 10);
    var kind = dart[0];
    var a = ((-90 + ORDER.indexOf(n) * 18) * Math.PI) / 180;
    var ids = kind === 'T' ? ['b-t' + n] : kind === 'D' ? ['b-d' + n] : ['b-s' + n + '-i', 'b-s' + n + '-o'];
    var wedge = ['b-s' + n + '-i', 'b-t' + n, 'b-s' + n + '-o', 'b-d' + n, 'b-n' + n];
    return { ids: ids, wedge: wedge, x: 216 * Math.cos(a), y: 216 * Math.sin(a) };
  }

  function clearBoard() {
    var lit = document.querySelectorAll('.board .lit, .board .wedge');
    for (var i = 0; i < lit.length; i++) lit[i].classList.remove('lit', 'wedge');
    while (badges.firstChild) badges.removeChild(badges.firstChild);
  }

  function drawBoard(darts) {
    clearBoard();
    var spots = {};
    darts.forEach(function (dart, i) {
      var t = target(dart);
      t.wedge.forEach(function (id) { document.getElementById(id).classList.add('wedge'); });
      t.ids.forEach(function (id) { document.getElementById(id).classList.add('lit'); });
      // One badge per wedge (or the bull), listing every dart thrown there: 160 is 1·2·3 on 20.
      var key = t.wedge.length ? dart.slice(1) : 'bull';
      if (spots[key]) spots[key].label += '·' + (i + 1);
      else spots[key] = { x: t.x, y: t.y, label: String(i + 1) };
    });
    Object.keys(spots).forEach(function (k) {
      var s = spots[k];
      var w = 15 + 9 * (s.label.length - 1);
      var g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'badge');
      g.setAttribute('transform', 'translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ')');
      var rect = document.createElementNS(SVGNS, 'rect');
      rect.setAttribute('x', -w); rect.setAttribute('y', -15);
      rect.setAttribute('width', 2 * w); rect.setAttribute('height', 30); rect.setAttribute('rx', 15);
      var text = document.createElementNS(SVGNS, 'text');
      text.textContent = s.label;
      g.appendChild(rect); g.appendChild(text);
      badges.appendChild(g);
    });
  }

  function darts() {
    return parseInt(document.querySelector('input[name="darts"]:checked').value, 10);
  }

  function render() {
    var raw = input.value.replace(/\D/g, '');
    if (raw !== input.value) input.value = raw;
    var n = raw === '' ? NaN : parseInt(raw, 10);
    var d = darts();
    var a = core.answer(n, d);

    route.innerHTML = '';
    alts.innerHTML = '';
    altsWrap.hidden = true;
    status.textContent = '';
    kicker.hidden = a.kind !== 'checkout';
    boardTitle.textContent = fill(S.boardLabel, { n: raw || '' });

    if (a.kind === 'checkout') {
      var best = a.routes[0];
      best.forEach(function (dart, i) {
        var li = document.createElement('li');
        li.innerHTML = '<span class="which"></span><span class="aim"></span>';
        li.firstChild.textContent = fill(S.dart, { n: i + 1 });
        li.lastChild.textContent = dart;
        route.appendChild(li);
      });
      drawBoard(best);
      if (a.routes.length > 1) {
        a.routes.slice(1).forEach(function (r) {
          var li = document.createElement('li');
          li.textContent = r.join(' ');
          alts.appendChild(li);
        });
        altsWrap.hidden = false;
      }
      return;
    }

    clearBoard();
    if (a.kind === 'noFinish') {
      status.textContent = S.noFinish[d] + (a.leave ? ' ' + fill(S.leave, { s: a.leave.score, n: a.leave.leave }) : '');
    } else {
      status.textContent = fill(S[a.kind], { n: n });
    }
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', function () { input.select(); });
  var radios = document.querySelectorAll('input[name="darts"]');
  for (var i = 0; i < radios.length; i++) radios[i].addEventListener('change', render);
  document.getElementById('print').addEventListener('click', function () { window.print(); });
  render();
})();
