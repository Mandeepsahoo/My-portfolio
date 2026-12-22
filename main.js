const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const navLinks = [...links.querySelectorAll('a')];
const sections = navLinks.map((link) => document.querySelector(link.hash));

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
links.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;

  const wasOpen = menu.getAttribute('aria-expanded') === 'true';
  setMenu(false);
  if (wasOpen) {
    const destination = document.querySelector(link.hash);
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
const motionToggle = document.querySelector('.motion-toggle');
const visibleScenes = new Set();
const scenes = Array.from(document.querySelectorAll('.motion-frame'), (element) => ({
  element,
  foreground: element.closest('.role, .story-chapter, footer, .impact'),
}));
const progressBar = document.querySelector('.reading-progress');
const experience = document.querySelector('#experience');
const experienceHeading = experience.querySelector('.section-heading');
let paused = false;
let frame = 0;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function motionIsEnabled() {
  return motionPreference.matches && !paused;
}

function syncScene(element) {
  element.classList.toggle('is-playing', motionIsEnabled() && visibleScenes.has(element) && !document.hidden);
}

function updateMotion() {
  document.documentElement.classList.toggle('motion-ready', motionIsEnabled());
  motionToggle.hidden = !motionPreference.matches;
  motionToggle.textContent = paused ? 'Resume motion' : 'Pause motion';
  scenes.forEach(({ element }) => syncScene(element));
  scheduleScroll();
}

const sceneObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) visibleScenes.add(target);
    else visibleScenes.delete(target);
    syncScene(target);
  });
});
scenes.forEach(({ element }) => sceneObserver.observe(element));
motionToggle.addEventListener('click', () => {
  paused = !paused;
  updateMotion();
});
motionPreference.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);

function sceneProgress(bounds, viewport) {
  return clamp((viewport * 0.5 - bounds.top - bounds.height * 0.5) / viewport, -0.7, 0.7);
}

function renderScroll() {
  frame = 0;
  const viewport = window.innerHeight;
  const pageHeight = document.documentElement.scrollHeight - viewport;
  const active = sections.findLastIndex((section) => section.getBoundingClientRect().top < viewport * 0.35);
  const animate = motionIsEnabled();
  const headingTop = experience.getBoundingClientRect().top + parseFloat(getComputedStyle(experience).paddingTop);
  const headingHeight = experienceHeading.offsetHeight;
  const headingDepth = animate ? sceneProgress({ top: headingTop, height: headingHeight }, viewport) : 0;
  const offsets = scenes.map(({ element }) => {
    if (!animate) return { photo: 0, progress: 0 };
    const bounds = element.getBoundingClientRect();
    const progress = sceneProgress(bounds, viewport);
    return { photo: progress * Math.min(155, bounds.height * 0.16), progress };
  });

  progressBar.style.setProperty('--reading', pageHeight > 0 ? clamp(window.scrollY / pageHeight, 0, 1) : 0);
  experience.style.setProperty('--depth', headingDepth);
  navLinks.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  scenes.forEach(({ element, foreground }, index) => {
    const { photo, progress } = offsets[index];
    element.style.setProperty('--photo-y', photo + 'px');
    element.style.setProperty('--caption-y', progress * -17 + 'px');
    if (foreground) foreground.style.setProperty('--depth', progress);
  });
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(renderScroll);
}

window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
window.addEventListener('load', scheduleScroll);
updateMotion();
