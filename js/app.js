/* SIPADU — SPA vanilla JS. Navigasi antar menu = render dari memori (instan); data dimuat 1× lewat 'boot', di-cache (stale-while-revalidate). */
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const U = (window.APP_CONFIG || {}).GAS_URL || '', S = { tok: localStorage.sp_t || '', d: null, page: 'dash', q: '' };
try { S.d = JSON.parse(localStorage.sp_d || 'null'); } catch (e) {}
const store = () => { try { localStorage.sp_d = JSON.stringify(S.d); } catch (e) {} };
const MENU = { admin: ['dash', 'Jadwal', 'Peserta', 'Ruang', 'Pengawas', 'Hadir', 'BeritaAcara', 'Denah', 'Migrasi', 'Keamanan'], pengawas: ['dash', 'Jadwal', 'Denah', 'Hadir', 'BeritaAcara'], pimpinan: ['dash', 'Jadwal', 'Denah', 'Hadir', 'BeritaAcara'], peserta: ['dash'] };
const LBL = { dash: 'Dashboard', Jadwal: 'Jadwal Ujian', Peserta: 'Master Peserta', Ruang: 'Ruang & Kursi', Pengawas: 'Pengawas', Hadir: 'Daftar Hadir', BeritaAcara: 'Berita Acara', Migrasi: 'Migrasi Data', Denah: 'Denah Kursi', Keamanan: 'Keamanan' };
const IC = { dash: 'dashboard', Jadwal: 'calendar_month', Peserta: 'groups', Ruang: 'meeting_room', Pengawas: 'badge', Hadir: 'assignment_turned_in', BeritaAcara: 'description', Denah: 'table_restaurant', Migrasi: 'sync', Keamanan: 'lock' };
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
const ACT = ['bg-primary-container', 'text-on-primary', 'shadow-sm'], INA = ['text-on-surface-variant', 'hover:bg-surface-container-low'], LK = 'flex items-center gap-3 px-3 h-11 rounded-xl transition-colors ';
const ms = (n, c) => `<span class="material-symbols-outlined ${c || 'text-[20px]'}">${n}</span>`;
const ini = s => String(s || '?').split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase();
const ROLE = { admin: 'Admin Panitia', pengawas: 'Pengawas Ujian', pimpinan: 'Pimpinan Lembaga', peserta: 'Peserta' };
function shell() {
  const me = S.d.me, M = MENU[me.role] || ['dash'], L = (S.d.Lembaga || [])[0] || {};
  $('#app').innerHTML = `<aside id=side class="fixed left-0 top-0 h-screen w-60 bg-surface-container-lowest z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)] overflow-y-auto transition-transform -translate-x-full lg:translate-x-0"><div class="flex flex-col"><div class="h-16 px-4 flex items-center gap-3"><div class="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">${ms('school', 'text-[18px]')}</div><div class="flex flex-col"><span class="font-headline-sm text-headline-sm text-primary tracking-tight">SIPADU</span><span class="font-label-sm text-label-sm text-on-surface-variant leading-none">Sistem Ujian Terpadu</span></div></div>
  <nav class="flex flex-col gap-1 px-3 py-2">${M.map(k => `<a href="#/${k}" data-k="${k}" class="${LK}">${ms(IC[k])}<span class="font-label-md text-label-md">${LBL[k]}</span></a>`).join('')}<a href="#" onclick="out();return false" class="${LK}text-on-surface-variant hover:bg-error-container hover:text-on-error-container">${ms('logout')}<span class="font-label-md text-label-md">Keluar</span></a></nav></div>
  <div class="p-3"><div class="bg-surface-container-low rounded-xl p-3.5 flex flex-col gap-1.5"><div class="w-7 h-7 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">${ms('school', 'text-[16px]')}</div><div class="text-[12px] leading-tight text-primary font-semibold">Tertib, Akuntabel, Transparan</div><p class="font-body-sm text-body-sm text-on-surface-variant leading-snug">${E(L.tema || '')}</p></div></div></aside>
  <div class="lg:pl-60 flex flex-col min-h-screen"><header class="sticky top-0 h-[72px] z-40 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] px-4 lg:px-6 flex items-center justify-between gap-4"><div class="flex items-center gap-3"><button class="lg:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-low" onclick="$('#side').classList.toggle('-translate-x-full')">${ms('menu', 'text-[22px]')}</button><div class="flex flex-col"><span class="font-headline-md text-headline-md text-on-surface leading-tight">Portal Ujian Terpadu</span><span class="font-body-sm text-body-sm text-on-surface-variant hidden sm:block">Administrasi dan Pemantauan Operasional</span></div></div>
  <div class="flex-1 max-w-md hidden md:flex items-center relative"><span class="material-symbols-outlined absolute left-3 text-[20px] text-outline pointer-events-none">search</span><input id=q class="w-full h-10 pl-10 pr-4 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container/20" placeholder="Cari peserta, jadwal, atau berkas..." oninput="S.q=this.value.toLowerCase();view()"></div>
  <div class="flex items-center gap-2.5"><div class="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[12px] font-bold">${E(ini(me.nama))}</div><div class="hidden sm:flex flex-col items-start"><span class="text-label-md font-semibold text-on-surface leading-none">Hi, ${E(me.nama || 'Pengguna')}</span><span class="mt-0.5 inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container leading-none font-semibold">${ROLE[me.role] || me.role}</span></div></div></header>
  <main id=v class="flex-1 w-full p-4 lg:p-gutter bg-surface"></main>
  <footer class="mt-auto bg-gradient-to-r from-primary-container to-on-primary-fixed text-on-primary px-4 lg:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 font-body-sm text-body-sm"><span>© 2026 SIPADU - Sistem Informasi Pelayanan Administrasi Ujian. Hak Cipta Dilindungi.</span><span class="text-on-primary-container">${E(L.nama || '')}</span><span>Bantuan & Panduan</span></footer></div>`;
  route();
}
function route() {
  S.page = location.hash.slice(2) || 'dash'; S.q = ''; const q = $('#q'); if (q) q.value = '';
  document.querySelectorAll('#side a[data-k]').forEach(a => { const on = a.dataset.k == S.page; ACT.forEach(c => a.classList.toggle(c, on)); INA.forEach(c => a.classList.toggle(c, !on)); });
  $('#side').classList.add('-translate-x-full'); window.scrollTo(0, 0); view();
}
window.addEventListener('hashchange', () => S.d && route());
function view() { const el = $('#v'); if (!el) return; const r = S.d.me.role; el.innerHTML = r == 'peserta' ? psr() : S.page == 'dash' ? dash() : S.page == 'Migrasi' && r == 'admin' ? mig() : S.page == 'Keamanan' && r == 'admin' ? kea() : S.page == 'Denah' ? den() : ENT[S.page] ? tbl(S.page) : dash(); }

