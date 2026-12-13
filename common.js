const STORAGE_KEY = 'umniki_scores';
const TEAM_KEY = 'umniki_team';
const NAMES_KEY = 'umniki_names';

/* ---------- НАЗВАНИЯ ---------- */
function loadNames(){
  try {
    const n = JSON.parse(localStorage.getItem(NAMES_KEY));
    if(n && typeof n[1]==='string' && typeof n[2]==='string' && n[1] && n[2]) return n;
  } catch(e){}
  return {1:'Команда 1', 2:'Команда 2'};
}
function saveNames(n){ localStorage.setItem(NAMES_KEY, JSON.stringify(n)); }

/* ---------- БАЛЛЫ ---------- */
function loadScores(){
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(s && typeof s[1]==='number' && typeof s[2]==='number') return s;
  } catch(e){}
  return {1:0, 2:0};
}
function saveScores(s){ localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }

function getActiveTeam(){
  const t = localStorage.getItem(TEAM_KEY);
  return t === '2' ? 2 : 1;
}
function setActiveTeam(t){
  localStorage.setItem(TEAM_KEY, String(t));
  document.querySelectorAll('.team-pick button').forEach(b=>{
    b.classList.toggle('active', Number(b.dataset.team) === t);
  });
}
function updateTeamLabels(){
  const names = loadNames();
  document.querySelectorAll('[data-team-name="1"]').forEach(el=> el.textContent = names[1]);
  document.querySelectorAll('[data-team-name="2"]').forEach(el=> el.textContent = names[2]);
  document.querySelectorAll('.team-pick button[data-team="1"]').forEach(b=> b.textContent = names[1]);
  document.querySelectorAll('.team-pick button[data-team="2"]').forEach(b=> b.textContent = names[2]);
}
function updateScoreDisplay(){
  const s = loadScores();
  document.querySelectorAll('[data-score="1"]').forEach(el=> el.textContent = s[1]);
  document.querySelectorAll('[data-score="2"]').forEach(el=> el.textContent = s[2]);
  document.querySelectorAll('[data-final="1"]').forEach(el=> el.textContent = s[1]);
  document.querySelectorAll('[data-final="2"]').forEach(el=> el.textContent = s[2]);
}
function addPoints(n){
  const s = loadScores();
  const t = getActiveTeam();
  s[t] += n;
  saveScores(s);
  updateScoreDisplay();
  return t;
}
function resetScores(){ saveScores({1:0,2:0}); updateScoreDisplay(); }

function initTeamPicker(){
  const box = document.getElementById('teamPick');
  if(!box) return;
  setActiveTeam(getActiveTeam());
  box.addEventListener('click', e=>{
    const b = e.target.closest('button');
    if(!b) return;
    setActiveTeam(Number(b.dataset.team));
  });
}

/* ---------- НОРМАЛИЗАЦИЯ ОТВЕТА ---------- */
function norm(s){
  return (s||'').toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/gi,'').trim();
}

/* ---------- ИЛЛЮСТРАЦИЯ (с фолбэком-эмодзи) ---------- */
function showIllustration(container, url, emoji){
  const wrap = document.createElement('div');
  wrap.className = 'illustration show';
  const img = document.createElement('img');
  img.alt = 'Иллюстрация';
  img.src = url;
  img.onerror = ()=>{
    wrap.innerHTML = '';
    const fb = document.createElement('div');
    fb.className = 'fallback';
    fb.textContent = emoji || '🖼️';
    wrap.appendChild(fb);
  };
  wrap.appendChild(img);
  container.appendChild(wrap);
}

