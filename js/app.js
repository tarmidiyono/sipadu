/* SIPADU — SPA vanilla JS. Navigasi antar menu = render dari memori (instan); data dimuat 1× lewat 'boot', di-cache (stale-while-revalidate). */
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const U = (window.APP_CONFIG || {}).GAS_URL || '', S = { tok: localStorage.sp_t || '', d: null, page: 'dash', q: '' };
try { S.d = JSON.parse(localStorage.sp_d || 'null'); } catch (e) {}
const store = () => { try { localStorage.sp_d = JSON.stringify(S.d); } catch (e) {} };
const MENU = { admin: ['dash', 'Jadwal', 'Peserta', 'Ruang', 'Pengawas', 'Hadir', 'BeritaAcara', 'Denah', 'Migrasi', 'Keamanan'], pengawas: ['dash', 'Jadwal', 'Denah', 'Hadir', 'BeritaAcara'], pimpinan: ['dash', 'Jadwal', 'Denah', 'Hadir', 'BeritaAcara'], peserta: ['dash'] };
const LBL = { dash: 'Dashboard', Jadwal: 'Jadwal Ujian', Peserta: 'Master Peserta', Ruang: 'Ruang & Kursi', Pengawas: 'Pengawas', Hadir: 'Daftar Hadir', BeritaAcara: 'Berita Acara', Migrasi: 'Migrasi Data', Denah: 'Denah Kursi', Keamanan: 'Keamanan' };
const IC = { dash: '▦', Jadwal: '🗓', Peserta: '👥', Ruang: '🚪', Pengawas: '🧑‍🏫', Hadir: '✅', BeritaAcara: '📄', Migrasi: '🔄', Denah: '🪑', Keamanan: '🔐' };
const CAN = { admin: { Jadwal: 1, Peserta: 1, Ruang: 1, Pengawas: 1, Hadir: 1, BeritaAcara: 1 }, pengawas: { Hadir: 1, BeritaAcara: 1 }, pimpinan: { BeritaAcara: 1 } };
const ST = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
const ENT = {
  Jadwal: { t: 'Jadwal Ujian', f: ['mata', 'tanggal', 'mulai', 'selesai', 'ruang', 'pengawas'], ty: { tanggal: 'date', mulai: 'time', selesai: 'time' } },
  Peserta: { t: 'Master Peserta', f: ['nis', 'nama', 'kelas', 'nomor', 'pin'] },
  Ruang: { t: 'Ruang & Kursi', f: ['kode', 'nama', 'kapasitas'] },
  Pengawas: { t: 'Pengawas', f: ['nama', 'email'] },
  Hadir: { t: 'Daftar Hadir', f: ['jadwal', 'peserta', 'status', 'waktu'], sel: { status: ST } },
  BeritaAcara: { t: 'Berita Acara', f: ['jadwal', 'pengawas', 'catatan', 'status'], sel: { status: ['Draf', 'Menunggu', 'Valid', 'Revisi'] } }
};
const REF = { ruang: ['Ruang', 'kode', 'nama'], pengawas: ['Pengawas', 'id', 'nama'], jadwal: ['Jadwal', 'id', 'mata'], peserta: ['Peserta', 'id', 'nama'] };
const nm = (f, v) => { const r = REF[f]; if (!r) return v; const x = ((S.d || {})[r[0]] || []).find(o => o[r[1]] == v); return x ? x[r[2]] : v; };

// ===== API: POST text/plain, token di body, request baca kembar digabung =====
const inf = {};
function api(action, data) {
  const k = action + JSON.stringify(data || {}), rd = /^(boot|pub|list)/.test(action); if (rd && inf[k]) return inf[k];
  const p = fetch(U, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: S.tok, data }) })
    .then(r => r.json()).then(r => { if (r.code === 'AUTH') { out(); } if (!r.success) throw new Error(r.message || 'Terjadi kesalahan.'); return r.data; });
  if (rd) { inf[k] = p; p.then(() => delete inf[k], () => delete inf[k]); } return p;
}
function toast(m, e) { const t = document.createElement('div'); t.className = 't' + (e ? ' e' : ''); t.textContent = m; $('#toast').appendChild(t); setTimeout(() => t.remove(), 3200); }
function out() { S.tok = ''; S.d = null; localStorage.removeItem('sp_t'); localStorage.removeItem('sp_d'); login(); }