// ===== Dashboard (mengikuti desain Stitch "Academic Sapphire") =====
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
const hm = () => { const n = new Date(); return [n.toLocaleDateString('sv-SE'), n.toTimeString().slice(0, 5)]; };
const cdn = e => { const s = Math.max(0, Math.floor((new Date(e) - Date.now()) / 1e3)); return [s / 3600, s % 3600 / 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':'); };
setInterval(() => { const e = $('#tm'); if (e && e.dataset.e) e.textContent = cdn(e.dataset.e); }, 1000);
function line(t) {
  if (t.length < 2) return '<p class="text-body-sm text-outline py-12 text-center">Belum cukup data kehadiran untuk grafik.</p>';
  const m = Math.max(1, ...t.map(x => x.n)), p = t.map((x, i) => [i * 400 / (t.length - 1), 115 - x.n / m * 95]); let d = 'M' + p[0].join(' ');
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], c = (a[0] + b[0]) / 2; d += ` C ${c} ${a[1]}, ${c} ${b[1]}, ${b[0]} ${b[1]}`; }
  const k = p.reduce((a, b, i) => t[i].n > t[a].n ? i : a, 0), st = Math.ceil(t.length / 7), lb = t.map((x, i) => i % st == 0 || i == k ? `<span class="${i == k ? 'font-bold text-primary' : ''}">${E(String(x.t).slice(5))}</span>` : '').join('');
  return `<div class="relative w-full h-48 flex flex-col justify-end"><div class="absolute top-2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface px-2.5 py-1 rounded-lg text-center shadow-md z-10" style="left:${Math.min(88, Math.max(12, p[k][0] / 4))}%"><div class="text-[11px] font-bold">${t[k].n} Hadir</div><div class="text-[9px] opacity-75">${E(t[k].t)} • Puncak</div></div>
  <svg class="w-full h-36 overflow-visible" preserveAspectRatio="none" viewBox="0 0 400 140"><defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#0B4FD1" stop-opacity=".3"/><stop offset="100%" stop-color="#0B4FD1" stop-opacity="0"/></linearGradient></defs>${[20, 60, 100].map(y => `<line stroke="#E2E8F0" stroke-dasharray="3 3" x1="0" x2="400" y1="${y}" y2="${y}"/>`).join('')}<path d="${d} L 400 140 L 0 140 Z" fill="url(#cg)"/><path d="${d}" fill="none" stroke="#0B4FD1" stroke-linecap="round" stroke-width="2.7"/>${p.map((a, i) => `<circle cx="${a[0]}" cy="${a[1]}" r="${i == k ? 5 : 3.5}" fill="${i == k ? '#0B4FD1' : '#fff'}" stroke="${i == k ? '#fff' : '#0B4FD1'}" stroke-width="2.5"/>`).join('')}</svg>
  <div class="flex items-center justify-between text-outline text-[11px] pt-2">${lb}</div></div>`;
}
function donut(s) {
  const tot = s.reduce((a, b) => a + b, 0), C = ['#16A34A', '#2563EB', '#F59E0B', '#EF4444']; let o = 0;
  const rg = s.map((v, i) => { const l = tot ? v / tot * 88 : 0, e = `<circle cx="18" cy="18" r="14" fill="none" stroke="${C[i]}" stroke-width="4.5" stroke-dasharray="${l} 88" stroke-dashoffset="${-o}"/>`; o += l; return e; }).join('');
  return `<div class="relative w-32 h-32 shrink-0"><svg class="w-full h-full -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="none" stroke="#F1F5F9" stroke-width="4.5"/>${rg}</svg><div class="absolute inset-0 flex flex-col items-center justify-center text-center"><span class="text-[18px] leading-tight text-on-surface font-bold">${tot ? Math.round(s[0] / tot * 100) : 0}%</span><span class="text-[9px] text-on-surface-variant uppercase tracking-wider">Hadir</span></div></div>`;
}
function ups() { const td = hm()[0]; return (S.d.Jadwal || []).filter(j => j.tanggal >= td).sort((a, b) => (a.tanggal + a.mulai).localeCompare(b.tanggal + b.mulai)); }
function upsHtml(L) {
  const [td, t] = hm(); return L.length ? L.map(j => { const d = String(j.tanggal || '').split('-'), live = j.tanggal == td && j.mulai <= t && t < j.selesai,
    bd = live ? ['bg-emerald-100 text-emerald-800 font-bold', 'Sedang Live'] : j.tanggal == td ? ['bg-amber-100 text-amber-800 font-medium', 'Hari Ini'] : ['bg-purple-100 text-purple-800 font-medium', 'Akan Datang'];
    return `<div class="p-3 rounded-xl bg-surface-container-low/70 flex items-start gap-3 hover:bg-surface-container-low transition-colors"><div class="flex flex-col items-center justify-center w-11 h-12 rounded-lg bg-surface-container-lowest text-center shrink-0"><span class="text-[15px] leading-tight font-bold text-on-surface">${E(d[2] || '–')}</span><span class="text-[10px] text-on-surface-variant uppercase">${MON[(+d[1] || 1) - 1]}</span></div><div class="flex-1 min-w-0"><div class="flex items-center justify-between gap-1 mb-0.5"><h4 class="text-[13px] text-on-surface truncate font-semibold">${E(j.mata)}</h4><span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] ${bd[0]}">${bd[1]}</span></div><div class="flex items-center gap-2 text-on-surface-variant text-[11px]"><span class="flex items-center gap-1">${ms('schedule', 'text-[13px]')}${E(j.mulai)} - ${E(j.selesai)}</span><span>•</span><span class="flex items-center gap-1 truncate">${ms('room', 'text-[13px]')}${E(nm('ruang', j.ruang))}</span></div></div></div>`; }).join('') : '<p class="text-body-sm text-outline">Belum ada jadwal mendatang.</p>';
}
const BOX = 'bg-surface-container-lowest rounded-xl shadow-sm ';
function dash() {
  const D = S.d.dash || {}, me = S.d.me, L = (S.d.Lembaga || [])[0] || {}, M = MENU[me.role], J = S.d.Jadwal || [], K = S.d.Kursi || [], B = S.d.BeritaAcara || [], R = S.d.Ruang || [], [td, t] = hm(), U = ups(), nx = U[0];
  const cur = J.find(j => j.tanggal == td && j.mulai <= t && t < j.selesai), done = J.filter(j => j.tanggal < td || (j.tanggal == td && j.selesai <= t)).length, siap = Math.round(100 * new Set(K.map(k => k.jadwal)).size / (J.length || 1)),
    bv = B.filter(x => x.status == 'Valid').length, bw = B.filter(x => x.status == 'Menunggu').length, bp = B.length ? Math.round(bv * 100 / B.length) : 0, st = D.status || [0, 0, 0, 0], tot = st.reduce((a, b) => a + b, 0), cap = R.reduce((a, r) => a + (Number(r.kapasitas) || 0), 0);
  const A = [['Jadwal', 'edit_calendar', 'Kelola Jadwal', 'Atur sesi waktu, ruang ujian, dan alokasi pengawas.', 'blue', J.length + ' Sesi', 'Buka Jadwal'], ['Hadir', 'sensors', 'Daftar Hadir Digital', 'Pantau presensi peserta secara real-time di setiap ruang.', 'emerald', 'LIVE', 'Lihat Presensi'],
    ['BeritaAcara', 'assignment_turned_in', 'Berita Acara', 'Verifikasi rekapitulasi ujian, catatan insiden, dan validasi pimpinan.', 'purple', B.length + ' Masuk', 'Review Dokumen'],
    me.role == 'admin' ? ['Peserta', 'print', 'Cetak Berkas Masal', 'Unduh kartu peserta ujian dalam bentuk PDF dari data master.', 'amber', 'Siap Unduh', 'Buka Cetak'] : ['Denah', 'table_restaurant', 'Denah Kursi', 'Lihat penempatan kursi peserta per ruang ujian.', 'amber', 'Siap Lihat', 'Buka Denah']].filter(a => M.includes(a[0]));
  const KP = [['groups', 'blue', D.peserta || 0, 'Total Peserta', R.length + ' ruang', 'bg-blue-100 text-blue-800'], ['how_to_reg', 'emerald', (D.hadirPct || 0) + '%', 'Rata-rata Hadir', tot + ' data', 'bg-emerald-100 text-emerald-800'],
    ['task_alt', 'purple', `${done} <span class="font-headline-sm text-headline-sm text-on-surface-variant">/ ${J.length}</span>`, 'Sesi Selesai', (J.length ? Math.round(done * 100 / J.length) : 0) + '%', 'bg-purple-100 text-purple-800'], ['history_edu', 'amber', `${bv} <span class="font-headline-sm text-headline-sm text-on-surface-variant">/ ${B.length}</span>`, 'Berita Acara Valid', bw + ' Menunggu', 'bg-amber-100 text-amber-800']];
  return `<div class="flex flex-col w-full gap-space-lg">
  <section class="relative w-full rounded-2xl overflow-hidden bg-gradient-to-r from-primary-container via-primary to-on-primary-fixed text-on-primary p-6 md:p-8 shadow-md"><div class="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none"></div><div class="absolute right-1/3 -bottom-20 w-80 h-80 rounded-full bg-tertiary-container/25 blur-3xl pointer-events-none"></div><div class="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
  <div class="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"><div class="flex-1 max-w-2xl"><div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-lowest/15 backdrop-blur-md mb-3 text-on-primary font-label-sm text-label-sm"><span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span>${E(L.tema || 'Periode Ujian Aktif')}</span></div>
  <h1 class="font-headline-lg text-headline-lg md:text-[28px] md:leading-[34px] font-bold tracking-tight">Selamat Datang Kembali, ${E(me.nama || '')}! 👋</h1><p class="mt-2 font-body-md text-body-md text-on-primary-container max-w-xl leading-relaxed">${E(L.pengumuman || 'Sistem Informasi Pelayanan Administrasi Ujian siap dipantau. Pastikan jadwal, denah kursi, dan berita acara tervalidasi secara akuntabel.')}</p>
  <div class="mt-6 flex flex-wrap items-center gap-3"><a href="#/Jadwal" class="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-surface-container-lowest text-primary font-headline-sm text-label-md hover:bg-surface-container-low transition-all duration-200 shadow-sm active:scale-95">${ms('rocket_launch')}<span>Kelola Jadwal Ujian</span></a><a href="#/${M.includes('Denah') ? 'Denah' : 'Hadir'}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-lowest/15 backdrop-blur-md text-on-primary font-label-md text-label-md hover:bg-surface-container-lowest/25 transition-colors">${ms('visibility', 'text-[18px]')}<span>Monitoring Ruang</span></a></div></div>
  <div class="flex flex-col sm:flex-row lg:flex-col gap-3.5 w-full lg:w-auto shrink-0"><div class="bg-surface-container-lowest/15 backdrop-blur-xl rounded-xl p-4 min-w-[260px] shadow-sm flex flex-col gap-2"><div class="flex items-center justify-between text-on-primary-container"><span class="flex items-center gap-1.5 font-label-sm text-label-sm">${ms('timer', 'text-[16px]')}<span>${cur ? 'Sisa Waktu Sesi Berjalan' : 'Ujian Berikutnya'}</span></span>${cur ? '<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300">Live</span>' : ''}</div><div id=tm data-e="${cur ? cur.tanggal + 'T' + cur.selesai + ':00' : ''}" class="font-metric-headline text-metric-headline tracking-wider text-on-primary tabular-nums">${cur ? cdn(cur.tanggal + 'T' + cur.selesai + ':00') : '--:--:--'}</div><p class="font-body-sm text-body-sm text-on-primary-container truncate">${cur ? E(cur.mata) + ' (' + E(nm('ruang', cur.ruang)) + ')' : nx ? E(nx.mata) + ' • ' + E(nx.tanggal) : 'Belum ada jadwal'}</p></div>
  <div class="bg-surface-container-lowest/15 backdrop-blur-xl rounded-xl p-3.5 min-w-[260px] shadow-sm flex items-center justify-between gap-3"><div class="flex items-center gap-2.5"><div class="w-8 h-8 rounded-lg bg-surface-container-lowest/20 flex items-center justify-center">${ms('verified', 'text-[18px]')}</div><div class="flex flex-col"><span class="font-label-sm text-label-sm text-on-primary-container">Kesiapan Denah Kursi</span><span class="text-label-md text-on-primary font-semibold">${siap}% Siap Cetak</span></div></div></div></div></div></section>
  <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">${A.map(a => `<div class="group relative ${BOX}p-5 hover:shadow-md transition-all duration-200 flex flex-col justify-between"><div><div class="flex items-center justify-between mb-3.5"><div class="w-11 h-11 rounded-xl bg-${a[4]}-50 text-${a[4]}-600 flex items-center justify-center group-hover:scale-105 transition-transform">${ms(a[1], 'text-[24px]')}</div><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-${a[4]}-100 text-${a[4]}-800 font-semibold">${a[5] == 'LIVE' ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping"></span>' : ''}${a[5]}</span></div><h2 class="font-headline-sm text-headline-sm text-on-surface">${a[2]}</h2><p class="mt-1 font-body-sm text-body-sm text-on-surface-variant leading-snug">${a[3]}</p></div><a href="#/${a[0]}" class="mt-4 inline-flex items-center justify-center gap-1.5 w-full h-9 rounded-lg bg-${a[4]}-600 hover:bg-${a[4]}-700 text-white font-label-md text-label-md font-medium transition-colors shadow-sm"><span>${a[6]}</span>${ms('arrow_forward', 'text-[16px]')}</a></div>`).join('')}</section>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start"><div class="lg:col-span-8 flex flex-col gap-space-lg"><div><div class="flex items-center justify-between mb-3"><h2 class="font-headline-md text-headline-md text-on-surface">Ringkasan Operasional Ujian</h2></div>
  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">${KP.map(k => `<div class="${BOX}p-4 flex flex-col justify-between"><div class="flex items-center justify-between"><div class="w-9 h-9 rounded-lg bg-${k[1]}-50 text-${k[1]}-600 flex items-center justify-center">${ms(k[0])}</div><span class="inline-flex items-center px-1.5 py-0.5 rounded-full ${k[5]} text-[10px] font-bold">${k[4]}</span></div><div class="mt-3"><div class="font-metric-headline text-metric-headline text-on-surface">${k[2]}</div><div class="font-body-sm text-body-sm text-on-surface-variant">${k[3]}</div></div></div>`).join('')}</div></div>
  <div class="grid grid-cols-1 md:grid-cols-12 gap-space-lg"><div class="md:col-span-7 ${BOX}p-5 flex flex-col justify-between"><div><div class="flex items-center justify-between mb-1"><h3 class="font-headline-sm text-headline-sm text-on-surface">Tren Kehadiran Harian</h3><span class="inline-flex items-center gap-1 text-[11px] text-primary font-semibold"><span class="w-2 h-2 rounded-full bg-primary"></span>Per sesi ujian</span></div><p class="font-body-sm text-body-sm text-on-surface-variant mb-4">Jumlah peserta hadir pada setiap sesi ujian</p></div>${line(D.tren || [])}</div>
  <div class="md:col-span-5 ${BOX}p-5 flex flex-col justify-between"><div><div class="flex items-center justify-between mb-1"><h3 class="font-headline-sm text-headline-sm text-on-surface">Distribusi Presensi</h3><span class="text-[11px] text-on-surface-variant">Semua sesi</span></div><p class="font-body-sm text-body-sm text-on-surface-variant">Total ${tot} data presensi</p></div>
  <div class="my-4 flex items-center justify-center gap-6">${donut(st)}<div class="flex flex-col gap-2 font-label-md text-label-md">${['Hadir', 'Izin', 'Sakit', 'Alpa'].map((s, i) => `<div class="flex items-center justify-between gap-3"><div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:${['#16A34A', '#2563EB', '#F59E0B', '#EF4444'][i]}"></span><span class="text-on-surface">${s}</span></div><span class="font-bold text-on-surface">${tot ? Math.round(st[i] * 100 / tot) : 0}%</span></div>`).join('')}</div></div>
  <div class="pt-2 border-t border-surface-container-low flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant"><span>${st[0]} peserta tercatat hadir</span><a href="#/Hadir" class="text-primary font-semibold hover:underline">Detail →</a></div></div></div>
  <div class="${BOX}p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"><div class="flex items-center gap-3"><div class="w-10 h-10 rounded-xl bg-primary-container/10 text-primary flex items-center justify-center shrink-0">${ms('meeting_room', 'text-[22px]')}</div><div><h4 class="font-headline-sm text-headline-sm text-on-surface">Kapasitas & Penggunaan Ruang Ujian</h4><p class="font-body-sm text-body-sm text-on-surface-variant">${R.length} ruangan terdaftar • total kapasitas ${cap} kursi</p></div></div><a href="#/${M.includes('Denah') ? 'Denah' : 'Jadwal'}" class="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-surface-container-low text-primary hover:bg-surface-container font-label-md text-label-md transition-colors">${ms('table_restaurant', 'text-[18px]')}<span>Lihat Denah Kursi</span></a></div></div>
  <div class="lg:col-span-4 flex flex-col gap-space-lg"><div class="${BOX}p-5 flex flex-col"><div class="flex items-start justify-between"><div class="flex items-center gap-3"><div class="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-bold shadow-sm">${E(ini(me.nama))}</div><div class="flex flex-col"><span class="font-headline-sm text-headline-sm text-on-surface leading-tight">${E(me.nama || '')}</span><span class="font-body-sm text-body-sm text-on-surface-variant">${E(me.email == 'darurat' ? 'Akses darurat' : me.email || '')}</span><span class="mt-1 inline-block w-fit text-[10px] px-2 py-0.5 rounded-full bg-primary-container/10 text-primary font-semibold">${ROLE[me.role]}</span></div></div></div>
  <div class="mt-4 pt-4 border-t border-surface-container-low flex flex-col gap-1.5"><div class="flex items-center justify-between font-label-sm text-label-sm"><span class="text-on-surface-variant">Kelengkapan Administrasi</span><span class="font-bold text-primary">${bp}%</span></div><div class="w-full h-2 rounded-full bg-surface-container-low overflow-hidden"><div class="h-full bg-primary rounded-full transition-all duration-500" style="width:${bp}%"></div></div><p class="text-[11px] text-outline">${bv}/${B.length} berita acara telah divalidasi</p></div></div>
  <div class="${BOX}p-5 flex flex-col gap-4"><div class="flex items-center justify-between"><div class="flex items-center gap-2">${ms('pending_actions', 'text-primary text-[20px]')}<h3 class="font-headline-sm text-headline-sm text-on-surface">Ujian Mendatang</h3></div><a href="#/Jadwal" class="text-primary font-label-sm text-label-sm font-semibold hover:underline">Lihat Semua (${J.length})</a></div><div class="flex flex-col gap-3">${upsHtml(U.slice(0, 3))}</div></div>
  <div class="bg-gradient-to-br from-surface-container-lowest to-surface-container-low rounded-xl p-5 shadow-sm flex flex-col gap-3"><div class="flex items-center justify-between"><div class="flex items-center gap-2"><div class="w-7 h-7 rounded-lg bg-error-container text-error flex items-center justify-center">${ms('campaign', 'text-[16px]')}</div><h3 class="font-headline-sm text-headline-sm text-on-surface">Pengumuman Penting</h3></div><span class="text-[10px] text-error font-bold uppercase tracking-wider">Wajib Baca</span></div><div class="p-3.5 rounded-xl bg-surface-container-lowest flex flex-col gap-2"><p class="font-body-sm text-body-sm text-on-surface leading-relaxed whitespace-pre-line">${E(L.tata_tertib || L.pengumuman || 'Belum ada pengumuman.')}</p><span class="text-[11px] text-on-surface-variant">Diterbitkan: ${E(L.nama || 'Panitia Ujian')}</span></div></div></div></div></div>`;
}
function psr() {
  const p = S.d.peserta || {}, L = (S.d.Lembaga || [])[0] || {}, J = S.d.jadwal || [];
  return `<div class="flex flex-col gap-space-lg"><section class="relative rounded-2xl overflow-hidden bg-gradient-to-r from-primary-container via-primary to-on-primary-fixed text-on-primary p-6 md:p-8 shadow-md"><div class="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div><div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6"><div class="max-w-2xl"><div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 mb-3 text-label-sm"><span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>${E(L.tema || 'Portal Peserta')}</div><h1 class="text-[28px] leading-[34px] font-bold">Selamat Datang, ${E(p.nama || '')}! 👋</h1><p class="mt-2 text-on-primary-container">NIS/NIM ${E(p.nis)} • ${E(p.kelas)} • Nomor peserta ${E(p.nomor)}</p><button onclick="kartu()" class="mt-6 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-white text-primary font-semibold shadow-sm active:scale-95">${ms('download')}Unduh Kartu Ujian (PDF)</button></div><div class="bg-white/15 backdrop-blur-xl rounded-xl p-4 min-w-[220px]"><div class="text-metric-headline font-bold">${J.length}</div><div class="text-body-sm text-on-primary-container">Jadwal ujian Anda</div></div></div></section>
  <div class="card"><h2 style="margin-bottom:12px">Jadwal, Ruang & Nomor Kursi</h2><div class=tw><table><thead><tr><th>Mata Ujian</th><th>Tanggal</th><th>Jam</th><th>Ruang</th><th>Kursi</th></tr></thead><tbody>${J.map(j => `<tr><td>${E(j.mata)}</td><td>${E(j.tanggal)}</td><td>${E(j.mulai)}–${E(j.selesai)}</td><td>${E(j.ruang)}</td><td><b>${E(j.kursi)}</b></td></tr>`).join('') || '<tr><td colspan=5 class=mut>Penempatan kursi belum tersedia.</td></tr>'}</tbody></table></div></div>
  <div class="card"><h2>Tata Tertib</h2><p class=mut style="white-space:pre-line;margin-top:8px">${E(L.tata_tertib || '')}</p></div></div>`;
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
