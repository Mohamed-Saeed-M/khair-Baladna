// Small helpers to select elements
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

/* ---------- 1. Mobile menu ---------- */
$('#menu').addEventListener('click', () => {
  const open = $('#links').classList.toggle('open');
  $('#menu').setAttribute('aria-expanded', open);
});

/* ---------- 2. Dark mode (remembered) ---------- */
if (localStorage.getItem('theme') === 'dark') document.documentElement.classList.add('dark');
$('#theme').addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
});

/* ---------- 3. Cart saved in localStorage ---------- */
function loadCart() {
  try { return JSON.parse(localStorage.getItem('cart')) || []; }
  catch { return []; } // broken data: start with an empty cart
}
let cart = loadCart();

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  showCart();
}

function showCart() {
  $('.badge').textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  const list = $('#cart-list');
  if (!list) return; // we are not on the cart page

  list.innerHTML = cart.map((item) => `
    <li>
      <img src="${item.img}" alt="${item.name}">
      <span class="name">${item.name} (${item.price} ج)</span>
      <button type="button" data-id="${item.id}" data-step="-1" aria-label="تقليل">−</button>
      <b>${item.qty}</b>
      <button type="button" data-id="${item.id}" data-step="1" aria-label="زيادة">+</button>
      <strong>${item.price * item.qty} ج</strong>
    </li>`).join('');

  $('#total').textContent = cart.reduce((sum, i) => sum + i.price * i.qty, 0) + ' ج';
  $('#cart-empty').hidden = cart.length > 0;
  $('#cart-summary').hidden = cart.length === 0;
}

let toastTimer;
$$('.add').forEach((button) => button.addEventListener('click', () => {
  const card = button.closest('.card');
  const { id, name, price } = card.dataset;
  const found = cart.find((item) => item.id === id);
  if (found) found.qty++;
  else cart.push({ id, name, price: Number(price), img: card.querySelector('img').getAttribute('src'), qty: 1 });
  saveCart();
  $('#toast').textContent = `تمت إضافة ${name} للسلة`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2000);
}));

$('#cart-list')?.addEventListener('click', (event) => {
  const { id, step } = event.target.dataset;
  if (!id) return;
  const item = cart.find((i) => i.id === id);
  item.qty += Number(step);
  cart = cart.filter((i) => i.qty > 0);
  saveCart();
});
$('#clear')?.addEventListener('click', () => { cart = []; saveCart(); });
showCart();

/* ---------- 4. Live search and category filter ---------- */
const search = $('#search');
if (search) {
  let category = new URLSearchParams(location.search).get('cat') || 'all';
  const apply = () => {
    let visible = 0;
    $$('.card').forEach((card) => {
      const match = (category === 'all' || card.dataset.cat === category)
        && card.dataset.name.includes(search.value.trim());
      card.hidden = !match;
      if (match) visible++;
    });
    $$('.filters button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === category));
    $('#empty').hidden = visible > 0;
  };
  search.addEventListener('input', apply);
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    category = b.dataset.filter;
    apply();
  }));
  apply();
}

/* ---------- 5. FAQ accordion ---------- */
$$('.faq button').forEach((button) => button.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', open);
  button.closest('.item').querySelector('p').hidden = !open;
}));

/* ---------- 6. Animated counters ---------- */
$$('[data-count]').forEach((el) => {
  const target = Number(el.dataset.count);
  let value = 0;
  const timer = setInterval(() => {
    value += Math.ceil(target / 30);
    el.textContent = Math.min(value, target);
    if (value >= target) clearInterval(timer);
  }, 40);
});

/* ---------- 7. Countdown to next Friday ---------- */
const countdown = $('#countdown');
if (countdown) {
  const tick = () => {
    const now = new Date();
    const end = new Date(now);
    end.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7)); // 5 = Friday
    end.setHours(0, 0, 0, 0);
    const s = Math.floor((end - now) / 1000);
    countdown.textContent = `${Math.floor(s / 86400)} يوم و ${Math.floor(s / 3600) % 24} ساعة و ${Math.floor(s / 60) % 60} دقيقة و ${s % 60} ثانية`;
  };
  tick();
  setInterval(tick, 1000);
}

/* ---------- 8. Form validation ---------- */
const form = $('#contact-form');
if (form) {
  // each rule returns an error message, or '' when the value is valid
  const rules = {
    name: (v) => v.length >= 3 ? '' : 'اكتب اسمك (3 حروف على الأقل).',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'اكتب بريد صحيح مثل name@example.com',
    phone: (v) => /^01[0125]\d{8}$/.test(v) ? '' : 'اكتب رقم موبايل مصري من 11 رقم.',
    message: (v) => v.length >= 10 ? '' : 'الرسالة لازم تكون 10 حروف على الأقل.',
  };
  const check = (id) => {
    const input = $('#' + id);
    const message = rules[id](input.value.trim());
    $(`#${id}-error`).textContent = message;
    input.classList.toggle('invalid', message !== '');
    input.setAttribute('aria-invalid', message !== '');
    return message === '';
  };
  form.addEventListener('input', (e) => {
    $('.success').hidden = true;
    if (e.target.classList.contains('invalid')) check(e.target.id);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const results = Object.keys(rules).map(check); // check every field
    if (results.every(Boolean)) {
      form.reset();
      $('.success').hidden = false;
    } else {
      form.querySelector('.invalid').focus();
    }
  });
}
