'use strict';
const daily = document.body.dataset.mode === 'daily';
const prompts = [
  ['身體活動', ['在遊戲或移動時，孩子會嘗試改變身體的位置或方向。', '孩子會以自己的方式參與需要身體移動的活動。', '孩子遇到不同地面或空間時，會調整自己的動作。']],
  ['手部活動', ['孩子會使用雙手探索或操作身邊的物品。', '孩子會嘗試用工具參與日常活動，例如畫畫或用餐。', '孩子會嘗試將物品組合、整理或放回容器。']],
  ['溝通與探索', ['孩子會用聲音、動作或語言表達自己的想法或需求。', '與人互動時，孩子會以自己的方式回應對方。', '孩子對新事物表現出好奇，並以自己的方式探索。']],
  ['互動與生活', ['孩子會尋求熟悉的人陪伴、幫忙或分享經驗。', '孩子有機會與他人一起參與遊戲或生活活動。', '孩子會嘗試參與自己能力所及的日常照顧活動。']]
];
const groups = daily ? prompts.map(([name, items]) => [name, items.length]) : [['粗大動作', 4], ['精細動作', 3], ['認知語言', 4], ['社會發展', 4]];
const choices = daily ? ['有觀察到', '未觀察到', '尚未觀察'] : ['通過', '未通過', '尚未施測'];
const pageTitle = daily ? '日常發展觀察紀錄（自編）' : '兒童發展觀察紀錄（3–4歲）';
const form = document.querySelector('#form');
const result = document.querySelector('#result');
const date = document.querySelector('#date');
const child = document.querySelector('#child');
const total = groups.reduce((sum, [, count]) => sum + count, 0);
let resultVisible = false;
let dirty = false;
const timers = Array.from({length: total}, () => ({elapsed: 0, startedAt: null, used: false}));
let activeTimer = null;
let autoTiming = false;
const timerControls = [];

function timerMilliseconds(index) {
  const timer = timers[index];
  return timer.elapsed + (timer.startedAt === null ? 0 : Math.max(0, Date.now() - timer.startedAt));
}
function timerSeconds(index) {
  return timers[index].used ? (Math.floor(timerMilliseconds(index) / 100) / 10).toFixed(1) : '';
}
function displayTime(index) {
  const seconds = Math.floor(timerMilliseconds(index) / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
function refreshTimers() {
  timerControls.forEach(({display, toggle}, index) => {
    display.textContent = displayTime(index);
    toggle.textContent = activeTimer === index ? '暫停' : (timers[index].used ? '繼續' : '開始');
    toggle.setAttribute('aria-label', (activeTimer === index ? '暫停' : (timers[index].used ? '繼續' : '開始')) + ' ' + toggle.dataset.question + '計時');
    const cell = result.querySelector('[data-timer-index="' + index + '"]');
    if (cell) cell.textContent = timerSeconds(index) || '未計時';
  });
  const auto = document.querySelector('#auto-timing');
  if (auto) { auto.textContent = autoTiming ? '自動逐題計時：開' : '自動逐題計時：關'; auto.setAttribute('aria-checked', String(autoTiming)); }
}
function pauseTimer() {
  if (activeTimer !== null) {
    const timer = timers[activeTimer];
    timer.elapsed = timerMilliseconds(activeTimer);
    timer.startedAt = null;
    activeTimer = null;
  }
}
function startTimer(index) {
  pauseTimer();
  timers[index].used = true;
  timers[index].startedAt = Date.now();
  activeTimer = index;
  dirty = true;
  refreshTimers();
}
function stopTiming() { autoTiming = false; pauseTimer(); refreshTimers(); }
function startNextUnanswered() {
  const index = Array.from(form.querySelectorAll('fieldset')).findIndex(field => !field.querySelector('input:checked'));
  if (index < 0) { stopTiming(); document.querySelector('#timer-status').textContent = '所有題目已有選擇，自動計時已停止。'; }
  else { startTimer(index); document.querySelector('#timer-status').textContent = '自動計時中；完成一題選擇後，會計時下一個未填寫項目。'; }
}
setInterval(refreshTimers, 250);
window.addEventListener('beforeunload', event => {
  if (dirty) { event.preventDefault(); event.returnValue = ''; }
});

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
date.value = localDate();


groups.forEach(([name, count], group) => {
  const section = document.createElement('section');
  section.className = 'section';
  const heading = document.createElement('h3');
  heading.textContent = name;
  section.append(heading);
  for (let i = 1; i <= count; i++) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'question';
    const legend = document.createElement('legend');
    legend.textContent = `${name}・第 ${i} 題`;
    fieldset.append(legend);
    if (daily) { const description = document.createElement('p'); description.className = 'prompt'; description.textContent = prompts[group][1][i - 1]; fieldset.append(description); }
    const options = document.createElement('div');
    options.className = 'choices';
    choices.forEach(value => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      const text = document.createElement('span');
      input.type = 'radio'; input.name = `q${group}-${i}`; input.value = value;
      text.textContent = value;
      label.append(input, text); options.append(label);
    });
    fieldset.append(options);
    const index = timerControls.length;
    const timer = document.createElement('div'); timer.className = 'timer';
    const display = document.createElement('span'); display.className = 'timer-display'; display.textContent = '00:00'; display.setAttribute('aria-label', legend.textContent + '計時');
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'timer-button'; toggle.dataset.question = legend.textContent;
    toggle.addEventListener('click', () => {
      autoTiming = false;
      if (activeTimer === index) { pauseTimer(); refreshTimers(); } else startTimer(index);
      document.querySelector('#timer-status').textContent = '個別計時模式；同時只會計時一題。';
    });
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'timer-button'; reset.textContent = '歸零'; reset.setAttribute('aria-label', '歸零 ' + legend.textContent + '計時');
    reset.addEventListener('click', () => {
      if (activeTimer === index) { pauseTimer(); autoTiming = false; }
      timers[index] = {elapsed: 0, startedAt: null, used: false}; dirty = true; refreshTimers();
      document.querySelector('#timer-status').textContent = '已將該題計時歸零。';
    });
    timer.append(display, toggle, reset); timerControls.push({display, toggle});
    fieldset.append(timer); section.append(fieldset);
  }
  document.querySelector('#questions').append(section);
});

