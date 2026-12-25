// The animated "How it works" diagram. Each story is a path for one request.
(function () {
  var svg = document.getElementById('flow');
  if (!svg) return;
  var $ = function (id) { return document.getElementById(id); };
  var all = [0, 1, 2, 3, 4, 5], plain = [0, 1, 5];
  var stories = [
    { name: 'A question', lane: 0, steps: all, to: 'm1', y: 200, tokens: 16, log: '200 model answered',
      text: 'The app signs in and asks a question. Region 1 checks it, swaps in the provider key and sends it to a model.' },
    { name: 'Hidden email', lane: 1, steps: all, to: 'm2', y: 265, tokens: 21, log: '200 email hidden',
      text: 'The question holds an email address. A redact rule replaces it, so the model only sees [EMAIL].' },
    { name: 'Blocked', lane: 0, steps: [0, 1, 2], stop: 2, log: 'refused: block rule',
      text: 'The question matches a block rule you wrote. It stops at step 3 and never reaches a model.' },
    { name: 'Over the limit', lane: 1, steps: [0, 1], stop: 1, log: '429 over the limit',
      text: 'This caller has used up the allowance. Both regions share one count in the cache, so switching regions does not help.' },
    { name: 'Tool call', lane: 0, steps: plain, to: 'mcp', y: 445, log: '200 tool result',
      text: 'An assistant calls a tool. It sees and uses only the tools it is allowed to.' },
    { name: 'Agent', lane: 1, steps: plain, to: 'a2a', y: 650, log: '200 agent task',
      text: 'One agent asks another to do a job. The same login, limits and logs apply.' },
    { name: 'API call', lane: 0, steps: plain, to: 'api', y: 75, log: '200 orders',
      text: 'An ordinary API request goes to your service through the same checks.' }
  ];
  // The same picture twice: side by side, or stacked on a narrow screen. These are the ways a request takes.
  var wide = {
    id: '', box: '0 0 1290 740', step: function (i) { return 525 + i * 66; }, left: 480, right: 900,
    sign: ['M115 320V104', 'M115 104V320'], go: 'M210 375H350', home: 'M270 375H210',
    enter: function (s) { var y = s.lane ? 465 : 285, f = s.lane ? 400 : 350; return ['M430 ' + f + 'C460 ' + f + ' 450 ' + y + ' 480 ' + y, 'M480 ' + y + 'C450 ' + y + ' 460 ' + f + ' 430 ' + f]; },
    y: function (s) { return s.lane ? 465 : 285; },
    out: function (s, y) { return ['M900 ' + y + 'V375C950 375 945 ' + s.y + ' 1005 ' + s.y, 'M1005 ' + s.y + 'C945 ' + s.y + ' 950 375 900 375V' + y]; }
  };
  var rows = { api: 555, m1: 627, m2: 627, mcp: 699, a2a: 771 };
  var tall = {
    id: 't-', box: '0 0 330 929', step: function (i) { return 50 + i * 46; }, left: 17, right: 313,
    sign: ['M140 32H190', 'M190 32H140'], go: 'M72 59V92', home: 'M72 92V59',
    enter: function (s) { var y = tall.y(s); return ['M72 146V165H17V' + y, 'M17 ' + y + 'V165H72V146']; },
    y: function (s) { return s.lane ? 350 : 252; },
    out: function (s, y) { return ['M313 ' + y + 'V' + rows[s.to] + 'H296', 'M296 ' + rows[s.to] + 'H313V' + y]; }
  };
  var narrow = matchMedia('(max-width: 1000px)'), way = wide;
  function part(id) { return $(way.id + id); }
  function both(id, text) { $(id).textContent = $('t-' + id).textContent = text; }
  var dot = $('dot'), pick = $('pick'), caption = $('caption');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 0, run = 0, used = 0, logs = [], auto = !still, visible = true;
  var probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');

  function travel(d, ms, mine, each) {
    return new Promise(function (done) {
      if (mine !== run) return;
      if (still) return done();
      probe.setAttribute('d', d);
      var length = probe.getTotalLength(), start = null;
      requestAnimationFrame(function frame(now) {
        if (mine !== run) return;
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / ms);
        probe.setAttribute('d', d);
        var p = probe.getPointAtLength(t * length);
        dot.setAttribute('cx', p.x);
        dot.setAttribute('cy', p.y);
        if (each) each(p);
        if (t < 1) requestAnimationFrame(frame); else done();
      });
    });
  }
  function wait(ms, mine) {
    return new Promise(function (done) { setTimeout(function () { if (mine === run) done(); }, ms); });
  }
  function clear() {
    svg.querySelectorAll('.on, .stop, .hit').forEach(function (e) { e.classList.remove('on', 'stop', 'hit'); });
    dot.setAttribute('cx', -20);
  }
  function record(story) {
    logs.unshift((story.lane ? 'region 2: ' : 'region 1: ') + story.log);
    logs = logs.slice(0, 4);
    logs.forEach(function (line, i) { both('log' + i, line); });
    used += story.tokens || 0;
    both('tokens', used + ' tokens used');
  }

  async function play(n) {
    var story = stories[n], mine = ++run;
    current = n;
    clear();
    Array.prototype.forEach.call(pick.children, function (b, i) { b.setAttribute('aria-pressed', i === n); });
    var title = document.createElement('strong');
    title.textContent = story.name + '. ';
    caption.replaceChildren(title, story.text);

    var y = way.y(story), enter = way.enter(story);
    var last = story.stop === undefined ? story.steps[story.steps.length - 1] : story.stop;
    function light(x) {
      story.steps.forEach(function (i) {
        if (i <= last && x >= way.step(i) - 4) part('s' + story.lane + '-' + i).classList.add(i === story.stop ? 'stop' : 'on');
      });
    }
    dot.style.fill = '';
    await travel(way.sign[0], 500, mine);
    await travel(way.sign[1], 500, mine);
    await travel(way.go, 400, mine);
    await travel(enter[0], 350, mine);
    var end = story.stop === undefined ? way.right : way.step(story.stop);
    await travel('M' + way.left + ' ' + y + 'H' + end, (end - way.left) / (way.right - way.left) * 1680, mine, function (p) { light(p.x); });
    light(end);
    part('n-redis').classList.add('hit');
    if (story.stop === undefined) {
      var out = way.out(story, y);
      await travel(out[0], 700, mine);
      part('n-' + story.to).classList.add('hit');
      await wait(700, mine);
      await travel(out[1], 700, mine);
    } else {
      dot.style.fill = '#ef4444';
      await wait(900, mine);
    }
    await travel('M' + end + ' ' + y + 'H' + way.left, 600, mine);
    await travel(enter[1], 300, mine);
    await travel(way.home, 300, mine);
    record(story);
    if (still) return;
    await wait(1800, mine);
    if (auto && visible) play((n + 1) % stories.length);
  }

  stories.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.name;
    b.onclick = function () { auto = false; play(i); };
    pick.appendChild(b);
  });
  function arrange() {
    way = narrow.matches ? tall : wide;
    svg.setAttribute('viewBox', way.box);
    svg.classList.toggle('stacked', way === tall);
    run++;
    clear();
    if (visible && !still) play(current);
  }
  // Play only while the diagram is on screen.
  visible = false;
  arrange();
  narrow.addEventListener('change', arrange);
  new IntersectionObserver(function (entries) {
    var now = entries[0].isIntersecting;
    if (now === visible) return;
    visible = now;
    if (now && auto) play(current); else if (!now) { run++; clear(); }
  }, { threshold: 0.3 }).observe(svg);
})();
