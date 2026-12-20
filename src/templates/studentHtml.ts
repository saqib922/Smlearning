import type { BundleConfig } from '../types';

export function generateStudentHtml(config: BundleConfig): string {
  const safeName = (config.instituteName || 'S.M Learning Institute').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCurrency = (config.currencySymbol || 'PKR').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeDueDay = Math.min(28, Math.max(1, Number(config.feeDueDay) || 5));
  const safeRequirePin = config.requirePin ? 'true' : 'false';
  const safeSupport = (config.supportContact || 'Institute Desk').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — Student Portal</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    body { font-family: 'DM Sans', system-ui, sans-serif; background: #F8FAFC; color: #0F172A; }
    h1, h2, h3, .font-display { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    .font-mono { font-family: 'JetBrains Mono', monospace; }
    .tabular { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="min-h-screen flex flex-col">

  <div id="toast" class="fixed bottom-4 right-4 z-50 hidden max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg"></div>

  <!-- Student-Only Header (Zero Admin Links) -->
  <header class="bg-white border-b border-slate-200 sticky top-0 z-30">
    <div class="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
      <div class="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 whitespace-nowrap">
        <i class="fa-solid fa-graduation-cap text-[#1E3A5F] mr-2"></i><span id="brandName">${safeName}</span>
      </div>
      <button id="btnLogout" onclick="logout()" class="hidden text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap">
        <i class="fa-solid fa-right-from-bracket mr-1"></i>Sign Out
      </button>
    </div>
  </header>

  <main class="flex-1 max-w-5xl w-full mx-auto px-4 py-6">

    <!-- STUDENT LOGIN & NEW REGISTRATION -->
    <section id="viewAuth" class="max-w-md mx-auto mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div class="grid grid-cols-2 border-b border-slate-200 text-sm font-medium">
        <button id="tabBtnLogin" onclick="switchAuthMode('login')" class="py-3 bg-white text-[#1E3A5F] border-b-2 border-[#1E3A5F]">Student Login</button>
        <button id="tabBtnReg" onclick="switchAuthMode('register')" class="py-3 bg-slate-50 text-slate-600 border-b-2 border-transparent">New Registration</button>
      </div>

      <!-- Login Form -->
      <form id="formLogin" onsubmit="handleStudentLogin(event)" class="p-6 space-y-4">
        <p class="text-sm text-slate-600">Enter your Roll Number to check homework, tests, attendance, marks, and PKR fee status.</p>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Roll Number</label>
          <input id="studentRollInput" type="text" required placeholder="e.g. 101" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">4-Digit PIN <span class="text-slate-400 font-normal">(${config.requirePin ? 'Required' : 'Optional'})</span></label>
          <input id="studentPinInput" type="password" inputmode="numeric" maxlength="6" ${config.requirePin ? 'required' : ''} placeholder="••••" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        </div>
        <p id="loginError" class="hidden text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"></p>
        <button id="btnLogin" type="submit" class="w-full bg-[#1E3A5F] hover:bg-[#162C49] text-white font-semibold text-sm py-2.5 rounded-lg">View My Dashboard</button>
      </form>

      <!-- New Student Registration Form -> Goes directly to Admin Database -->
      <form id="formRegister" onsubmit="handleRegistration(event)" class="hidden p-6 space-y-3">
        <p class="text-sm text-slate-600">Submit your details. Your admission request goes straight to the institute Admin database.</p>
        <input name="StudentName" required placeholder="Full Name" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        <input name="Class" required placeholder="Class / Batch (e.g. Class 10)" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        <input name="Contact" required placeholder="Phone / WhatsApp Number" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        <textarea name="Message" rows="2" placeholder="Preferred timing or note (optional)" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"></textarea>
        <button id="btnReg" type="submit" class="w-full bg-[#1E3A5F] hover:bg-[#162C49] text-white font-semibold text-sm py-2.5 rounded-lg">Send Admission Request</button>
      </form>
    </section>

    <!-- STUDENT DASHBOARD -->
    <section id="viewDashboard" class="hidden space-y-6">
      <div id="upcomingBanner"></div>
      <div id="profileCard"></div>

      <div class="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        <button onclick="switchTab('overview')" data-stab="overview" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-[#1E3A5F] text-[#1E3A5F]">Overview</button>
        <button onclick="switchTab('homework')" data-stab="homework" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Homework &amp; Tasks</button>
        <button onclick="switchTab('tests')" data-stab="tests" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Tests &amp; Marks</button>
        <button onclick="switchTab('attendance')" data-stab="attendance" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Attendance</button>
        <button onclick="switchTab('fees')" data-stab="fees" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Fees &amp; Dues</button>
        <button onclick="switchTab('request')" data-stab="request" class="stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Send Request</button>
      </div>

      <div id="tabContent" class="space-y-6"></div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-white mt-12">
    <div class="max-w-5xl mx-auto px-4 py-4 text-xs text-slate-500 text-center">
      ${safeName} · Student Portal · Support: ${safeSupport}
    </div>
  </footer>

  <script>
    var APP_CONFIG = {
      instituteName: '${safeName}',
      currencySymbol: '${safeCurrency}',
      feeDueDay: ${safeDueDay},
      requirePin: ${safeRequirePin},
      supportContact: '${safeSupport}'
    };
    try {
      var injected = <?!= configJson ?>;
      if (injected && injected.instituteName) APP_CONFIG = injected;
    } catch (e) {}

    var STATE = { data: null, roll: '', pin: '', tab: 'overview' };

    function esc(s) {
      return String(s === null || s === undefined ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function money(n) {
      var num = Number(n) || 0;
      var c = String(APP_CONFIG.currencySymbol || 'PKR').trim();
      var sep = /^[A-Za-z.]+$/.test(c) ? ' ' : '';
      return c + sep + num.toLocaleString();
    }
    function toast(msg, type) {
      var el = document.getElementById('toast');
      el.textContent = msg;
      el.className = 'fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ' +
        (type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800');
      setTimeout(function() { el.classList.add('hidden'); }, 3500);
    }
    function gasCall(fnName) {
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function(resolve, reject) {
        if (typeof google === 'undefined' || !google.script || !google.script.run) {
          reject(new Error('Apps Script runtime not found.'));
          return;
        }
        var runner = google.script.run.withSuccessHandler(resolve).withFailureHandler(reject);
        runner[fnName].apply(runner, args);
      });
    }
    function switchAuthMode(mode) {
      document.getElementById('formLogin').classList.toggle('hidden', mode !== 'login');
      document.getElementById('formRegister').classList.toggle('hidden', mode !== 'register');
      document.getElementById('tabBtnLogin').className = 'py-3 border-b-2 ' + (mode === 'login' ? 'bg-white text-[#1E3A5F] border-[#1E3A5F]' : 'bg-slate-50 text-slate-600 border-transparent');
      document.getElementById('tabBtnReg').className = 'py-3 border-b-2 ' + (mode === 'register' ? 'bg-white text-[#1E3A5F] border-[#1E3A5F]' : 'bg-slate-50 text-slate-600 border-transparent');
    }
    function logout() {
      STATE.data = null; STATE.roll = ''; STATE.pin = '';
      document.getElementById('viewDashboard').classList.add('hidden');
      document.getElementById('viewAuth').classList.remove('hidden');
      document.getElementById('btnLogout').classList.add('hidden');
    }
    function handleStudentLogin(e) {
      e.preventDefault();
      var roll = document.getElementById('studentRollInput').value.trim();
      var pin = document.getElementById('studentPinInput').value.trim();
      var err = document.getElementById('loginError');
      err.classList.add('hidden');
      document.getElementById('btnLogin').disabled = true;
      gasCall('studentLogin', roll, pin).then(function(res) {
        if (!res || !res.ok) { err.textContent = (res && res.error) || 'Login failed.'; err.classList.remove('hidden'); return; }
        STATE.data = res; STATE.roll = roll; STATE.pin = pin; STATE.tab = 'overview';
        document.getElementById('viewAuth').classList.add('hidden');
        document.getElementById('viewDashboard').classList.remove('hidden');
        document.getElementById('btnLogout').classList.remove('hidden');
        renderDashboard();
      }).catch(function(ex) {
        err.textContent = ex.message || 'Connection error.'; err.classList.remove('hidden');
      }).finally(function() {
        document.getElementById('btnLogin').disabled = false;
      });
    }
    function handleRegistration(e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var p = {}; fd.forEach(function(v, k) { p[k] = v; });
      document.getElementById('btnReg').disabled = true;
      gasCall('submitStudentRegistration', p).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        toast(res.message); e.target.reset(); switchAuthMode('login');
      }).catch(function(ex) { toast(ex.message, 'error'); })
        .finally(function() { document.getElementById('btnReg').disabled = false; });
    }
    function switchTab(t) {
      STATE.tab = t;
      document.querySelectorAll('.stab').forEach(function(b) {
        var act = b.getAttribute('data-stab') === t;
        b.className = 'stab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 ' + (act ? 'border-[#1E3A5F] text-[#1E3A5F]' : 'border-transparent text-slate-600');
      });
      renderTab();
    }
    function renderDashboard() {
      var d = STATE.data, p = d.profile, f = d.fees, rem = f.upcomingReminder;
      document.getElementById('upcomingBanner').innerHTML =
        '<div class="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-900">' +
        '<div><i class="fa-solid fa-bell mr-2 text-amber-600"></i><strong>Upcoming Fee Reminder:</strong> ' + esc(rem.monthLabel) + ' due on <strong>' + esc(rem.dueDate) + '</strong>.</div>' +
        '<span class="font-mono font-semibold tabular">' + money(rem.amount) + '</span></div>';

      document.getElementById('profileCard').innerHTML =
        '<div class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
        '<div><div class="text-xs font-mono text-slate-500">Roll No ' + esc(p.RollNo) + ' · ' + esc(p.Class) + '</div>' +
        '<h2 class="font-display text-xl font-bold text-slate-900 mt-0.5">' + esc(p.Name) + '</h2>' +
        '<div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">' +
        '<span><i class="fa-regular fa-clock mr-1"></i>' + esc(p.BatchTiming || 'N/A') + '</span>' +
        '<span><i class="fa-solid fa-phone mr-1"></i>' + esc(p.Contact || 'N/A') + '</span>' +
        '<span><i class="fa-regular fa-calendar mr-1"></i>Admitted: ' + esc(p.AdmissionDate || 'N/A') + '</span></div></div>' +
        '<div class="flex items-center gap-5"><div class="text-right"><div class="text-xs text-slate-500">' + esc(f.currentMonth) + '</div>' +
        '<span class="inline-block mt-1 px-2 py-0.5 rounded text-xs font-semibold border ' + (f.currentMonthStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200') + '">' + esc(f.currentMonthStatus) + '</span></div>' +
        '<div class="text-right"><div class="text-xs text-slate-500">Attendance</div><div class="font-mono font-bold text-lg tabular">' + d.attendance.percentage + '%</div></div></div></div>';
      switchTab(STATE.tab);
    }
    function renderTab() {
      var d = STATE.data, box = document.getElementById('tabContent');
      if (STATE.tab === 'overview') {
        var subs = d.progress.subjects.length ? d.progress.subjects.map(function(s) {
          return '<div><div class="flex justify-between text-sm mb-1"><span>' + esc(s.subject) + '</span><span class="font-mono text-xs tabular">' + s.obtained + '/' + s.maxMarks + ' (' + s.percentage + '%)</span></div>' +
            '<div class="h-2 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#1E3A5F]" style="width:' + s.percentage + '%"></div></div></div>';
        }).join('') : '<p class="text-sm text-slate-500">No marks recorded yet.</p>';
        box.innerHTML = '<div class="grid md:grid-cols-2 gap-6">' +
          '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4"><div class="flex justify-between"><h3 class="font-display font-semibold">Progress Overview</h3><span class="font-mono font-bold text-xl text-[#1E3A5F] tabular">' + d.progress.overallPercent + '%</span></div>' + subs + '</div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4"><h3 class="font-display font-semibold">Fee &amp; Attendance</h3>' +
          '<div class="grid grid-cols-2 gap-3"><div class="p-3 bg-slate-50 rounded-lg"><div class="text-xs text-slate-500">Monthly Fee</div><div class="font-mono font-semibold tabular">' + money(d.fees.monthlyFee) + '</div></div>' +
          '<div class="p-3 rounded-lg border ' + (d.fees.previousDues > 0 ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200') + '"><div class="text-xs">Previous Dues</div><div class="font-mono font-semibold tabular">' + money(d.fees.previousDues) + '</div></div></div>' +
          '<div><div class="flex justify-between text-xs mb-1"><span>Present ' + d.attendance.present + ' · Absent ' + d.attendance.absent + ' · Leave ' + d.attendance.leave + '</span><span class="font-mono font-semibold tabular">' + d.attendance.percentage + '%</span></div>' +
          '<div class="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-emerald-600" style="width:' + d.attendance.percentage + '%"></div></div></div></div></div>';
        return;
      }
      if (STATE.tab === 'homework') {
        box.innerHTML = d.homework.length ? '<div class="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">' + d.homework.map(function(h) {
          return '<div class="p-4 flex justify-between gap-3"><div><div class="text-xs text-slate-500">' + esc(h.Subject) + ' · ' + esc(h.Type) + '</div><div class="font-semibold">' + esc(h.Title) + '</div><p class="text-sm text-slate-600 mt-1">' + esc(h.Description) + '</p></div><div class="text-xs font-mono text-slate-500 whitespace-nowrap">Due ' + esc(h.DueDate) + '</div></div>';
        }).join('') + '</div>' : '<div class="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">No homework posted.</div>';
        return;
      }
      if (STATE.tab === 'tests') {
        var up = d.upcomingTests.map(function(t) { return '<div class="p-4 flex justify-between"><div><div class="text-xs text-slate-500">' + esc(t.Subject) + '</div><div class="font-semibold">' + esc(t.TestName) + '</div><div class="text-sm text-slate-600">Syllabus: ' + esc(t.Syllabus) + '</div></div><div class="text-xs font-mono font-semibold">' + esc(t.TestDate) + '</div></div>'; }).join('') || '<div class="p-6 text-sm text-slate-500 text-center">No upcoming tests.</div>';
        var mk = d.marks.map(function(m) { return '<tr class="border-t border-slate-100"><td class="py-2.5 px-4 font-medium">' + esc(m.TestName) + '</td><td class="py-2.5 px-4">' + esc(m.Subject) + '</td><td class="py-2.5 px-4 text-right font-mono tabular">' + esc(m.MarksObtained) + '/' + esc(m.MaxMarks) + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="py-6 text-center text-sm text-slate-500">No marks yet.</td></tr>';
        box.innerHTML = '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><div class="px-5 py-3 border-b border-slate-200 font-display font-semibold">Upcoming Tests</div><div class="divide-y divide-slate-100">' + up + '</div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><div class="px-5 py-3 border-b border-slate-200 font-display font-semibold">Past Results</div><table class="w-full text-sm"><thead class="bg-slate-50 text-left text-xs text-slate-500"><tr><th class="py-2 px-4">Test</th><th class="py-2 px-4">Subject</th><th class="py-2 px-4 text-right">Score</th></tr></thead><tbody>' + mk + '</tbody></table></div>';
        return;
      }
      if (STATE.tab === 'attendance') {
        var rows = d.attendance.recent.map(function(a) { return '<tr class="border-t border-slate-100"><td class="py-2.5 px-4 font-mono text-xs">' + esc(a.Date) + '</td><td class="py-2.5 px-4">' + esc(a.Status) + '</td><td class="py-2.5 px-4 text-xs text-slate-500">' + esc(a.Remarks || '—') + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="py-6 text-center text-sm text-slate-500">No attendance yet.</td></tr>';
        box.innerHTML = '<div class="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-4 gap-3 text-center">' +
          '<div><div class="text-xs text-emerald-700">Present</div><div class="font-mono font-bold text-xl tabular">' + d.attendance.present + '</div></div>' +
          '<div><div class="text-xs text-red-700">Absent</div><div class="font-mono font-bold text-xl tabular">' + d.attendance.absent + '</div></div>' +
          '<div><div class="text-xs text-amber-700">Leave</div><div class="font-mono font-bold text-xl tabular">' + d.attendance.leave + '</div></div>' +
          '<div><div class="text-xs text-slate-500">Rate</div><div class="font-mono font-bold text-xl tabular">' + d.attendance.percentage + '%</div></div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><table class="w-full text-sm"><thead class="bg-slate-50 text-left text-xs text-slate-500"><tr><th class="py-2 px-4">Date</th><th class="py-2 px-4">Status</th><th class="py-2 px-4">Remarks</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        return;
      }
      if (STATE.tab === 'fees') {
        var fh = d.fees.history.map(function(f) { return '<tr class="border-t border-slate-100"><td class="py-2.5 px-4">' + esc(f.Month) + ' ' + esc(f.Year) + '</td><td class="py-2.5 px-4 text-right font-mono tabular">' + money(f.AmountPaid) + '</td><td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded text-xs font-semibold border ' + (f.PaymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200') + '">' + esc(f.PaymentStatus) + '</span></td><td class="py-2.5 px-4 text-xs text-slate-500">' + esc(f.PaymentDate || '—') + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="py-6 text-center text-sm text-slate-500">No payments recorded.</td></tr>';
        box.innerHTML = '<div class="grid sm:grid-cols-3 gap-4">' +
          '<div class="bg-white border border-slate-200 rounded-xl p-5"><div class="text-xs text-slate-500">Monthly Fee</div><div class="font-mono font-bold text-2xl tabular mt-1">' + money(d.fees.monthlyFee) + '</div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-5"><div class="text-xs text-slate-500">' + esc(d.fees.currentMonth) + ' Status</div><div class="mt-2 inline-block px-2.5 py-1 rounded text-sm font-bold border ' + (d.fees.currentMonthStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200') + '">' + esc(d.fees.currentMonthStatus) + '</div></div>' +
          '<div class="rounded-xl p-5 border ' + (d.fees.previousDues > 0 ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200') + '"><div class="text-xs">Previous Dues</div><div class="font-mono font-bold text-2xl tabular mt-1">' + money(d.fees.previousDues) + '</div></div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><table class="w-full text-sm"><thead class="bg-slate-50 text-left text-xs text-slate-500"><tr><th class="py-2 px-4">Month</th><th class="py-2 px-4 text-right">Paid</th><th class="py-2 px-4">Status</th><th class="py-2 px-4">Date</th></tr></thead><tbody>' + fh + '</tbody></table></div>';
        return;
      }
      if (STATE.tab === 'request') {
        var reqList = (d.requests || []).map(function(r) {
          var badge = r.Status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.Status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200';
          return '<div class="p-4 flex flex-wrap justify-between gap-2"><div><div class="text-xs text-slate-500">' + esc(r.RequestType) + ' · ' + esc(r.SubmittedAt) + '</div><div class="text-sm font-medium">' + esc(r.Message || r.AmountOrRef) + '</div></div><span class="h-fit px-2 py-0.5 rounded text-xs font-semibold border ' + badge + '">' + esc(r.Status) + '</span></div>';
        }).join('') || '<div class="p-6 text-sm text-slate-500 text-center">No requests sent yet.</div>';
        box.innerHTML = '<div class="grid md:grid-cols-2 gap-6">' +
          '<form onsubmit="sendRequest(event)" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
          '<h3 class="font-display font-semibold">Send Data to Admin Panel</h3>' +
          '<select name="RequestType" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"><option value="Leave">Leave Application</option><option value="FeeProof">Fee Payment Proof (EasyPaisa / JazzCash / Bank)</option><option value="Query">Question / Correction</option></select>' +
          '<input name="DateOrMonth" placeholder="Date or Month (e.g. 2026-12-22 or Dec 2026)" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="AmountOrRef" placeholder="PKR Amount / Txn Ref (for Fee Proof)" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<textarea name="Message" rows="3" required placeholder="Write details for Admin..." class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"></textarea>' +
          '<button type="submit" class="w-full py-2.5 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Submit to Admin</button></form>' +
          '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><div class="px-5 py-3 border-b border-slate-200 font-display font-semibold">My Submitted Requests</div><div class="divide-y divide-slate-100">' + reqList + '</div></div></div>';
      }
    }
    function sendRequest(e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var p = {}; fd.forEach(function(v, k) { p[k] = v; });
      gasCall('submitStudentRequest', STATE.roll, STATE.pin, p).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        STATE.data.requests = res.requests || STATE.data.requests;
        e.target.reset(); renderTab(); toast(res.message);
      }).catch(function(ex) { toast(ex.message, 'error'); });
    }
  </script>
</body>
</html>`;
}
