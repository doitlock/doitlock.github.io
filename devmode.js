/* Dev Mode: 피그마 개발 모드처럼 마우스를 올린 요소의 크기·간격·CSS 값을 보여준다 */
(() => {
  const layer = document.createElement('div');
  layer.className = 'dm-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <div class="dm-box"></div>
    <span class="dm-size"></span>
    <div class="dm-gap"><span></span></div>
    <div class="dm-panel">
      <p class="dm-panel-bar"><b>Dev Mode</b><span>Inspect</span></p>
      <pre class="dm-code"></pre>
      <p class="dm-tip">Esc · 끄기</p>
    </div>`;
  document.body.appendChild(layer);

  const box = layer.querySelector('.dm-box');
  const size = layer.querySelector('.dm-size');
  const gap = layer.querySelector('.dm-gap');
  const code = layer.querySelector('.dm-code');
  const panel = layer.querySelector('.dm-panel');
  let on = false;
  let target = null;

  const hex = c => {
    const m = c.match(/\d+(\.\d+)?/g);
    if (!m) return c;
    if (m.length === 4 && +m[3] === 0) return 'transparent';
    const h = '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
    return m.length === 4 && +m[3] < 1 ? `${h} / ${Math.round(m[3] * 100)}%` : h;
  };
  const px = v => `${Math.round(parseFloat(v))}px`;
  const box4 = (cs, p) => {
    const v = ['Top', 'Right', 'Bottom', 'Left'].map(s => Math.round(parseFloat(cs[p + s])));
    if (v.every(n => n === 0)) return '';
    if (v[0] === v[2] && v[1] === v[3]) return v[0] === v[1] ? `${v[0]}px` : `${v[0]}px ${v[1]}px`;
    return v.map(n => n + 'px').join(' ');
  };
  const hasText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());

  // 인라인 조각(span, b 등)은 감싸는 블록 요소로 올려서 잡는다
  const pick = el => {
    while (el && el !== document.body) {
      if (el.closest('.dm-layer, .ide-head, .statusbar, .to-top, .cursor-tag, .dev-btn')) return null;
      const d = getComputedStyle(el).display;
      if (d !== 'inline' && d !== 'contents') return el;
      el = el.parentElement;
    }
    return null;
  };

  const name = el => {
    const cls = [...el.classList].filter(c => !/^(is-|swiper-slide-)/.test(c)).slice(0, 2);
    return el.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : '');
  };

  const draw = () => {
    if (!on || !target || !target.isConnected) { layer.classList.remove('is-show'); return; }
    const r = target.getBoundingClientRect();
    const cs = getComputedStyle(target);
    layer.classList.add('is-show');
    Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    size.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
    size.style.left = r.left + r.width / 2 + 'px';
    size.style.top = Math.min(r.bottom + 6, innerHeight - 60) + 'px';

    // 바로 위 형제 요소와의 세로 간격
    let prev = target.previousElementSibling;
    while (prev && (prev.offsetParent === null || getComputedStyle(prev).position === 'absolute')) prev = prev.previousElementSibling;
    const g = prev ? Math.round(r.top - prev.getBoundingClientRect().bottom) : 0;
    if (g > 0) {
      gap.style.display = 'block';
      Object.assign(gap.style, { left: r.left + Math.min(r.width / 2, 120) + 'px', top: r.top - g + 'px', height: g + 'px' });
      gap.firstElementChild.textContent = g;
    } else gap.style.display = 'none';

    const lines = [`<i>${name(target)}</i> {`];
    const add = (k, v) => v && lines.push(`  <b>${k}</b>: ${v};`);
    add('width', px(r.width));
    add('height', px(r.height));
    if (cs.display.includes('grid') || cs.display.includes('flex')) {
      add('display', cs.display);
      if (cs.gap && cs.gap !== 'normal' && cs.gap !== '0px') add('gap', cs.gap.split(' ').map(px).join(' '));
    }
    add('padding', box4(cs, 'padding'));
    if (hasText(target)) {
      const fam = cs.fontFamily.split(',')[0].replace(/"/g, '').replace(' Variable', '');
      add('font', `${cs.fontWeight} ${px(cs.fontSize)}/${cs.lineHeight === 'normal' ? 'normal' : (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2).replace(/\.?0+$/, '')} ${fam}`);
      add('color', hex(cs.color));
    }
    const bg = hex(cs.backgroundColor);
    if (bg !== 'transparent') add('background', bg);
    if (parseFloat(cs.borderRadius)) add('border-radius', px(cs.borderRadius));
    lines.push('}');
    code.innerHTML = lines.join('\n');

    // 패널이 고른 요소를 가리면 반대쪽(오른쪽)으로 옮긴다
    const pw = panel.offsetWidth + 32;
    const pTop = innerHeight - panel.offsetHeight - 60;
    panel.classList.toggle('is-right', r.left < pw && r.bottom > pTop && r.right < innerWidth - pw);
  };

  // 마우스를 쓰는 넓은 화면(PC)에서만 동작
  const desk = matchMedia('(hover: hover) and (min-width: 901px)');
  const set = v => {
    on = v && desk.matches;
    document.body.classList.toggle('dev-mode', on);
    document.querySelectorAll('.dev-btn').forEach(b => b.setAttribute('aria-pressed', on));
    if (!on) target = null;
    draw();
  };

  document.addEventListener('click', e => {
    if (e.target.closest('.dev-btn')) set(!on);
  });
  desk.addEventListener('change', () => { if (!desk.matches && on) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && on) set(false); });
  document.addEventListener('mousemove', e => {
    if (!on) return;
    const t = pick(e.target);
    if (t !== target) { target = t; draw(); }
  }, { passive: true });
  addEventListener('scroll', () => on && requestAnimationFrame(draw), { passive: true });
  addEventListener('resize', () => on && draw());
})();
