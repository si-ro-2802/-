// Utilities
function num(v){ const n = Number(v); return Number.isFinite(n) ? n : 0; }
function $(id){ return document.getElementById(id); }

// Visualization constants
const ROWS = 10;            // 1列あたりのブロック数（縦）
const MAX_BRICKS = 200;     // アニメーション上限（負荷対策）

function ensureStackFor(wrap, cols){
  if(!wrap) return { wrap:null, bricks:[] };
  const needCols = Math.max(1, cols);
  wrap.style.setProperty('--rows', ROWS);
  wrap.style.setProperty('--cols', needCols);

  const total = needCols * ROWS;
  if(wrap.childElementCount !== total){
    wrap.innerHTML = '';
    for(let i=0;i<total;i++){
      const col = Math.floor(i / ROWS) + 1; // 1 始まり
      const rowFromBottom = i % ROWS;       // 0 始まり（下→上）
      const row = ROWS - rowFromBottom;     // CSS grid row（上→下）
      const b = document.createElement('div');
      b.className = 'brick';
      b.style.gridColumn = String(col);
      b.style.gridRow = String(row);
      wrap.appendChild(b);
    }
  }
  return { wrap, bricks: Array.from(wrap.children) };
}

function animateStack(from, to, bricks){
  if(!bricks || bricks.length===0) return;
  const step = to > from ? 1 : -1;
  let current = from;
  const tick = () => {
    if(current === to) return;
    current += step;
    bricks.forEach((el, idx) => el.classList.toggle('on', idx < current));
    if(current !== to) setTimeout(tick, 16);
  };
  tick();
}

function readLots(){
  const lots = [];
  for(let i=1;i<=4;i++){
    const fp = num((document.getElementById(`lotFp${i}`)||{}).value);
    const actual = num((document.getElementById(`lotActual${i}`)||{}).value);
    const punch = fp - actual;
    const out = document.getElementById(`lotPunch${i}`);
    if(out){ out.textContent = String(punch); out.classList.toggle('error', punch < 0); }
    lots.push({ fp, actual, punch });
  }
  return lots;
}

function update(){
  const lots = readLots();
  const punch = lots.reduce((s,l)=> s + l.punch, 0);
  const good = num($("goodCount").value);

  // 打ち込み数
  const punchEl = $("punchCount");
  punchEl.textContent = punch;
  punchEl.classList.toggle('error', punch < 0);

  // KPIミラー
  $("goodMirror").textContent = good;

  // 不良数
  const defect = punch - good;
  const defectEl = $("defectCount");
  defectEl.textContent = defect;
  defectEl.classList.toggle('error', defect < 0);
  const bubble = $("bubbleDefect");
  if(bubble) bubble.textContent = String(defect < 0 ? 0 : defect);
}

function resetAll(){
  for(let i=1;i<=4;i++){
    const a = document.getElementById(`lotActual${i}`);
    const f = document.getElementById(`lotFp${i}`);
    if(a) a.value = '';
    if(f) f.value = '';
  }
  ["goodCount"].forEach(id => $(id).value = '');
  $("boxSizeInput").value = '250';
  update();
}

addEventListener('DOMContentLoaded', () => {
  ["goodCount"].forEach(id => $(id).addEventListener('input', update));
  for(let i=1;i<=4;i++){
    const a = document.getElementById(`lotActual${i}`);
    const f = document.getElementById(`lotFp${i}`);
    if(a) a.addEventListener('input', update);
    if(f) f.addEventListener('input', update);
  }
  $("boxSizeInput").addEventListener('input', update);
  $("resetBtn").addEventListener('click', resetAll);

  // ロット別ボタン → モーダル
  document.querySelectorAll('.lot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-lot')) || 1;
      openLotModal(idx);
    });
  });
  update();
});

function getBoxSize(){
  const v = num($("boxSizeInput").value);
  return v > 0 ? v : 250;
}

function openLotModal(index){
  const modal = $("modal");
  const title = $("modalTitle");
  const oBox = $("modalBoxCount");
  const oRem = $("modalRem");
  const stack = $("modalStack");
  const boxSize = getBoxSize();

  const actual = num((document.getElementById(`lotActual${index}`) || {}).value);
  const boxes = Math.floor(actual / boxSize);
  const rem = actual % boxSize;
  title.textContent = `ロット${index}`;
  oBox.textContent = String(boxes);
  oRem.textContent = String(rem);

  // 再構築＋アニメーション
  const display = Math.min(boxes, MAX_BRICKS);
  const cols = Math.ceil(display / ROWS) || 1;
  const { bricks } = ensureStackFor(stack, cols);
  bricks.forEach(b => b.classList.remove('on'));
  animateStack(0, display, bricks);

  // 表示
  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');

  const close = () => {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', onEsc);
    stack.removeEventListener('click', close);
    $("modalClose").removeEventListener('click', close);
    modal.removeEventListener('click', onBg);
  };
  const onBg = (e) => { if(e.target === modal) close(); };
  const onEsc = (e) => { if(e.key === 'Escape') close(); };
  stack.addEventListener('click', close);
  $("modalClose").addEventListener('click', close);
  modal.addEventListener('click', onBg);
  document.addEventListener('keydown', onEsc);
}