// ===== Login =====
function login(tab) {
  tab = tab || 'p';
  $('#app').innerHTML = `<div class=lg><div class=card><div class=brand>🎓 <div>SIPADU<small>Sistem Informasi Pelayanan Administrasi Ujian</small></div></div>
  <div class=tabs><button class="${tab == 'p' ? 'on' : ''}" onclick="login('p')">Peserta</button><button class="${tab == 's' ? 'on' : ''}" onclick="login('s')">Staf</button></div>
  ${tab == 'p' ? `<label>NIS/NIM</label><input id=a autocomplete=username><label>PIN</label><input id=b type=password autocomplete=current-password>
  <p style="margin-top:16px"><button class="btn p full" onclick="doLogin('auth.peserta',{nis:a.value,pin:b.value})">Masuk</button></p>`
  : `<div id=gbtn></div><label>Akses darurat — nama pengguna</label><input id=a autocomplete=username><label>Kata sandi</label><input id=b type=password autocomplete=current-password>
  <p style="margin-top:16px"><button class="btn p full" onclick="doLogin('auth.darurat',{username:a.value,password:b.value})">Masuk</button></p>`}</div></div>`;
  if (tab == 's') gis();
}
async function doLogin(a, d) { try { const r = await api(a, d); S.tok = r.token; localStorage.sp_t = S.tok; S.d = null; await boot(); } catch (e) { toast(e.message, 1); } }
async function gis() {
  try { const c = await api('auth.config', {}); if (!c.googleClientId) return; const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => { google.accounts.id.initialize({ client_id: c.googleClientId, callback: r => doLogin('auth.google', { credential: r.credential }) }); google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large' }); }; document.head.appendChild(s); } catch (e) {}
}

// ===== Shell & routing =====
function shell() {
  const me = S.d.me, M = MENU[me.role] || ['dash'], L = (S.d.Lembaga || [])[0] || {};
  $('#app').innerHTML = `<aside id=side><div class=brand>🎓 <div>SIPADU<small>${E(L.nama || 'Sistem Ujian Terpadu')}</small></div></div>
  ${M.map(k => `<a href="#/${k}" data-k="${k}"><span>${IC[k]}</span>${LBL[k]}</a>`).join('')}<a href="#" onclick="out();return false"><span>⎋</span>Keluar</a>
  <div class=promo>Tertib, Akuntabel, Transparan<br><span class=mut style="font-weight:400">${E(L.tema || '')}</span></div></aside>
  <header id=top><button id=burger onclick="$('#side').classList.toggle('open')">☰</button><h1>Portal Ujian Terpadu</h1><input class=s id=q placeholder="Cari peserta, jadwal, atau berkas..." oninput="S.q=this.value.toLowerCase();view()">
  <div class=who>${E(me.nama || 'Pengguna')}<span>${E(me.role)}</span></div></header>
  <main id=v></main><footer><span>© 2026 SIPADU — ${E(L.nama || '')}</span><span>Bantuan & Panduan</span></footer>`;
  route();
}
function route() { S.page = (location.hash.slice(2) || 'dash'); S.q = ''; const q = $('#q'); if (q) q.value = ''; document.querySelectorAll('#side a[data-k]').forEach(a => a.classList.toggle('on', a.dataset.k == S.page)); $('#side').classList.remove('open'); view(); }
window.addEventListener('hashchange', () => S.d && route());
function view() { const el = $('#v'); if (!el) return; const r = S.d.me.role; el.innerHTML = r == 'peserta' ? psr() : S.page == 'dash' ? dash() : S.page == 'Migrasi' && r == 'admin' ? mig() : S.page == 'Keamanan' && r == 'admin' ? kea() : S.page == 'Denah' ? den() : ENT[S.page] ? tbl(S.page) : dash(); }

// ===== Dashboard =====
function line(t) {
  if (!t.length) return '<p class=mut>Belum ada data kehadiran.</p>'; const W = 520, Hh = 150, m = Math.max(1, ...t.map(x => x.n)), p = t.map((x, i) => [t.length > 1 ? i * W / (t.length - 1) : W / 2, Hh - x.n / m * (Hh - 20) - 5]);
  return `<svg viewBox="0 0 ${W} ${Hh + 10}" class=ch preserveAspectRatio="none"><polyline fill="none" stroke="#0B4FD1" stroke-width="3" points="${p.map(a => a.join(',')).join(' ')}"/>${p.map((a, i) => `<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#fff" stroke="#0B4FD1" stroke-width="2"><title>${E(t[i].t)}: ${t[i].n}</title></circle>`).join('')}</svg>`;
}
function donut(s) {
  const tot = s.reduce((a, b) => a + b, 0) || 1, C = ['#16A34A', '#2563EB', '#F59E0B', '#EF4444']; let o = 0;
  return `<svg viewBox="0 0 42 42" class=dn><circle cx="21" cy="21" r="15.9" fill="none" stroke="#E2E8F0" stroke-width="5"/>${s.map((v, i) => { const l = v * 100 / tot, e = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${C[i]}" stroke-width="5" stroke-dasharray="${l} ${100 - l}" stroke-dashoffset="${25 - o}"/>`; o += l; return e; }).join('')}</svg>`;
}
function ups() { return (S.d.Jadwal || []).slice().sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal))).slice(0, 4); }
function upsHtml(L) { return L.length ? L.map(j => { const d = String(j.tanggal || '').split('-'); return `<div class=li><div class=dt>${E(d[2] || '–')}<br><small>${E(d[1] || '')}</small></div><div><b>${E(j.mata)}</b><br><span class=mut>${E(j.mulai)}–${E(j.selesai)} · ${E(nm('ruang', j.ruang))}</span></div></div>`; }).join('') : '<p class=mut>Belum ada jadwal.</p>'; }
function dash() {
  const D = S.d.dash || {}, me = S.d.me, L = (S.d.Lembaga || [])[0] || {}, M = MENU[me.role];
  const A = [['Jadwal', 'Kelola Jadwal', 'Atur sesi, ruang, dan pengawas tanpa bentrok.', '#DBEAFE', '#2563EB'], ['Hadir', 'Daftar Hadir Digital', 'Rekap presensi peserta per ruang.', '#DCFCE7', '#16A34A'], ['BeritaAcara', 'Berita Acara', 'Rekapitulasi ujian dan validasi pimpinan.', '#EDE9FE', '#7C3AED'], ['Peserta', 'Cetak Kartu', 'Unduh kartu peserta ujian dalam PDF.', '#FEF3C7', '#F59E0B']].filter(a => M.includes(a[0]));
  return `<section class=hero><div><h2>Selamat Datang, ${E(me.nama || '')}! 👋</h2><p>${E(L.pengumuman || 'Pantau jadwal, denah kursi, dan berita acara ujian.')}</p><a class="btn w" href="#/Jadwal" style="display:inline-flex;align-items:center;text-decoration:none">Kelola Jadwal Ujian</a></div>
  <div class=glass><span>${E(L.tema || 'Ujian')}</span><b>${D.peserta || 0}</b>peserta terdaftar</div></section>
  <div class="grid g4">${A.map(a => `<div class="card act" onclick="location.hash='#/${a[0]}'"><div class=ico style="background:${a[3]}">${IC[a[0]]}</div><h3>${a[1]}</h3><p>${a[2]}</p><button class="btn full p" style="background:${a[4]};border-color:${a[4]}">Buka →</button></div>`).join('')}</div>
  <h2 style="margin-bottom:12px">Ringkasan Operasional Ujian</h2>
  <div class="grid g4">${[['Total Peserta', D.peserta || 0], ['Rata-rata Hadir', (D.hadirPct || 0) + '%'], ['Total Sesi Ujian', D.ujian || 0], ['Berita Acara Valid', D.baValid || 0]].map(k => `<div class="card kpi"><b>${k[1]}</b><span>${k[0]}</span></div>`).join('')}</div>
  <div class="grid g3"><div class=grid><div class=card><h2>Tren Kehadiran Harian</h2>${line(D.tren || [])}</div>
  <div class=card><h2>Distribusi Presensi</h2><div class=leg>${donut(D.status || [0, 0, 0, 0])}<div>${ST.map((s, i) => `<div><span class="badge ${s}">${s}</span> <b>${(D.status || [])[i] || 0}</b></div>`).join('')}</div></div></div></div>
  <div class=grid><div class=card><h2>Ujian Mendatang</h2>${upsHtml(ups())}</div><div class=card><h2>Pengumuman Penting</h2><p class=mut style="margin-top:8px;white-space:pre-line">${E(L.tata_tertib || L.pengumuman || '')}</p></div></div></div>`;
}
function psr() {
  const p = S.d.peserta || {}, L = (S.d.Lembaga || [])[0] || {};
  return `<section class=hero><div><h2>Selamat Datang, ${E(p.nama || '')}! 👋</h2><p>NIS/NIM ${E(p.nis)} · ${E(p.kelas)} · Nomor peserta ${E(p.nomor)}</p><button class="btn w" onclick="kartu()">Unduh Kartu Ujian (PDF)</button></div><div class=glass><span>${E(L.tema || '')}</span><b>${(S.d.jadwal || []).length}</b>jadwal ujian Anda</div></section>
  <div class=card><h2 style="margin-bottom:12px">Jadwal, Ruang & Nomor Kursi</h2><div class=tw><table><thead><tr><th>Mata Ujian</th><th>Tanggal</th><th>Jam</th><th>Ruang</th><th>Kursi</th></tr></thead><tbody>
  ${(S.d.jadwal || []).map(j => `<tr><td>${E(j.mata)}</td><td>${E(j.tanggal)}</td><td>${E(j.mulai)}–${E(j.selesai)}</td><td>${E(j.ruang)}</td><td><b>${E(j.kursi)}</b></td></tr>`).join('') || '<tr><td colspan=5 class=mut>Penempatan kursi belum tersedia.</td></tr>'}</tbody></table></div></div>
  <div class=card style="margin-top:24px"><h2>Tata Tertib</h2><p class=mut style="white-space:pre-line;margin-top:8px">${E(L.tata_tertib || '')}</p></div>`;
}

// ===== Tabel generik: cari, tambah/ubah/hapus (optimistic), Excel & PDF =====
function tbl(n) {
  const c = ENT[n], me = S.d.me, w = (CAN[me.role] || {})[n], cols = c.f.filter(f => f != 'pin'), rows = (S.d[n] || []).filter(r => !S.q || JSON.stringify(r).toLowerCase().includes(S.q));
  const cell = (r, f) => f == 'status' ? `<span class="badge ${E(r[f])}">${E(r[f])}</span>` : E(nm(f, r[f]));
  return `<div class=card><div class=bar><div><h2>${c.t}</h2><p class=mut>${rows.length} data</p></div><div class=btns>${w ? `<button class="btn p" onclick="frm('${n}')">+ Tambah</button>` : ''}<button class="btn g" onclick="xl('${n}')">Unduh Excel</button><button class="btn r" onclick="print()">Unduh PDF</button></div></div>
  <div class=tw><table><thead><tr>${cols.map(f => `<th>${f}</th>`).join('')}<th class=np>Aksi</th></tr></thead><tbody>
  ${rows.map(r => `<tr>${cols.map(f => `<td>${cell(r, f)}</td>`).join('')}<td class=np><div class=btns>${w ? `<button class="btn sm" onclick="frm('${n}','${r.id}')">Ubah</button><button class="btn sm" onclick="dl('${n}','${r.id}')">Hapus</button>` : ''}${n == 'Jadwal' && me.role == 'admin' ? `<button class="btn sm p" onclick="ks('${r.id}')">Susun Kursi</button>` : ''}${n == 'Peserta' && me.role == 'admin' ? `<button class="btn sm" onclick="kartu('${r.id}')">Kartu PDF</button>` : ''}</div></td></tr>`).join('') || `<tr><td colspan=9 class=mut>Belum ada data.</td></tr>`}</tbody></table></div></div>`;
}
function ov(h) { const d = document.createElement('div'); d.className = 'ov'; d.id = 'ov'; d.innerHTML = `<div class=md>${h}</div>`; d.onclick = e => e.target == d && cl(); document.body.appendChild(d); }
const cl = () => { const o = $('#ov'); if (o) o.remove(); };
function fld(n, f, v) {
  const c = ENT[n], rf = REF[f], s = c.sel && c.sel[f]; let i;
  if (rf) i = `<select name="${f}"><option value="">— pilih —</option>${(S.d[rf[0]] || []).map(o => `<option value="${E(o[rf[1]])}" ${o[rf[1]] == v ? 'selected' : ''}>${E(o[rf[2]])}</option>`).join('')}</select>`;
  else if (s) i = `<select name="${f}">${s.map(o => `<option ${o == v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  else i = `<input name="${f}" type="${f == 'pin' ? 'password' : (c.ty && c.ty[f]) || 'text'}" value="${f == 'pin' ? '' : E(v)}" ${f == 'pin' ? 'placeholder="Kosongkan bila tidak diubah"' : ''}>`;
  return `<label>${f}</label>${i}`;
}
function frm(n, id) { const r = id ? S.d[n].find(x => x.id == id) : {}; ov(`<h3>${id ? 'Ubah' : 'Tambah'} ${ENT[n].t}</h3><div id=ff>${ENT[n].f.filter(f => f != 'waktu').map(f => fld(n, f, r[f])).join('')}</div><div class=btns><button class=btn onclick="cl()">Batal</button><button class="btn p" onclick="sv('${n}','${id || ''}')">Simpan</button></div>`); }
async function sv(n, id) {
  const row = {}; document.querySelectorAll('#ff [name]').forEach(e => { if (e.value !== '' || e.name != 'pin') row[e.name] = e.value; }); if (id) row.id = id;
  const old = JSON.stringify(S.d[n]), tmp = id || 't' + Date.now(), o = Object.assign({}, id ? S.d[n].find(x => x.id == id) : {}, row, { id: tmp }); delete o.pin;
  const i = S.d[n].findIndex(x => x.id == tmp); i > -1 ? S.d[n][i] = o : S.d[n].push(o); cl(); view();      // optimistic: UI langsung berubah
  try { const r = await api('save', { entitas: n, row }); S.d[n][S.d[n].findIndex(x => x.id == tmp)] = r; store(); view(); toast('Tersimpan'); refresh(); }
  catch (e) { S.d[n] = JSON.parse(old); view(); toast(e.message, 1); }
}
async function dl(n, id) {
  if (!confirm('Hapus data ini?')) return; const old = JSON.stringify(S.d[n]); S.d[n] = S.d[n].filter(x => x.id != id); view();
  try { await api('del', { entitas: n, id }); store(); toast('Dihapus'); } catch (e) { S.d[n] = JSON.parse(old); view(); toast(e.message, 1); }
}
async function ks(id) { toast('Menyusun kursi…'); try { await api('susun', { entitas: 'Kursi', id }); toast('Kursi tersusun otomatis'); await refresh(); } catch (e) { toast(e.message, 1); } }
async function kartu(id) {
  toast('Membuat kartu…'); try { const r = await api('kartu', { id }), b = Uint8Array.from(atob(r.b64), c => c.charCodeAt(0)), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/pdf' })); a.download = r.nama; a.click(); }
  catch (e) { toast(e.message, 1); }
}
function xl(n) {
  const cols = ENT[n].f.filter(f => f != 'pin'), q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"', csv = '\ufeff' + [cols.join(',')].concat((S.d[n] || []).map(r => cols.map(f => q(nm(f, r[f]))).join(','))).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = n + '.csv'; a.click();
}

// ===== Migrasi data (admin) =====
const MG = ['Ruang', 'Pengawas', 'Peserta', 'Jadwal'];
function mig() { return `<div class=card><h2>Migrasi Data dari Spreadsheet Lama</h2><p class=mut>Sumber hanya dibaca (tidak diubah). Pakai akun Google yang sama. Aman diulang: tidak ada data dobel.</p>
  <label style="display:block;margin-top:16px;font-weight:500">URL / ID spreadsheet lama</label><input class=in id=ms placeholder="https://docs.google.com/spreadsheets/d/..."><div class=btns style="margin-bottom:16px">${MG.map(n => `<label><input type=checkbox class=mc value=${n} checked> ${n}</label>`).join('')}</div>
  <div class=btns><button class=btn onclick="mg(true)">Pindai (Dry-run)</button><button class="btn p" onclick="mg(false)">Jalankan Import</button></div><div id=mr style="margin-top:16px"></div></div>`; }
async function mg(dry) {
  const s = $('#ms').value.trim(), sh = [...document.querySelectorAll('.mc:checked')].map(x => x.value); if (!s) return toast('Isi spreadsheet lama dulu', 1); if (!dry && !confirm('Jalankan import data sekarang?')) return;
  $('#mr').innerHTML = '<div class=sk></div>';
  try { const r = await api('migrasi', { source: s, sheets: sh, dryRun: dry });
    $('#mr').innerHTML = `<p><b>${dry ? 'Hasil pindai (belum ada data ditulis)' : 'Import selesai'}</b></p><div class=tw><table><thead><tr><th>Data</th><th>Di sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>${Object.keys(r.report).map(k => `<tr><td>${k}</td><td>${r.report[k].source}</td><td>${r.report[k].inserted}</td><td>${r.report[k].updated}</td><td>${r.report[k].skipped}</td></tr>`).join('')}</tbody></table></div>${r.warnings.map(w => `<p class=mut>⚠ ${E(w)}</p>`).join('')}`; if (!dry) refresh(); }
  catch (e) { $('#mr').innerHTML = ''; toast(e.message, 1); }
}

// ===== Denah kursi visual =====
let DJ = '';
function den() {
  const J = S.d.Jadwal || [], j = J.find(x => x.id == DJ) || J[0]; if (!j) return '<div class=card><p class=mut>Belum ada jadwal.</p></div>'; DJ = j.id;
  const r = (S.d.Ruang || []).find(x => x.kode == j.ruang || x.id == j.ruang) || {}, cap = Number(r.kapasitas) || 0, K = (S.d.Kursi || []).filter(k => k.jadwal == j.id), P = S.d.Peserta || [], by = {};
  K.forEach(k => by[k.kursi] = P.find(p => p.id == k.peserta) || { id: '', nama: '?' });
  let g = ''; for (let i = 0; i < Math.ceil(cap / 4); i++) 'ABCD'.split('').forEach((c, x) => { const n = i * 4 + x + 1; if (n > cap) return; const p = by[n], l = c + '-' + String(i + 1).padStart(2, '0');
    g += p ? `<button class=seat onclick="sd('${p.id}','${l}')"><b>${l}</b><span>${E(String(p.nama).split(' ')[0])}</span></button>` : `<div class="seat e"><b>${l}</b><span>Kosong</span></div>`; });
  return `<div class=card><div class=bar><div><h2>Denah Kursi — ${E(j.mata)}</h2><p class=mut>${E(r.nama || j.ruang)} · ${E(j.tanggal)} ${E(j.mulai)}–${E(j.selesai)} · ${K.length}/${cap} kursi terisi</p></div>
  <div class=btns><select class=in style="width:auto;margin:0" onchange="DJ=this.value;view()">${J.map(x => `<option value="${x.id}" ${x.id == j.id ? 'selected' : ''}>${E(x.mata)} — ${E(x.tanggal)}</option>`).join('')}</select>${S.d.me.role == 'admin' ? `<button class="btn p" onclick="ks('${j.id}')">Susun Kursi Otomatis</button>` : ''}<button class=btn onclick="print()">Cetak</button></div></div>
  <div class=board>PAPAN TULIS & MEJA PENGAWAS (DEPAN RUANG)</div><div class=den>${g || '<p class=mut>Kapasitas ruang belum diisi.</p>'}</div></div>`;
}
function sd(id, l) { const p = (S.d.Peserta || []).find(x => x.id == id) || {}; ov(`<h3>${E(p.nama)}</h3><p class=mut>${E(p.nis)} · ${E(p.kelas)}</p><p style="margin-top:12px">Kursi <b>${l}</b> · Nomor peserta <b>${E(p.nomor)}</b></p><div class=btns><button class=btn onclick="cl()">Tutup</button></div>`); }

// ===== Keamanan & rahasia (admin) =====
function kea() {
  api('rahasia.status').then(r => { const e = $('#cs'); if (e) e.textContent = r.ada ? 'Terpasang: ' + r.samar : 'Belum diisi'; }).catch(() => {});
  return `<div class=card><h2>Keamanan & Rahasia</h2><p class=mut>Nilai disimpan di Script Properties server dan hanya tampil tersamar. Tidak pernah masuk ke Sheets atau log.</p>
  <h3 style="margin-top:20px">Google Client ID (login Google)</h3><p class=mut id=cs>Memuat…</p><input class=in id=cid type=password autocomplete=off placeholder="xxxx.apps.googleusercontent.com">
  <div class=btns><button class="btn p" onclick="rs('GOOGLE_CLIENT_ID',cid.value)">Simpan</button><button class=btn onclick="rs('GOOGLE_CLIENT_ID','__HAPUS__')">Hapus</button></div>
  <h3 style="margin-top:24px">Ganti sandi akses darurat</h3><p class=mut>Minimal 12 karakter, kombinasi huruf dan angka. Catat sandi baru di tempat aman.</p><input class=in id=pw type=password autocomplete=new-password><button class="btn p" onclick="rd()">Ganti Sandi</button></div>`;
}
async function rs(k, v) { try { const r = await api('rahasia.simpan', { kunci: k, nilai: v }); $('#cid').value = ''; $('#cs').textContent = r.ada ? 'Terpasang: ' + r.samar : 'Belum diisi'; toast('Tersimpan'); } catch (e) { toast(e.message, 1); } }
async function rd() { try { await api('rahasia.darurat', { sandi: $('#pw').value }); $('#pw').value = ''; toast('Sandi darurat diganti'); } catch (e) { toast(e.message, 1); } }

// ===== Boot, SWR, polling adaptif =====
async function refresh() { try { S.d = await api('boot'); store(); if (!$('#ov')) { $('#top') ? view() : shell(); } } catch (e) {} }
async function boot() {
  if (!S.tok || !U || /GANTI|XXXX/.test(U)) { if (S.tok) out(); else login(); if (/GANTI|XXXX/.test(U)) toast('Konfigurasi belum lengkap: isi GAS_URL di js/config.js', 1); return; }
  if (S.d) shell(); else $('#app').innerHTML = '<main style="margin:0;padding:24px"><div class=sk></div><br><div class=sk></div></main>';
  try { S.d = await api('boot'); store(); shell(); } catch (e) { if (S.tok) toast(e.message, 1); }
}
setInterval(() => { if (document.visibilityState == 'visible' && S.tok && !$('#ov')) refresh(); }, 60000);
boot();
