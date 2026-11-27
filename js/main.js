document.documentElement.classList.add('js');
window.lucide?.createIcons();

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = window.matchMedia('(max-width: 760px)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const heroStage = document.querySelector('.hero-stage');
const heroMedia = document.querySelector('.hero-media');
const portrait = document.querySelector('.hero-photo');
const corners = [...document.querySelectorAll('.hero-corner')];
const signature = document.querySelector('.hero-signature');
const inkPaths = [...signature.querySelectorAll('[data-ink]')];
const inkLengths = inkPaths.map(path => path.getTotalLength());
inkPaths.forEach((path, i) => {
  path.style.strokeDasharray = inkLengths[i];
  path.style.strokeDashoffset = inkLengths[i];
});
const inkTotal = inkLengths.reduce((sum, length) => sum + length, 0);
const signatureFinish = signature.querySelector('.signature-finish');
const marquee = document.querySelector('.hero-marquee');
const workLink = document.querySelector('.hero-work-link');
const ambientField = document.querySelector('#ambient-field');
// Hero progress follows the scroll position through a critically damped spring,
// so discrete wheel ticks become continuous pen motion instead of start-stop jumps.
let inkProgress = 0;
let inkVelocity = 0;
let inkTime = 0;
const inkSpring = 10;
function followScroll(target, time) {
  const dt = inkTime ? Math.min(.05, Math.max(0, (time - inkTime) / 1000)) : 1 / 60;
  inkTime = time;
  const offset = inkProgress - target;
  const decay = Math.exp(-inkSpring * dt);
  const pull = inkVelocity + inkSpring * offset;
  inkProgress = target + (offset + pull * dt) * decay;
  inkVelocity = (inkVelocity - inkSpring * pull * dt) * decay;
  if (motion.matches || (Math.abs(inkProgress - target) < .0002 && Math.abs(inkVelocity) < .002)) {
    inkProgress = target;
    inkVelocity = 0;
  }
}
function writeSignature(progress) {
  // Gentle ease at both ends: the pen lifts off and lands softly, with an even pace in between.
  const linear = clamp((progress - .3) / .55);
  const amount = linear * .82 + linear * linear * (3 - 2 * linear) * .18;
  let remaining = amount * inkTotal;
  inkPaths.forEach((path, i) => {
    const stroke = clamp(remaining / inkLengths[i]);
    path.style.strokeDashoffset = inkLengths[i] * (1 - stroke);
    path.style.opacity = String(clamp(stroke * inkLengths[i] / 24));
    remaining -= inkLengths[i];
  });
  const finish = clamp((amount - .92) / .08);
  signatureFinish.setAttribute('opacity', String(finish * finish * (3 - 2 * finish)));
}
const scrollProgress = document.querySelector('.scroll-progress');
const projectCards = [...document.querySelectorAll('.project-card')];
let framePending = false;
let frameIdle = true;
let language = 'zh';

const about = document.querySelector('.about');
const dots = document.createElement('canvas');
dots.className = 'about-dots';
dots.setAttribute('aria-hidden', 'true');
const dotContext = dots.getContext('2d');
if (dotContext) {
  about.prepend(dots);
  about.classList.add('has-moving-dots');
  let dotFrame = 0, visible = false, previous = 0, width = 0, height = 0, drift = 0;
  function drawDots(time = 0) {
    dotFrame = 0;
    if (time - previous >= 32 || !time) {
      previous = time;
      const t = motion.matches ? 0 : time / 1000;
      const spacing = mobile.matches ? 28 : 40;
      drift += ((motion.matches ? 0 : window.scrollY * .06) - drift) * .08;
      dotContext.clearRect(0, 0, width, height);
      for (let row = -spacing; row < height + spacing; row += spacing) {
        const y = row + spacing / 2 - drift % spacing;
        const edge = clamp(Math.min(y / (height * .18), (height - y) / (height * .3)));
        const fade = edge * edge * (3 - 2 * edge);
        for (let x = spacing / 2; x < width; x += spacing) {
          const phase = x * .027 + (y + drift) * .019;
          const dx = Math.sin(t * .55 + phase) * 2.4;
          const dy = Math.cos(t * .43 + x * .016 - y * .025) * 2.4;
          dotContext.fillStyle = `rgba(185,179,173,${(.43 + Math.sin(t * .4 + phase) * .09) * fade})`;
          dotContext.beginPath();
          dotContext.arc(x + dx, y + dy, 1.7, 0, Math.PI * 2);
          dotContext.fill();
        }
      }
    }
    if (visible && !document.hidden && !motion.matches) dotFrame = requestAnimationFrame(drawDots);
  }
  function updateDots() {
    cancelAnimationFrame(dotFrame);
    previous = 0;
    drawDots();
  }
  new ResizeObserver(() => {
    width = about.clientWidth; height = about.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    dots.width = Math.round(width * ratio); dots.height = Math.round(height * ratio);
    dotContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    updateDots();
  }).observe(about);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateDots(); }).observe(about);
  document.addEventListener('visibilitychange', updateDots);
  motion.addEventListener('change', updateDots);
}