refreshTimers();
document.querySelector('#auto-timing').addEventListener('click', () => {
  if (autoTiming) { stopTiming(); document.querySelector('#timer-status').textContent = '自動計時已停止。'; }
  else { autoTiming = true; startNextUnanswered(); }
});
form.addEventListener('change', event => {
  if (autoTiming && event.target.matches('input[type="radio"]')) startNextUnanswered();
});
function detailRows(rows) {
  return rows.map((row, index) => [row[0], daily ? prompts.find(p => p[0] === row[0])[1][row[1] - 1] : row[1], row[2], timerSeconds(index)]);
}
function getRows() {
  const data = new FormData(form);
  return groups.flatMap(([name, count], g) => Array.from({length: count}, (_, index) => [name, index + 1, data.get(`q${g}-${index + 1}`)]));
}
function updateProgress() {
  const done = getRows().filter(row => row[2] !== null).length;
  document.querySelector('#progress').textContent = `已記錄 ${done} / ${total} 題`;
  document.querySelector('#progress-bar').value = done;
  document.querySelector('#remaining').textContent = done === total ? '所有題目均已選擇，可產生統計表。' : `還有 ${total - done} 題未選擇；${choices[2]}的題目請選「${choices[2]}」。`;
}
function addText(parent, tag, value) {
  const el = document.createElement(tag); el.textContent = value; parent.append(el); return el;
}
function makeTable(headers, data) {
  const wrap = document.createElement('div'); wrap.className = 'table-wrap';
  const table = document.createElement('table'); const head = document.createElement('thead');
  const header = document.createElement('tr');
  headers.forEach(value => { const th = addText(header, 'th', value); th.scope = 'col'; });
  head.append(header); table.append(head);
  const body = document.createElement('tbody');
  data.forEach(row => { const tr = document.createElement('tr'); row.forEach(value => addText(tr, 'td', value)); body.append(tr); });
  table.append(body); wrap.append(table); return wrap;
}
function summary(rows) {
  return groups.map(([name]) => [name, ...choices.map(choice => rows.filter(row => row[0] === name && row[2] === choice).length)]);
}
function renderResult() {
  const rows = getRows();
  result.replaceChildren();
  const h = addText(result, 'h2', '觀察統計表'); h.id = 'result-title';
  addText(result, 'p', `兒童代號：${child.value || '未填寫'}　｜　觀察日期：${date.value || '未填寫'}`);
  result.append(makeTable(['發展面向', ...choices], summary(rows)));
  addText(result, 'p', daily ? '以上為自編日常觀察提示的紀錄統計，並非標準化篩檢或判定。未觀察到不代表能力不足；尚未觀察也不等於有或沒有此表現。觀察紀錄不能作為診斷；有疑慮時請諮詢兒科醫師或早期療育專業人員。' : '以上僅為所選紀錄的題數統計，並非官方加權分數或篩檢判定。尚未施測不等於通過。觀察紀錄不能作為診斷；有疑慮時請諮詢兒科醫師或早期療育專業人員。');
  const detail = document.createElement('section'); detail.className = 'detail';
  addText(detail, 'h3', '各題紀錄');
  addText(detail, 'p', '計時僅供紀錄，不作為通過與否或診斷的判斷依據。');
  const detailTable = makeTable(daily ? ['觀察面向', '項目', '紀錄', '計時（秒）'] : ['發展面向', '題號', '紀錄', '計時（秒）'], detailRows(rows).map(row => [...row.slice(0, 3), row[3] || '未計時']));
  detailTable.querySelectorAll('tbody tr').forEach((row, index) => { row.lastElementChild.dataset.timerIndex = index; });
  detail.append(detailTable); result.append(detail);
  const actions = document.createElement('div'); actions.className = 'actions';
  const download = addText(actions, 'button', '下載 CSV 統計表'); download.type = 'button'; download.className = 'btn'; download.addEventListener('click', downloadCSV);
  const print = addText(actions, 'button', '列印／另存 PDF'); print.type = 'button'; print.className = 'btn secondary'; print.addEventListener('click', () => window.print());
  result.append(actions); result.hidden = false;
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const missing = form.querySelectorAll('fieldset');
  for (const field of missing) {
    if (!field.querySelector('input:checked')) {
      document.querySelector('#remaining').textContent = `請先完成每題的選擇，或選擇「${choices[2]}」。`;
      field.querySelector('input').focus();
      field.scrollIntoView({block: 'center'});
      return;
    }
  }
  stopTiming(); resultVisible = true; renderResult(); result.focus(); result.scrollIntoView({block: 'start'});
});
form.addEventListener('input', () => { dirty = true; updateProgress(); if (resultVisible && !date.value) { resultVisible = false; result.hidden = true; } else if (resultVisible) renderResult(); });
form.addEventListener('reset', () => {
  stopTiming(); timers.forEach((_, index) => { timers[index] = {elapsed: 0, startedAt: null, used: false}; }); refreshTimers(); document.querySelector('#timer-status').textContent = '可選擇自動或個別計時。'; resultVisible = false; dirty = false; result.hidden = true; result.replaceChildren();
  setTimeout(() => { date.value = localDate(); updateProgress(); }, 0);
});
function csvCell(value) {
  // Prevent spreadsheet formula execution, including after leading whitespace.
  const safe = String(value ?? '').replace(/^(?=\s*[=+@\-\t\r])/, "'");
  return '"' + safe.replace(/"/g, '""') + '"';
}
function downloadCSV() {
  const rows = getRows();
  const lines = [[pageTitle], ['兒童代號', child.value || '未填寫'], ['觀察日期', date.value], ['說明', daily ? '自編日常觀察提示，非標準化篩檢或判定。未觀察到不代表能力不足。觀察紀錄不能作為診斷；有疑慮請諮詢兒科或早期療育專業人員。' : '題數統計並非官方加權分數或篩檢判定；觀察紀錄不能作為診斷。有疑慮請諮詢兒科或早期療育專業人員。'], [], ['發展面向', ...choices], ...summary(rows), [], daily ? ['觀察面向', '項目', '紀錄', '計時（秒）'] : ['發展面向', '題號', '紀錄', '計時（秒）'], ...detailRows(rows)];
  const csv = '\ufeff' + lines.map(row => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  const a = document.createElement('a'); a.href = url; a.download = '兒童發展觀察統計表.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
