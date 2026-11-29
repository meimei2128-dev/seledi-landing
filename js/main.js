(() => {
  document.documentElement.classList.add('js');

  /* nav: scrolled border */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* mobile menu */
  const burger = document.getElementById('navBurger');
  const links = document.getElementById('navLinks');
  const setMenu = (open) => {
    links.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  burger.addEventListener('click', () => setMenu(!links.classList.contains('is-open')));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* reveal on scroll */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* FAQ: only one open at a time */
  const faqs = document.querySelectorAll('.faq details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* reviews carousel */
  const track = document.getElementById('reviewTrack');
  const step = () => {
    const card = track.querySelector('.review');
    return card ? card.getBoundingClientRect().width + 20 : track.clientWidth;
  };
  document.getElementById('revPrev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  document.getElementById('revNext').addEventListener('click', () => {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step(), behavior: 'smooth' });
  });

  /* toast */
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-show'), 3200);
  };

  /* UTM link builder — values from the "채널·UTM 기준" table */
  const CHANNELS = [
    ['블로그 · 게시글', 'naver', 'blog', 'blog', 'blog_post'],
    ['지식인 · 답글', 'naver', 'kin', 'kin', 'kin_reply'],
    ['파워콘텐츠 · 게시글', 'naver', 'pwrconts', 'powercontent', 'powercontent_post'],
    ['인스타그램 · 숏폼', 'instagram', 'social', 'instagram', 'instagram_shortform'],
    ['인스타그램 · 게시글', 'instagram', 'social', 'instagram', 'instagram_post'],
    ['인스타그램 · 스토리', 'instagram', 'social', 'instagram', 'instagram_story'],
    ['유튜브 · 롱폼', 'youtube', 'video', 'youtube', 'youtube_longform'],
    ['유튜브 · 숏폼', 'youtube', 'video', 'youtube', 'youtube_shortform'],
    ['틱톡 · 숏폼', 'tiktok', 'social', 'tiktok', 'tiktok_shortform'],
    ['페이스북 · 게시글', 'facebook', 'social', 'facebook', 'facebook_post'],
    ['페이스북 · 숏폼', 'facebook', 'social', 'facebook', 'facebook_shortform'],
    ['페이스북 · 스토리', 'facebook', 'social', 'facebook', 'facebook_story'],
    ['카카오 · 게시글', 'kakao', 'social', 'kakao', 'kakao_post'],
    ['스레드 · 게시글', 'threads', 'social', 'threads', 'threads_post'],
    ['스레드 · 숏폼', 'threads', 'social', 'threads', 'threads_shortform'],
    ['노션 · 게시글', 'notion', 'content', 'notion', 'notion_post'],
    ['문자 (SMS·LMS·MMS)', 'sms', 'sms', 'sms', 'sms_message'],
  ];
  const sel = document.getElementById('utmChannel');
  const base = document.getElementById('utmBase');
  const month = document.getElementById('utmMonth');
  const content = document.getElementById('utmContent');
  const out = document.getElementById('utmOut');
  const copyBtn = document.getElementById('utmCopy');
  const msg = document.getElementById('formMsg');
  const EMPTY = out.textContent;
  const now = new Date();
  month.value = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  CHANNELS.forEach(([label], i) => sel.add(new Option(label, String(i))));

  const slug = (s) => s.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_\-가-힣]/g, '');
  const build = () => {
    const [, source, medium, prefix, contentBase] = CHANNELS[Number(sel.value)];
    let url;
    try { url = new URL(base.value.trim()); } catch { url = null; }
    const okBase = !!url && /^https?:$/.test(url.protocol);
    const okMonth = /^\d{6}$/.test(month.value.trim());
    base.classList.toggle('is-invalid', base.value.trim() !== '' && !okBase);
    month.classList.toggle('is-invalid', !okMonth);
    if (!okBase || !okMonth) {
      out.textContent = EMPTY; out.classList.add('is-empty');
      return null;
    }
    const extra = slug(content.value);
    url.searchParams.set('utm_source', source);
    url.searchParams.set('utm_medium', medium);
    url.searchParams.set('utm_campaign', `${prefix}_${month.value.trim()}`);
    url.searchParams.set('utm_content', extra ? `${contentBase}_${extra}` : contentBase);
    out.textContent = url.toString(); out.classList.remove('is-empty');
    return url.toString();
  };
  out.classList.add('is-empty');
  [sel, base, month, content].forEach((el) => el.addEventListener('input', () => { msg.textContent = ''; build(); }));
  document.getElementById('utmForm').addEventListener('submit', (e) => e.preventDefault());

  copyBtn.addEventListener('click', async () => {
    const link = build();
    if (!link) {
      msg.textContent = !base.value.trim() || base.classList.contains('is-invalid')
        ? '랜딩 URL을 https://로 시작하는 주소로 입력해 주세요.'
        : '캠페인 기준월은 YYYYMM 6자리로 입력해 주세요.';
      (base.classList.contains('is-invalid') || !base.value.trim() ? base : month).focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      showToast('추적 링크를 복사했어요.');
    } catch {
      const r = document.createRange(); r.selectNodeContents(out);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      showToast('링크를 선택해 두었어요. Cmd/Ctrl+C로 복사하세요.');
    }
  });
})();