/* ---------- ПОШАГОВЫЙ ТЕСТ С ВВОДОМ ТЕКСТА (разминка/тайм-опрос) ---------- */
function initTextStepper(container, data, points, styleClass, labels){
  container.innerHTML = '';
  container.classList.add(styleClass);

  const progress = document.createElement('div');
  progress.className = 'step-progress';
  container.appendChild(progress);

  const card = document.createElement('div');
  card.className = 'step-card';
  container.appendChild(card);

  const done = document.createElement('div');
  done.className = 'step-done';
  done.textContent = labels.done || '🏁 Раздел пройден!';
  container.appendChild(done);

  let idx = 0;

  function render(){
    if(idx >= data.length){
      card.style.display = 'none';
      done.classList.add('show');
      progress.textContent = 'Вопросов: ' + data.length + ' из ' + data.length;
      return;
    }
    const d = data[idx];
    progress.textContent = labels.progress
      ? labels.progress(idx+1, data.length)
      : ('Вопрос ' + (idx+1) + ' из ' + data.length);

    card.innerHTML = '';
    const qEl = document.createElement('div');
    qEl.className = 'step-q';
    qEl.textContent = d.q;
    card.appendChild(qEl);

    const row = document.createElement('div');
    row.className = 'answer-row';
    const input = document.createElement('input');
    input.className = 'answer-input';
    input.type = 'text';
    input.placeholder = 'Введите ответ…';
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.textContent = 'Ответить';
    row.appendChild(input);
    row.appendChild(btn);
    card.appendChild(row);

    const fb = document.createElement('div');
    fb.className = 'step-fb';
    card.appendChild(fb);

    const big = document.createElement('div');
    big.className = 'big-word';
    card.appendChild(big);

    const next = document.createElement('button');
    next.className = 'step-next';
    next.textContent = (idx === data.length-1) ? '🏁 Завершить раздел' : 'Следующий вопрос →';
    card.appendChild(next);

    let answered = false;
    function check(){
      if(answered) return;
      const val = input.value;
      if(!val.trim()) return;
      answered = true;
      input.disabled = true;
      btn.disabled = true;

      if(norm(val) === norm(d.answer)){
        const t = addPoints(points);
        const names = loadNames();
        fb.textContent = '✅ Верно! +' + points + ' — «' + names[t] + '»';
        fb.style.color = '#2ecc71';
        big.textContent = d.answer;
        big.classList.add('show');
        if(d.img) showIllustration(card, d.img, d.emoji);
      } else {
        fb.textContent = '❌ Неверно. Правильный ответ: «' + d.answer + '»';
        fb.style.color = '#e74c3c';
        big.textContent = d.answer;
        big.classList.add('show');
        if(d.img) showIllustration(card, d.img, d.emoji);
      }
      next.classList.add('show');
    }
    btn.addEventListener('click', check);
    input.addEventListener('keydown', e=>{ if(e.key === 'Enter') check(); });
    next.addEventListener('click', ()=>{ idx++; render(); });
  }
  render();
}

/* ---------- ОБЛАКО СЛОВ (guessword) ---------- */
function initCloudStepper(container, data, styleClass, labels){
  container.innerHTML = '';
  container.classList.add(styleClass);

  const progress = document.createElement('div');
  progress.className = 'step-progress';
  container.appendChild(progress);

  const card = document.createElement('div');
  card.className = 'step-card';
  container.appendChild(card);

  const done = document.createElement('div');
  done.className = 'step-done';
  done.textContent = labels.done || '🏁 Раздел пройден!';
  container.appendChild(done);

  let idx = 0;

  function render(){
    if(idx >= data.length){
      card.style.display = 'none';
      done.classList.add('show');
      progress.textContent = 'Вопросов: ' + data.length + ' из ' + data.length;
      return;
    }
    const d = data[idx];
    progress.textContent = labels.progress
      ? labels.progress(idx+1, data.length)
      : ('Вопрос ' + (idx+1) + ' из ' + data.length);

    card.innerHTML = '';
    const qEl = document.createElement('div');
    qEl.className = 'step-q';
    qEl.textContent = d.q;
    card.appendChild(qEl);

    const cloud = document.createElement('div');
    cloud.className = 'cloud-wrap';
    const wc = document.createElement('div');
    wc.className = 'word-cloud';
    cloud.appendChild(wc);
    card.appendChild(cloud);

    // первая подсказка видна, остальные открываются по кнопке
    let revealed = 1;
    function renderCloud(){
      wc.innerHTML = '';
      d.hints.forEach((h, i)=>{
        const chip = document.createElement('span');
        chip.className = 'cloud-chip' + (i < revealed ? ' revealed' : '');
        chip.textContent = i < revealed ? h : '???';
        wc.appendChild(chip);
      });
    }
    renderCloud();

    const hintBtn = document.createElement('button');
    hintBtn.className = 'answer-btn';
    hintBtn.style.marginTop = '12px';
    hintBtn.textContent = 'Открыть ещё подсказку (−1 балл)';
    card.appendChild(hintBtn);

    const row = document.createElement('div');
    row.className = 'answer-row';
    const input = document.createElement('input');
    input.className = 'answer-input';
    input.type = 'text';
    input.placeholder = 'Ваш ответ (объединяющее слово)…';
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.textContent = 'Ответить';
    row.appendChild(input);
    row.appendChild(btn);
    card.appendChild(row);

    const fb = document.createElement('div');
    fb.className = 'step-fb';
    card.appendChild(fb);

    const big = document.createElement('div');
    big.className = 'big-word';
    card.appendChild(big);

    const next = document.createElement('button');
    next.className = 'step-next';
    next.textContent = (idx === data.length-1) ? '🏁 Завершить раздел' : 'Следующий вопрос →';
    card.appendChild(next);

    hintBtn.addEventListener('click', ()=>{
      if(revealed < d.hints.length){
        revealed++;
        renderCloud();
      }
      if(revealed >= d.hints.length){
        hintBtn.disabled = true;
        hintBtn.textContent = 'Все подсказки открыты';
      }
    });

    let answered = false;
    function check(){
      if(answered) return;
      const val = input.value;
      if(!val.trim()) return;
      answered = true;
      input.disabled = true;
      btn.disabled = true;
      hintBtn.disabled = true;

      // баллы: 10, 5, 3, 2, 1 за 1..5 подсказок
      const scoresByReveal = [10, 5, 3, 2, 1];
      const pts = scoresByReveal[Math.min(revealed-1, 4)];

      if(norm(val) === norm(d.answer)){
        const t = addPoints(pts);
        const names = loadNames();
        fb.textContent = '✅ Верно! +' + pts + ' — «' + names[t] + '» (открыто подсказок: ' + revealed + ')';
        fb.style.color = '#2ecc71';
        big.textContent = d.answer;
        big.classList.add('show');
        if(d.img) showIllustration(card, d.img, d.emoji);
      } else {
        fb.textContent = '❌ Неверно. Правильный ответ: «' + d.answer + '»';
        fb.style.color = '#e74c3c';
        big.textContent = d.answer;
        big.classList.add('show');
        if(d.img) showIllustration(card, d.img, d.emoji);
      }
      next.classList.add('show');
    }
    btn.addEventListener('click', check);
    input.addEventListener('keydown', e=>{ if(e.key === 'Enter') check(); });
    next.addEventListener('click', ()=>{ idx++; render(); });
  }
  render();
}