const translations = [...document.querySelectorAll('[data-en]')].map(element => ({
  element, zh: element.textContent, en: element.dataset.en,
}));

function setLanguage(next) {
  language = next === 'en' ? 'en' : 'zh';
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  translations.forEach(({ element, zh, en }) => { element.textContent = language === 'en' ? en : zh; });
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  });
  try { localStorage.setItem('portfolio-language', language); } catch { /* Storage may be disabled in private browsing. */ }
  scheduleFrame();
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.lang)));

const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.mobile-menu');
function closeMenu(returnFocus = false) {
  menu.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', '打开导航 / Open navigation');
  if (returnFocus) menuToggle.focus({ preventScroll: true });
}
menuToggle.addEventListener('click', () => {
  const open = menu.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? '关闭导航 / Close navigation' : '打开导航 / Open navigation');
});
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  const target = document.querySelector(link.hash);
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  closeMenu();
}));
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) closeMenu();
});
document.addEventListener('pointerdown', event => { if (!header.contains(event.target)) closeMenu(); });

document.querySelectorAll('[data-reveal-title]').forEach(title => {
  let index = 0;
  [...title.childNodes].forEach(node => {
    if (node.nodeType !== Node.TEXT_NODE) return;
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).filter(Boolean).forEach(word => {
      if (/^\s+$/.test(word)) { fragment.append(document.createTextNode(word)); return; }
      const wrapper = document.createElement('span');
      const inner = document.createElement('span');
      wrapper.className = 'title-word';
      wrapper.style.setProperty('--word-index', index++);
      inner.textContent = word;
      wrapper.append(inner);
      fragment.append(wrapper);
    });
    node.replaceWith(fragment);
  });
});
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-revealed');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: .12, rootMargin: '0px 0px -4% 0px' });
document.querySelectorAll('[data-reveal],[data-reveal-title]').forEach(element => revealObserver.observe(element));

const letterButtons = [...document.querySelectorAll('.letter-cell')];
const letterGrid = document.querySelector('.letter-grid');
let pinnedLetter = null;
function showLetter(index) {
  letterButtons.forEach((button, i) => {
    const active = i === index;
    button.classList.toggle('is-active', active);
    button.classList.toggle('is-muted', !mobile.matches && index !== null && i !== index && i % 3 === index % 3);
    button.setAttribute('aria-expanded', String(active));
    button.querySelector('.letter-detail').setAttribute('aria-hidden', String(!active));
  });
}
letterButtons.forEach((button, index) => {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !mobile.matches) showLetter(index);
  });
  button.addEventListener('pointerleave', () => {
    if (!mobile.matches && !button.matches(':focus-visible')) showLetter(pinnedLetter);
  });
  button.addEventListener('focus', () => showLetter(index));
  button.addEventListener('click', () => {
    pinnedLetter = !mobile.matches && pinnedLetter === index ? null : index;
    showLetter(pinnedLetter);
  });
  button.addEventListener('keydown', event => {
    const offsets = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const next = (index + offsets[event.key] + letterButtons.length) % letterButtons.length;
    pinnedLetter = next;
    letterButtons[next].focus({ preventScroll: true });
    showLetter(next);
  });
});
document.addEventListener('pointerdown', event => {
  if (!mobile.matches && !letterGrid.contains(event.target)) { pinnedLetter = null; showLetter(null); }
});
function resetLetterLayout() { pinnedLetter = mobile.matches ? 0 : null; showLetter(pinnedLetter); }
mobile.addEventListener('change', resetLetterLayout);
resetLetterLayout();

