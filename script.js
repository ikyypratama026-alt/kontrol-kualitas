const $ = id => document.getElementById(id);

function pmf(n, p, k) {
  let l = 0;
  for (let i = 1; i <= k; i++) l += Math.log((n - k + i) / i);
  return Math.exp(l + k * Math.log(p) + (n - k) * Math.log1p(-p));
}
const jumlah = (n, p, a, b) => {
  let s = 0;
  for (let i = a; i <= b; i++) s += pmf(n, p, i);
  return s;
};
const f = x => x.toFixed(4).replace('.', ',');
const num = x => String(+x.toFixed(4)).replace('.', ',');

let data = [], mode = 'pmf', chartInstance = null, timer = null;

function buat() {
  const n = +$('n').value, k = +$('k').value, p = prob();
  $('pesan').textContent = '';
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 1 || n > 1000 || k < 0 || k > n || !(p > 0 && p < 1)) {
    $('pesan').textContent = 'Periksa angka: n 1–1000, k 0 sampai n, p di antara 0 dan 1.';
    $('hasil').hidden = $('kasus').hidden = true;
    return;
  }
  $('cerita').textContent = CFG.cerita(n, p, k);
  $('kasus').hidden = false;
  gambar(Math.min(n, 100));
  $('hasilSim').textContent = '';
  $('hasilBatch').textContent = '';
  $('hasil').hidden = false;
  tampil(n, p, k);
}

function gambar(n) {
  $('papan').innerHTML = Array.from({ length: n }, (_, i) => `<span>${i + 1}</span>`).join('');
}

function simulasi() {
  const p = prob(), k = +$('k').value;
  let x = 0;
  const el = [...$('papan').children];
  el.forEach((e, i) => {
    const kena = Math.random() < p;
    x += kena;
    e.className = '';
    void e.offsetWidth;
    e.style.animationDelay = Math.min(i * 0.03, 0.8) + 's';
    e.className = kena ? 'kena' : 'lolos';
  });
  const status = x <= k ? 'DITERIMA' : 'DITOLAK';
  $('hasilSim').textContent = `${CFG.hasil(x, el.length)} → Kiriman ${status} (batas k = ${k}).`;
}

function simulasiBanyak(trials = 1000) {
  const n = +$('n').value, p = prob(), k = +$('k').value;
  let lolos = 0, totalCacat = 0;
  for (let t = 0; t < trials; t++) {
    let cacat = 0;
    for (let i = 0; i < n; i++) if (Math.random() < p) cacat++;
    totalCacat += cacat;
    if (cacat <= k) lolos++;
  }
  const empiris = (lolos / trials) * 100;
  const teoritis = data[k] ? data[k].c * 100 : 0;
  $('hasilBatch').textContent =
    `Uji ${trials.toLocaleString('id-ID')} batch: ${lolos} diterima (${empiris.toFixed(2)}% empiris vs ${teoritis.toFixed(2)}% teoritis). Rata-rata cacat: ${(totalCacat / trials).toFixed(2)}.`;
}

const kartu = (j, v, hi = false) =>
  `<div class="kpi-card${hi ? ' highlight' : ''}"><small>${j}</small><b>${v}</b></div>`;

function tampil(n, p, k) {
  let c = 0;
  data = Array.from({ length: n + 1 }, (_, i) => {
    const x = pmf(n, p, i), sebelum = c;
    c += x;
    return { x, c: Math.min(c, 1), g: Math.max(0, 1 - sebelum) };
  });
  const d = data[k], v = n * p * (1 - p), modus = Math.min(n, Math.floor((n + 1) * p));

  const badge = $('statusBadge');
  if (d.c >= 0.8) {
    badge.textContent = `Peluang Terima Tinggi (${(d.c * 100).toFixed(1)}%)`;
  } else if (d.c >= 0.5) {
    badge.textContent = `Peluang Terima Sedang (${(d.c * 100).toFixed(1)}%)`;
  } else {
    badge.textContent = `Risiko Tolak Tinggi (${((1 - d.c) * 100).toFixed(1)}%)`;
  }

  $('kartu').innerHTML =
    kartu(`Eksak P(X = ${k})`, d.x.toFixed(6), true) +
    kartu(`Paling banyak P(X ≤ ${k})`, d.c.toFixed(6), true) +
    kartu(`Setidaknya P(X ≥ ${k})`, d.g.toFixed(6)) +
    kartu('Mean (μ)', num(n * p)) +
    kartu('Varians (σ²)', num(v)) +
    kartu('Standar Deviasi (σ)', num(Math.sqrt(v))) +
    kartu('Modus', modus) +
    kartu('Kemiringan', num((1 - 2 * p) / Math.sqrt(v)));

  const langkah = [
    `Parameter: n = ${n}, p = ${num(p)}, k = ${k}, q = 1 − p = ${num(1 - p)}.`,
    `Rumus: ${rumus(n, p, k)}`,
    `P(X = ${k}) = ${d.x.toFixed(6)} (${(d.x * 100).toFixed(2)}%).`,
    `P(X ≤ ${k}) = jumlah P(X = 0) sampai P(X = ${k}) = ${d.c.toFixed(6)} (${(d.c * 100).toFixed(2)}%).`,
    `P(X ≥ ${k}) = 1 − P(X ≤ ${k - 1}) = ${d.g.toFixed(6)} (${(d.g * 100).toFixed(2)}%).`
  ];
  $('langkah').innerHTML = langkah.map((t, i) => `<li style="animation-delay:${i * 0.12}s">${t}</li>`).join('');

  $('tabel').innerHTML =
    '<tr><th>k</th><th>P(X = k)</th><th>P(X ≤ k)</th><th>P(X ≥ k)</th></tr>' +
    data.map((r, i) =>
      `<tr class="${i === k ? 'pilih' : ''}"><td>${i}</td><td>${r.x.toFixed(6)}</td><td>${r.c.toFixed(6)}</td><td>${r.g.toFixed(6)}</td></tr>`
    ).join('');

  grafik(mode);
  animasi();
}

