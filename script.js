{
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 63.99rem)');     // the same test the stylesheet hides the tags with

  /* The switches: each one flips its phone between two real captures. */
  for (const group of document.querySelectorAll('.switch')) {
    const phone = document.getElementById(group.dataset.for);
    const images = phone.querySelectorAll('img');
    const show = state => {
      phone.dataset.state = state;
      images.forEach((img, i) => { img.ariaHidden = String(i !== +state); });
      for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.state === String(state)));
    };
    group.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.state); });
    phone.addEventListener('click', () => show(phone.dataset.state === '1' ? 0 : 1));
    phone.style.cursor = 'pointer';
    show(0);
  }

  /* The market: seven illustrative lines, no real figures. Each ends at a dot with its asset mark. */
  const assets = [
    { name: 'Gold',      mark: 'Au', c: [237,194,92],  hi: '#F0D58A', lo: '#C29A3C', x: .90, y: .20, amp: 1.0, w: 2.6 },
    { name: 'Bitcoin',   mark: '₿', c: [242,163,58], hi: '#2E2E33', lo: '#1A1A1E', ink: '#F2A33A', x: .87, y: .31, amp: 1.5, w: 1.6 },
    { name: 'Silver',    mark: 'Ag', c: [225,230,240], hi: '#F1F2F5', lo: '#B4B9C4', x: .91, y: .42, amp: 1.1, w: 2.0 },
    { name: 'Platinum',  mark: 'Pt', c: [168,205,205], hi: '#E3EBEA', lo: '#A9B9B8', x: .86, y: .52, amp: .8, w: 1.4 },
    { name: 'Ethereum',  mark: 'Ξ',  c: [180,175,255], hi: '#2E2E33', lo: '#1A1A1E', ink: '#B4AFFF', x: .90, y: .62, amp: 1.3, w: 1.4 },
    { name: 'Palladium', mark: 'Pd', c: [205,195,230], hi: '#E9E6F1', lo: '#B3AEC4', x: .87, y: .72, amp: .8, w: 1.2 },
    { name: 'Copper',    mark: 'Cu', c: [224,140,92],  hi: '#EDB08A', lo: '#BE7347', x: .91, y: .82, amp: .9, w: 1.8 },
  ];
  const canvas = document.getElementById('market'), g = canvas.getContext('2d');
  const tags = document.getElementById('tags');
  for (const a of assets) {
    a.el = document.createElement('span');
    const b = document.createElement('b');
    b.textContent = a.mark;
    b.style.background = `linear-gradient(145deg, ${a.hi}, ${a.lo})`;
    if (a.ink) { b.style.color = a.ink; b.style.boxShadow = 'inset 0 0 0 .5px rgba(255,255,255,.2)'; }
    a.el.append(b, a.name);
    tags.append(a.el);
  }

  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const noise = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u - .5; };
  const price = (i, t) => noise(t * 1.3 + i * 91) * 1.5 + noise(t * 4 + i * 37) * .55 + noise(t * 13 + i * 53) * .16 + noise(t * 31 + i * 17) * .06;

  let W = 0, H = 0, visible = true, raf = 0, began = 0;
  const rgba = (c, a) => `rgba(${c}, ${a})`;

  function draw(now) {
    began ||= now;
    const t = still.matches ? 40 : 40 + (now - began) / 26000;
    const p = still.matches ? 1 : Math.min(1, (now - began) / 2200);
    const grow = 1 - (1 - p) ** 3;
    const narrow = small.matches, span = Math.max(W, 900);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    g.lineJoin = 'round';
    assets.forEach((a, i) => {
      const end = (narrow ? W * 1.02 : Math.min(W * a.x, W - a.el.offsetWidth - 8)) * grow, step = 5;   // the name stays on screen
      const base = H * (narrow ? .5 + a.y * .5 : a.y);
      const now0 = price(i, t);
      const y = x => {
        const back = (end - x) / span;                       // 0 at "now", grows into the past
        return base + H * .3 * back ** 1.15 * (1 - a.y * .9) - (price(i, t - back * 2.6) - now0 * .75) * H * (narrow ? .09 : .15) * a.amp;
      };
      const path = new Path2D();
      for (let x = -step; x < end; x += step) x < 0 ? path.moveTo(x, y(x)) : path.lineTo(x, y(x));
      const ey = y(end);
      path.lineTo(end, ey);

      const across = alpha => { const s = g.createLinearGradient(0, 0, W, 0); s.addColorStop(0, rgba(a.c, 0)); s.addColorStop(narrow ? .01 : .4, rgba(a.c, alpha * (narrow ? .35 : .1))); s.addColorStop(.6, rgba(a.c, alpha * .75)); s.addColorStop(1, rgba(a.c, alpha)); return s; };
      for (const [w, alpha] of [[22, .045], [9, .11], [a.w, .95]]) { g.lineWidth = w; g.strokeStyle = across(alpha); g.stroke(path); }

      if (!narrow) {
        const halo = g.createRadialGradient(end, ey, 0, end, ey, 26);
        halo.addColorStop(0, rgba(a.c, .6)); halo.addColorStop(1, rgba(a.c, 0));
        g.fillStyle = halo; g.fillRect(end - 26, ey - 26, 52, 52);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(end, ey, 3, 0, 7); g.fill();
        a.el.style.transform = `translate(${end}px, ${ey}px) translateY(-50%)`;
        a.el.style.opacity = Math.max(0, p * 3 - 2);
      }
    });
    raf = 0;
    if (visible && !still.matches) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

  const sizer = new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    wake();
  });
  sizer.observe(canvas);
  const watcher = new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; if (visible) wake(); });
  watcher.observe(canvas);
  still.addEventListener('change', wake);

  /* The hero phone turns a little towards the pointer. */
  const hero = document.getElementById('top'), phone = document.getElementById('hero-phone');
  hero.addEventListener('pointermove', e => {
    if (still.matches || e.pointerType !== 'mouse') return;
    phone.style.setProperty('--ry', `${-19 + (e.clientX / innerWidth - .5) * 12}deg`);
    phone.style.setProperty('--rx', `${7 - (e.clientY / innerHeight - .5) * 8}deg`);
  });
  hero.addEventListener('pointerleave', () => { phone.style.removeProperty('--ry'); phone.style.removeProperty('--rx'); });

  /* The gold line runs across the page and into the chart on the phone.
     In the capture the line enters the screen at 57.6% of its height. */
  const history = document.getElementById('history'), glass = document.querySelector('#gold-phone .glass');
  const join = () => {
    const s = history.getBoundingClientRect(), r = glass.getBoundingClientRect();
    const x = r.left - s.left + 1, y = r.top - s.top + r.height * .5765, u = r.height;
    /* A price walk that settles into the capture's own slope at the glass. */
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const k = i / 240, back = (1 - k) * x / u;             // distance from the glass, in screen heights
      const calm = Math.min(1, back / .22) ** 1.5;
      const fall = .27 * (1 - Math.exp(-back * 5.6));
      pts.push(`${(k * x).toFixed(1)} ${(y + u * (fall - price(3, back * 2.1 + 9) * .13 * calm)).toFixed(1)}`);
    }
    const d = 'M' + pts.join('L');
    document.getElementById('h-halo').setAttribute('d', d);
    document.getElementById('h-line').setAttribute('d', d);
    document.getElementById('h-area').setAttribute('d', `${d} V${y + u * .5} H0 Z`);
  };
  const joiner = new ResizeObserver(join);
  joiner.observe(history); joiner.observe(glass);
}