/* ---------- ОБЫЧНЫЙ ПОШАГОВЫЙ ТЕСТ (для остальных страниц) ---------- */
function initStepper(container, data, points, styleClass, labels){
  container.innerHTML = '';
  container.classList.add(styleClass);

  const progress = document.createElement('div');
  progress.className = 'step-progress';
  container.appendChild(progress);

  const card = document.createElement('div');
  card.className = 'step-card';
  container.appendChild(card);

  const done = document.createElement('div');
  done.className = 'step-done';
  done.textContent = labels.done || '🏁 Раздел пройден! Переходите к следующему.';
  container.appendChild(done);

  let idx = 0;

  function render(){
    if(idx >= data.length){
      card.style.display = 'none';
      done.classList.add('show');
      progress.textContent = 'Вопросов: ' + data.length + ' из ' + data.length;
      return;
    }
    const d = data[idx];
    progress.textContent = labels.progress
      ? labels.progress(idx+1, data.length)
      : ('Вопрос ' + (idx+1) + ' из ' + data.length);

    card.innerHTML = '';
    const qEl = document.createElement('div');
    qEl.className = 'step-q';
    qEl.textContent = d.q;
    card.appendChild(qEl);

    const opts = document.createElement('div');
    opts.className = 'step-options';
    const fb = document.createElement('div');
    fb.className = 'step-fb';
    const next = document.createElement('button');
    next.className = 'step-next';
    next.textContent = (idx === data.length-1) ? '🏁 Завершить раздел' : 'Следующий вопрос →';

    d.options.forEach((text, i)=>{
      const btn = document.createElement('button');
      btn.className = 'step-opt';
      btn.textContent = text;
      btn.addEventListener('click', ()=>{
        [...opts.children].forEach(b=> b.disabled = true);
        if(i === d.correct){
          btn.classList.add('correct');
          const t = addPoints(points);
          const names = loadNames();
          fb.textContent = '✅ Верно! +' + points + ' — «' + names[t] + '»';
          fb.style.color = '#2ecc71';
        } else {
          btn.classList.add('wrong');
          opts.children[d.correct].classList.add('correct');
          fb.textContent = '❌ Неверно. Правильный ответ подсвечен.';
          fb.style.color = '#e74c3c';
        }
        if(d.exp){
          const ex = document.createElement('div');
          ex.className = 'reveal show';
          ex.innerHTML = '<b>Пояснение:</b> ' + d.exp;
          card.appendChild(ex);
        }
        next.classList.add('show');
      });
      opts.appendChild(btn);
    });

    card.appendChild(opts);
    card.appendChild(fb);
    card.appendChild(next);

    next.addEventListener('click', ()=>{ idx++; render(); });
  }
  render();
}

/* ---------- СТАРТ ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initTeamPicker();
  updateTeamLabels();
  updateScoreDisplay();
});