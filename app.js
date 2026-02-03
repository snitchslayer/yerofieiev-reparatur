const TG_USER = "yerofieiev_reparatur";

/* cursor glow */
const glow = document.querySelector('.cursor-glow');
if (glow){
  window.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    glow.style.setProperty('--mx', x + '%');
    glow.style.setProperty('--my', y + '%');
  }, {passive:true});
}

/* reveal on scroll */
const io = new IntersectionObserver((entries)=>{
  entries.forEach(en=>{ if(en.isIntersecting) en.target.classList.add('on'); });
}, {threshold:0.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* active nav */
(function markActiveNav(){
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a[data-page]').forEach(a=>{
    if(a.getAttribute('data-page') === path) a.classList.add('active');
  });
})();

/* year */
const y = document.getElementById('year');
if (y) y.textContent = new Date().getFullYear();

/* language toggle */
let currentLang = localStorage.getItem('lang') || 'de';
const btnDE = document.getElementById('btnDE');
const btnRU = document.getElementById('btnRU');

function applyLang(lang){
  currentLang = lang;
  localStorage.setItem('lang', lang);
  document.documentElement.lang = (lang === 'de') ? 'de' : 'ru';
  if(btnDE) btnDE.classList.toggle('active', lang === 'de');
  if(btnRU) btnRU.classList.toggle('active', lang === 'ru');

  document.querySelectorAll('[data-de][data-ru]').forEach(el=>{
    el.textContent = (lang === 'de') ? el.getAttribute('data-de') : el.getAttribute('data-ru');
  });
  document.querySelectorAll('[data-de-ph][data-ru-ph]').forEach(el=>{
    el.setAttribute('placeholder', (lang === 'de') ? el.getAttribute('data-de-ph') : el.getAttribute('data-ru-ph'));
  });

  // refresh contact tools if present
  if (typeof window.__updateContactTools === 'function') window.__updateContactTools();
}

if(btnDE) btnDE.addEventListener('click', ()=>applyLang('de'));
if(btnRU) btnRU.addEventListener('click', ()=>applyLang('ru'));
applyLang(currentLang);

/* accordion */
document.querySelectorAll('[data-acc]').forEach(root=>{
  root.querySelectorAll('.acc-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const item = btn.closest('.acc-item');
      const wasOpen = item.classList.contains('open');
      root.querySelectorAll('.acc-item').forEach(i=>i.classList.remove('open'));
      if(!wasOpen) item.classList.add('open');
    });
  });
});

/* modal gallery */
const modal = document.getElementById('modal');
if(modal){
  const modalTitle = document.getElementById('modalTitle');
  const modalText = document.getElementById('modalText');
  const closeModal = () => modal.classList.remove('open');

  modal.addEventListener('click', (e)=>{ if(e.target === modal) closeModal(); });
  const closeBtn = document.getElementById('modalClose');
  if(closeBtn) closeBtn.addEventListener('click', closeModal);

  document.querySelectorAll('[data-ph]').forEach(ph=>{
    ph.addEventListener('click', ()=>{
      modalTitle.textContent = ph.getAttribute('data-title') || 'Work';
      modalText.textContent  = ph.getAttribute('data-text') || '';
      modal.classList.add('open');
    });
  });
}

/* clipboard helper */
async function copyText(text){
  try{
    await navigator.clipboard.writeText(text);
    return true;
  }catch{
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/* contact: message builder + rough estimate */
function roughEstimate(type){
  const map = {
    diagnose:[20,40],
    no_power:[30,80],
    no_display:[30,90],
    overheat:[25,60],
    build:[60,150],
    upgrade:[30,90],
    clean:[25,55],
    software:[25,70],
  };
  return map[type] || [0,0];
}

function buildMessage(payload){
  const lines = [];
  if(currentLang === 'de'){
    lines.push("Hallo! Ich brauche Hilfe mit einem PC.");
    if(payload.name) lines.push(`Name: ${payload.name}`);
    if(payload.city) lines.push(`Ort: ${payload.city}`);
    if(payload.typeLabel) lines.push(`Thema: ${payload.typeLabel}`);
    if(payload.symptoms) lines.push(`Symptome: ${payload.symptoms}`);
    if(payload.parts) lines.push(`Hardware: ${payload.parts}`);
    if(payload.budget) lines.push(`Budget: ${payload.budget} €`);
    if(payload.urgency) lines.push(`Dringend: ${payload.urgency}`);
    lines.push("Kannst du kurz einschätzen und Preis/Termin nennen?");
  }else{
    lines.push("Привет! Нужна помощь с ПК.");
    if(payload.name) lines.push(`Имя: ${payload.name}`);
    if(payload.city) lines.push(`Город: ${payload.city}`);
    if(payload.typeLabel) lines.push(`Тема: ${payload.typeLabel}`);
    if(payload.symptoms) lines.push(`Симптомы: ${payload.symptoms}`);
    if(payload.parts) lines.push(`Железо: ${payload.parts}`);
    if(payload.budget) lines.push(`Бюджет: ${payload.budget} €`);
    if(payload.urgency) lines.push(`Срочно: ${payload.urgency}`);
    lines.push("Можешь оценить и назвать цену/время?");
  }
  return lines.join("\n");
}

function initContactTools(){
  const form = document.getElementById('reqForm');
  if(!form) return;

  const out = document.getElementById('msgOut');
  const est = document.getElementById('estOut');
  const copyBtn = document.getElementById('copyBtn');
  const tgBtn = document.getElementById('tgBtn');

  function update(){
    const fd = new FormData(form);
    const type = String(fd.get('type') || '');
    const payload = {
      name: String(fd.get('name') || '').trim(),
      city: String(fd.get('city') || '').trim(),
      typeLabel: String(fd.get('typeLabel') || '').trim() || type,
      symptoms: String(fd.get('symptoms') || '').trim(),
      parts: String(fd.get('parts') || '').trim(),
      budget: String(fd.get('budget') || '').trim(),
      urgency: String(fd.get('urgency') || '').trim(),
    };

    out.value = buildMessage(payload);

    const [a,b] = roughEstimate(type);
    if(a===0 && b===0){
      est.textContent = (currentLang === 'de') ? "Schätzung: —" : "Оценка: —";
    }else{
      est.textContent = (currentLang === 'de')
        ? `Schätzung: ca. ${a}–${b} € (ohne Teile)`
        : `Оценка: примерно ${a}–${b} € (без запчастей)`;
    }

    copyBtn.textContent = (currentLang === 'de') ? "Text kopieren" : "Скопировать текст";
    tgBtn.textContent   = (currentLang === 'de') ? "→ Telegram öffnen" : "→ Открыть Telegram";
  }

  form.addEventListener('input', update);

  copyBtn.addEventListener('click', async ()=>{
    const ok = await copyText(out.value);
    copyBtn.textContent = ok
      ? (currentLang === 'de' ? "Kopiert ✓" : "Скопировано ✓")
      : (currentLang === 'de' ? "Fehler" : "Ошибка");
    setTimeout(()=>{ copyBtn.textContent = (currentLang === 'de') ? "Text kopieren" : "Скопировать текст"; }, 1100);
  });

  tgBtn.addEventListener('click', async ()=>{
    await copyText(out.value);
    window.open(`https://t.me/${TG_USER}`, "_blank", "noopener");
  });

  update();
  window.__updateContactTools = update;
}

initContactTools();