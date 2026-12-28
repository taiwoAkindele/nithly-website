import './nithly.css';
import './styles.css';
import './motion.css';

const header = document.querySelector<HTMLElement>('.site-header');
const menu = document.querySelector<HTMLButtonElement>('.menu-btn');
const products = document.querySelector<HTMLDetailsElement>('.products-menu');
const nav = document.querySelector<HTMLElement>('#navigation');
if (header && menu && products && nav) {
  const mobile = matchMedia('(max-width: 900px)');
  const close = () => {
    products.open = false;
    menu.setAttribute('aria-expanded', 'false');
  };
  menu.addEventListener('click', () => {
    if (menu.getAttribute('aria-expanded') === 'true') close();
    else menu.setAttribute('aria-expanded', 'true');
  });
  mobile.addEventListener('change', close);
  document.addEventListener('pointerdown', (event) => {
    if (!(event.target instanceof Node)) return;
    if (!header.contains(event.target)) close();
    else if (!products.contains(event.target)) products.open = false;
  });
  document.addEventListener('focusin', (event) => {
    if (!(event.target instanceof Node)) return;
    if (!header.contains(event.target)) close();
    else if (!products.contains(event.target)) products.open = false;
  });
  header.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (products.open) {
      products.open = false;
      products.querySelector('summary')?.focus();
    } else if (mobile.matches) {
      close();
      menu.focus();
    }
  });
  window.addEventListener('pageshow', close);
  const update = () => header.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', update, { passive: true });
  update();
  header.classList.add('enhanced');
}

const consent = document.querySelector<HTMLElement>('[data-consent]');
if (consent) void import('./consent').then(({ connectConsent }) => connectConsent(consent));

const form = document.querySelector<HTMLFormElement>('form[data-kind]');
if (form) void import('./forms/client').then(({ connectForm }) => connectForm(form));

if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      observer.unobserve(entry.target);
    }
  });
  document
    .querySelectorAll('.triptych, .capability, .convergence')
    .forEach((element) => observer.observe(element));
}