const mosaics = [...document.querySelectorAll('.mosaic-image')].map(element => {
  const cover = document.createElement('div');
  cover.className = 'mosaic-cover';
  cover.setAttribute('aria-hidden', 'true');
  const tiles = Array.from({ length: 96 }, (_, index) => {
    const tile = document.createElement('span');
    cover.append(tile);
    return { element: tile, threshold: ((index * 37) % 97) / 97 };
  });
  element.append(cover);
  return { element, tiles, cleared: -1 };
});

function renderScroll(time = performance.now()) {
  framePending = false;
  const height = window.innerHeight;
  const heroRect = hero.getBoundingClientRect();
  const travel = Math.max(1, heroRect.height - heroStage.offsetHeight);
  const p = motion.matches ? 0 : clamp(-heroRect.top / travel);
  if (frameIdle) inkTime = 0;
  followScroll(p, time);
  const smooth = value => { const t = clamp(value); return t * t * t * (t * (t * 6 - 15) + 10); };
  const q = smooth(inkProgress / .3);
  const nextCardTops = projectCards.map((_, i) => projectCards[i + 1]?.getBoundingClientRect().top ?? Infinity);
  const mosaicProgress = mosaics.map(({ element }) => motion.matches ? 1 : clamp((height * .92 - element.getBoundingClientRect().top) / (height * .65)));
  const total = document.documentElement.scrollHeight - height;
  header.classList.toggle('is-scrolled', window.scrollY > 80);
  ambientField.style.transform = motion.matches ? 'none' : `translateY(${Math.sin(window.scrollY / 1800) * 28}px)`;
  scrollProgress.style.transform = `scaleX(${total > 0 ? clamp(window.scrollY / total) : 0})`;
  marquee.style.opacity = String(q);
  portrait.style.transform = `scale(${1 - .38 * q})`;
  portrait.classList.toggle('is-animating', !motion.matches && heroRect.bottom > 0 && heroRect.top <= 0);
  corners.forEach(corner => {
    corner.style.opacity = String(1 - smooth(inkProgress / .18));
    corner.style.transform = `translateY(${18 * smooth(inkProgress / .18)}px)`;
  });
  workLink.tabIndex = p > .2 ? -1 : 0;
  signature.style.opacity = String(smooth((inkProgress - .24) / .08));
  writeSignature(inkProgress);
  frameIdle = inkProgress === p;
  if (!frameIdle) scheduleFrame();
  projectCards.forEach((card, index) => {
    const amount = motion.matches || mobile.matches ? 0 : clamp((height * .74 - nextCardTops[index]) / (height * .5));
    card.style.setProperty('--stack-scale', 1 - amount * .035);
  });
  mosaics.forEach((mosaic, index) => {
    if (mosaic.cleared === mosaicProgress[index]) return;
    mosaic.cleared = mosaicProgress[index];
    mosaic.tiles.forEach(tile => tile.element.classList.toggle('is-cleared', mosaic.cleared >= tile.threshold));
  });
}
function scheduleFrame() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(renderScroll);
}
window.addEventListener('scroll', scheduleFrame, { passive: true });
window.addEventListener('resize', scheduleFrame, { passive: true });
motion.addEventListener('change', scheduleFrame);
window.addEventListener('load', scheduleFrame);
document.fonts?.ready.then(scheduleFrame);
try { if (localStorage.getItem('portfolio-language') === 'en') setLanguage('en'); } catch { /* Default language remains available without storage. */ }
scheduleFrame();