function animasi() {
  clearInterval(timer);
  const n = +$('n').value, k = +$('k').value, p = prob(), x = data[k].x;
  let C = 1;
  for (let i = 1; i <= k; i++) C = C * (n - k + i) / i;
  C = Math.round(C);
  $('rumusAnim').innerHTML =
    `P(X = ${k}) = C(${n},${k}) <em>${num(p)}<sup>${k}</sup></em> <u>${num(1 - p)}<sup>${n - k}</sup></u> = <b>${f(x)}</b>`;

  const awal = Math.max(0, Math.min(k - 3, n - 6));
  const lihat = data.slice(awal, awal + 7);
  const maks = Math.max(...lihat.map(r => r.x), 1e-12);
  const bagi = Math.min(C, 12);

  $('batang').innerHTML = lihat.map((r, j) => {
    const i = awal + j;
    return `<div class="kolom"><span>${f(r.x)}</span><i class="${i === k ? 'pilih' : ''}" style="height:${Math.max(4, (r.x / maks) * 165)}px;animation-delay:${j * 0.1}s">${i === k ? '<s></s>'.repeat(bagi) : ''}</i><small>${i}</small></div>`;
  }).join('');

  const semua = [];
  (function cari(mulai, pilih) {
    if (semua.length >= bagi || n > 12) return;
    if (pilih.length === k) { semua.push(pilih); return; }
    for (let i = mulai; i < n; i++) cari(i + 1, [...pilih, i]);
  })(0, []);

  $('titik').innerHTML =
    semua.map(a => `<div>${Array.from({ length: n }, (_, i) => `<span class="${a.includes(i) ? 'ya' : ''}"></span>`).join('')}</div>`).join('') +
    (n > 12 ? '<p>Titik ditampilkan untuk n ≤ 12.</p>' : C > 12 ? `<p>12 dari ${C} susunan</p>` : '');

  const baris = [...$('titik').querySelectorAll('div')];
  const isi = [...$('batang').querySelectorAll('s')];
  let t = 0;
  timer = setInterval(() => {
    baris[t]?.classList.add('tampil');
    isi[t]?.classList.add('tampil');
    if (++t >= bagi) clearInterval(timer);
  }, 350);
}

function grafik(m) {
  mode = m;
  $('btnPmf').classList.toggle('active', m === 'pmf');
  $('btnCdf').classList.toggle('active', m === 'cdf');
  const k = +$('k').value;
  const labels = data.map((_, i) => i);
  const values = data.map(r => m === 'pmf' ? r.x : r.c);
  const bgColors = data.map((_, i) =>
    i === k ? 'rgba(249, 115, 22, 0.92)' : 'rgba(34, 211, 238, 0.35)'
  );
  const borderColors = data.map((_, i) =>
    i === k ? '#fb923c' : 'rgba(34, 211, 238, 0.7)'
  );

  const ctx = $('chartDistribusi').getContext('2d');
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: m === 'pmf' ? 'PMF: P(X = k)' : 'CDF: P(X ≤ k)',
        data: values,
        backgroundColor: bgColors,
        borderColor: borderColors,
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#cbd5e1', font: { family: 'Inter' } } },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(6)} (${(ctx.parsed.y * 100).toFixed(2)}%)`
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Jumlah Cacat (k)', color: '#94a3b8' },
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.08)' }
        },
        y: {
          beginAtZero: true,
          title: { display: true, text: 'Probabilitas', color: '#94a3b8' },
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.08)' }
        }
      }
    }
  });
}

function contoh(n, p, k) {
  $('n').value = n; $('p').value = p; $('k').value = k;
  buat();
}

const rumus = (n, p, k) => `P(X=${k}) = C(${n},${k}) × ${num(p)}^${k} × ${num(1 - p)}^${n - k}.`;

/* ====== FBI AI INTEGRATION ====== */
function konteksSaatIni() {
  const n = +$('n').value, p = prob(), k = +$('k').value;
  const d = data[k] || { x: 0, c: 0, g: 0 };
  return {
    n, p, k,
    pmf: d.x.toFixed(6),
    cdf: d.c.toFixed(6),
    ge: d.g.toFixed(6),
    mean: (n * p).toFixed(4),
    std: Math.sqrt(n * p * (1 - p)).toFixed(4)
  };
}

async function panggilAI(tipe, pertanyaan = '') {
  const out = $('aiOutput');
  out.innerHTML = `<span class="ai-loading"><span class="spinner"></span> FBI AI sedang menganalisis data inspeksi...</span>`;
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipe, pertanyaan, data: konteksSaatIni() })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Gagal menghubungi FBI AI.');
    out.textContent = json.text || 'Tidak ada respons dari FBI AI.';
  } catch (err) {
    out.textContent = `Catatan: ${err.message}

Pastikan aplikasi dijalankan di Vercel / server dengan environment variable GEMINI_API_KEY yang aktif.`;
  }
}

function tanyaAI() {
  const q = $('aiInput').value.trim();
  if (!q) return;
  panggilAI('tanya', q);
}

buat();
