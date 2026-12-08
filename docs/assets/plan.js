/* 기획서·결과 보고서 공용 스크립트 — 폰 프레임, 화면 고르기, [시안 | 실제] 전환, 목차 표시.

   마크업 (화면 여러 장을 한 프레임에):
   <figure class="shot" data-compare>
     <div data-name="홈" data-design="…/home-body.jpg" data-tab="…/home-tab.jpg" data-real="…/real/home.jpg"></div>
     <div data-name="회차 상세" data-design="…/round-detail.jpg"></div>
   </figure>

   - data-compare 가 있으면(결과 보고서) 시안과 실제를 두 프레임으로 나란히 보여 준다.
   - data-design-light / data-tab-light / data-real-light 가 있으면 [다크 | 라이트] 전환 버튼을 보여 준다.
   - data-tab 은 시안의 하단 탭 바 이미지다. 화면이 길어 스크롤해도 실제 앱처럼 프레임 하단에 고정된다.
   - data-marks 는 시안 위 번호 표식 위치(이미지 가로·세로 %)다. 화면 설계서의 설명 표 번호와 맞춘다.
   - 세로로 긴 시안은 프레임 안에서 스크롤한다. */
{
  const shots = [...document.querySelectorAll('.shot')].map(fig => {
    const items = [...fig.querySelectorAll(':scope > div[data-name]')].map(d => ({
      name: d.dataset.name, design: d.dataset.design || '', tab: d.dataset.tab || '', real: d.dataset.real || '',
      designLight: d.dataset.designLight || '', tabLight: d.dataset.tabLight || '', realLight: d.dataset.realLight || '',
      marks: (d.dataset.marks || '').split(';').filter(Boolean).map(p => p.split(',').map(Number))
    }));
    const compare = 'compare' in fig.dataset;
    fig.textContent = '';
    const bar = document.createElement('div');
    bar.className = 'shotbar';
    const themed = items.some(it => it.designLight || it.realLight);
    if (themed) bar.insertAdjacentHTML('beforeend', '<div class="seg theme" role="group" aria-label="다크와 라이트 전환"><button type="button" data-theme="dark">다크</button><button type="button" data-theme="light">라이트</button></div>');
    if (items.length > 1) {
      const pick = document.createElement('div');
      pick.className = 'pick';
      pick.setAttribute('role', 'group');
      pick.setAttribute('aria-label', '화면 고르기');
      items.forEach((it, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = it.name; b.dataset.i = i;
        pick.appendChild(b);
      });
      bar.appendChild(pick);
    }
    if (bar.children.length) fig.appendChild(bar);
    // 결과 보고서(data-compare)는 시안과 실제를 나란히 두 프레임으로, 기획서는 시안 한 프레임
    const wrap = document.createElement('div');
    wrap.className = compare ? 'panes' : 'pane-one';
    fig.appendChild(wrap);
    const panes = (compare ? [['design', '시안'], ['real', '실제']] : [['design', '']]).map(([mode, label]) => {
      const box = document.createElement('div');
      box.className = 'pane';
      if (label) box.insertAdjacentHTML('beforeend', '<b class="plabel">' + label + '</b>');
      const phone = document.createElement('div');
      phone.className = 'phone';
      const view = document.createElement('div');
      view.className = 'view';
      view.tabIndex = 0;
      phone.appendChild(view);
      box.appendChild(phone);
      const cap = document.createElement('p');
      box.appendChild(cap);
      wrap.appendChild(box);
      return { mode, view, cap };
    });
    const s = { fig, items, compare, i: 0, theme: 'dark', panes };
    bar.querySelectorAll('.seg.theme button').forEach(b => b.addEventListener('click', () => { s.theme = b.dataset.theme; render(s); }));
    bar.querySelectorAll('.pick button').forEach(b => b.addEventListener('click', () => { s.i = +b.dataset.i; render(s); }));
    panes.forEach(pn => pn.view.addEventListener('keydown', e => {
      if (items.length < 2) return;
      if (e.key === 'ArrowRight') { s.i = (s.i + 1) % items.length; render(s); }
      if (e.key === 'ArrowLeft') { s.i = (s.i + items.length - 1) % items.length; render(s); }
    }));
    return s;
  });

  function img(src, alt) {
    const el = document.createElement('img');
    el.src = src; el.alt = alt; el.loading = 'lazy';
    return el;
  }

  function paint(s, pn, it) {
    const use = pn.mode;
    const base = it[use];
    const lightSrc = use === 'design' ? it.designLight : it.realLight;
    const light = s.theme === 'light' && !!lightSrc;
    const src = light ? lightSrc : base, tabSrc = light ? (it.tabLight || it.tab) : it.tab;
    const v = pn.view;
    v.classList.toggle('light', !!light);
    // 실제 캡처는 바텀탭이 이미지에 들어 있는 한 화면짜리라 스크롤 없이 프레임에 꼭 맞춘다
    v.classList.toggle('still', use === 'real' && !!base);
    v.textContent = '';
    v.scrollTop = 0;
    const scr = document.createElement('div');
    scr.className = 'scr';
    if (base) {
      // 시안 위 번호 표식: data-marks="x,y;x,y" (이미지 기준 %), 설명 표의 번호와 맞춘다
      const pos = document.createElement('div');
      pos.className = 'pos';
      pos.appendChild(img(src, it.name + (use === 'design' ? ' 디자인 시안' : ' 실제 앱 화면') + (light ? ' (라이트)' : '')));
      if (use === 'design') it.marks.forEach(([x, y], n) => {
        const m = document.createElement('i');
        m.className = 'no';
        m.textContent = n + 1;
        // 프레임 가장자리에서 잘리지 않도록 좌우는 안쪽 22px, 위아래는 13px 이내로 붙잡는다
        m.style.left = 'clamp(22px, ' + x + '%, calc(100% - 22px))';
        m.style.top = 'clamp(13px, ' + y + '%, calc(100% - 13px))';
        m.setAttribute('aria-hidden', 'true');
        pos.appendChild(m);
      });
      scr.appendChild(pos);
      if (use === 'design' && tabSrc) {
        const fill = document.createElement('div');
        fill.className = 'fill';
        scr.appendChild(fill);
        const t = img(tabSrc, '');
        t.className = 'tabbar';
        scr.appendChild(t);
      }
    } else {
      const d = document.createElement('div');
      d.className = 'empty';
      d.textContent = use === 'design' ? '시안 없음 · 개발 중 추가한 화면' : '실제 캡처 없음';
      scr.appendChild(d);
    }
    v.appendChild(scr);
    let note = use === 'design' ? 'Figma 디자인 시안' : 'iOS 시뮬레이터 캡처';
    if (base) note += ' · ' + (light ? '라이트' : '다크') + (s.theme === 'light' && !lightSrc ? ' (테마와 무관하게 고정)' : '');
    pn.cap.textContent = base ? note : '';
    return !!lightSrc;
  }

  function render(s) {
    const it = s.items[s.i];
    const anyLight = s.panes.map(pn => paint(s, pn, it)).some(Boolean);
    s.fig.querySelectorAll('.seg.theme button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.theme === (s.theme === 'light' && anyLight ? 'light' : 'dark')));
      b.disabled = b.dataset.theme === 'light' && !anyLight;
    });
    s.fig.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === s.i)));
  }

  shots.forEach(render);

  // 주요 화면 묶음: 이미지에 data-light 가 있으면 [다크 | 라이트] 전환
  document.querySelectorAll('.reel').forEach(reel => {
    const imgs = [...reel.querySelectorAll('img[data-light]')];
    if (!imgs.length) return;
    imgs.forEach(im => { im.dataset.dark = im.getAttribute('src'); });
    const seg = document.createElement('div');
    seg.className = 'seg theme reelbar';
    seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '다크와 라이트 전환');
    seg.innerHTML = '<button type="button" data-theme="dark" aria-pressed="true">다크</button><button type="button" data-theme="light" aria-pressed="false">라이트</button>';
    seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const lt = b.dataset.theme === 'light';
      imgs.forEach(im => { im.src = lt ? im.dataset.light : im.dataset.dark; });
      reel.querySelectorAll('figcaption[data-light-cap]').forEach(fc => { fc.dataset.darkCap = fc.dataset.darkCap || fc.textContent; fc.textContent = lt ? fc.dataset.lightCap : fc.dataset.darkCap; });
      seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      reel.classList.toggle('light', lt);
    }));
    reel.before(seg);
  });

  // 목차: 지금 읽는 절 표시
  const links = [...document.querySelectorAll('.toc a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && secs.length) {
    const tocObserver = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    secs.forEach(sec => tocObserver.observe(sec));
  }
}