const stage = document.querySelector('.capability-stage');
const capabilityList = document.querySelector('.capability-list');
const capabilityCards = [...document.querySelectorAll('.capability-card')];
let nativeIndex = 0;
function selectNativeCapability(index, behavior = motion.matches ? 'instant' : 'smooth') {
  nativeIndex = (index + capabilityCards.length) % capabilityCards.length;
  const bounds = capabilityCards[nativeIndex].getBoundingClientRect();
  const listBounds = capabilityList.getBoundingClientRect();
  capabilityList.scrollTo({ left: capabilityList.scrollLeft + bounds.left - listBounds.left - (listBounds.width - bounds.width) / 2, behavior });
  capabilityCards.forEach((card, i) => card.setAttribute('aria-pressed', String(i === nativeIndex)));
  document.querySelector('#capability-index').textContent = String(nativeIndex + 1).padStart(2, '0');
}
stage.addEventListener('capability-native', event => selectNativeCapability(event.detail, 'instant'));
stage.querySelector('.previous').addEventListener('click', () => { if (stage.dataset.renderer !== 'three') selectNativeCapability(nativeIndex - 1); });
stage.querySelector('.next').addEventListener('click', () => { if (stage.dataset.renderer !== 'three') selectNativeCapability(nativeIndex + 1); });
capabilityCards.forEach((card, index) => card.addEventListener('click', () => { if (stage.dataset.renderer !== 'three') selectNativeCapability(index); }));
stage.addEventListener('keydown', event => {
  if (stage.dataset.renderer === 'three' || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  selectNativeCapability(nativeIndex + (event.key === 'ArrowRight' ? 1 : -1));
  if (capabilityCards.includes(document.activeElement)) capabilityCards[nativeIndex].focus({ preventScroll: true });
});
capabilityList.addEventListener('scroll', () => {
  if (stage.dataset.renderer === 'three') return;
  const rect = capabilityList.getBoundingClientRect();
  const middle = rect.left + rect.width / 2;
  let nearest = Infinity;
  capabilityCards.forEach((card, index) => {
    const bounds = card.getBoundingClientRect();
    const distance = Math.abs(bounds.left + bounds.width / 2 - middle);
    if (distance < nearest) { nearest = distance; nativeIndex = index; }
  });
  capabilityCards.forEach((card, index) => card.setAttribute('aria-pressed', String(index === nativeIndex)));
  document.querySelector('#capability-index').textContent = String(nativeIndex + 1).padStart(2, '0');
}, { passive: true });

const dialogOpeners = new WeakMap();
function openCase(id, opener) {
  const dialog = document.getElementById(id);
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;
  document.querySelectorAll('dialog[open]').forEach(openDialog => openDialog.close());
  dialogOpeners.set(dialog, opener);
  dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('dialog-open');
}
document.querySelectorAll('[data-open-case]').forEach(button => button.addEventListener('click', () => openCase(button.dataset.openCase, button)));
document.querySelectorAll('.case-dialog').forEach(dialog => {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.toggle('dialog-open', Boolean(document.querySelector('dialog[open]')));
    dialogOpeners.get(dialog)?.focus({ preventScroll: true });
    scheduleFrame();
  });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (menu.classList.contains('is-open')) closeMenu(true);
  if (!mobile.matches) { pinnedLetter = null; showLetter(null); }
});

let toastTimer;
function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('is-visible'), 2600);
}
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(button.dataset.copy);
    toast(language === 'en' ? 'Copied to clipboard' : '已复制');
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(button.querySelector('strong'));
    selection.removeAllRanges();
    selection.addRange(range);
    toast(language === 'en' ? 'Text selected. Copy it with your keyboard.' : '已选中文本，可手动复制');
  }
}));

const loadingMask = document.querySelector('.loading-mask');
if (motion.matches) loadingMask.remove();
else setTimeout(() => loadingMask.remove(), 2900);
