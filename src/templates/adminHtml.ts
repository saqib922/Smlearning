import type { BundleConfig } from '../types';

export function generateAdminHtml(config: BundleConfig): string {
  const safeName = (config.instituteName || 'S.M Learning Institute').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCurrency = (config.currencySymbol || 'PKR').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — Admin Panel</title>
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

  <header class="bg-[#0F172A] text-white sticky top-0 z-30">
    <div class="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
      <div class="font-display font-bold text-base sm:text-lg whitespace-nowrap">
        <i class="fa-solid fa-shield-halved text-amber-400 mr-2"></i>${safeName} · Admin
      </div>
      <button id="btnLogout" onclick="logout()" class="hidden text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap">
        <i class="fa-solid fa-right-from-bracket mr-1"></i>Lock Admin
      </button>
    </div>
  </header>

  <main class="flex-1 max-w-6xl w-full mx-auto px-4 py-6">

    <!-- PRIVATE ADMIN LOGIN -->
    <section id="viewAdminLogin" class="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <h1 class="font-display text-2xl font-bold text-slate-900">Admin Panel Login</h1>
      <p class="mt-1 text-sm text-slate-600">Private owner URL (<span class="font-mono text-xs">?page=admin</span>). Password is verified server-side inside <span class="font-mono text-xs">Code.gs</span>.</p>
      <form onsubmit="handleAdminLogin(event)" class="mt-6 space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Admin Password</label>
          <input id="adminPw" type="password" required placeholder="Enter admin password" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
        </div>
        <p id="loginErr" class="hidden text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"></p>
        <button id="btnLogin" type="submit" class="w-full bg-[#1E3A5F] hover:bg-[#162C49] text-white font-semibold text-sm py-2.5 rounded-lg">Unlock Database</button>
      </form>
    </section>

    <!-- ADMIN DASHBOARD -->
    <section id="viewAdmin" class="hidden space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-bold text-slate-900">Shared Database Control</h1>
          <p class="text-sm text-slate-600">All student logins, registrations, leave requests, and fee proofs sync here automatically.</p>
        </div>
        <button onclick="refreshData()" class="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
          <i class="fa-solid fa-rotate mr-1"></i>Refresh Sheet
        </button>
      </div>

      <div id="statsGrid" class="grid grid-cols-2 lg:grid-cols-4 gap-4"></div>

      <div class="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        <button onclick="switchTab('inbox')" data-atab="inbox" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-[#1E3A5F] text-[#1E3A5F]">Student Inbox</button>
        <button onclick="switchTab('students')" data-atab="students" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Students</button>
        <button onclick="switchTab('attendance')" data-atab="attendance" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Attendance</button>
        <button onclick="switchTab('homework')" data-atab="homework" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Homework &amp; Tests</button>
        <button onclick="switchTab('marks')" data-atab="marks" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Enter Marks</button>
        <button onclick="switchTab('fees')" data-atab="fees" class="atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 border-transparent text-slate-600">Manage Fees</button>
      </div>

      <div id="adminContent" class="space-y-6"></div>
    </section>
  </main>

  <script>
    var APP_CONFIG = { instituteName: '${safeName}', currencySymbol: '${safeCurrency}' };
    try {
      var injected = <?!= configJson ?>;
      if (injected && injected.instituteName) APP_CONFIG = injected;
    } catch (e) {}

    var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var STATE = { pw: '', data: null, tab: 'inbox', attDate: new Date().toISOString().slice(0, 10), attClass: '' };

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
    function logout() {
      STATE.pw = ''; STATE.data = null;
      document.getElementById('adminPw').value = '';
      document.getElementById('viewAdmin').classList.add('hidden');
      document.getElementById('viewAdminLogin').classList.remove('hidden');
      document.getElementById('btnLogout').classList.add('hidden');
    }
    function handleAdminLogin(e) {
      e.preventDefault();
      var pw = document.getElementById('adminPw').value;
      var err = document.getElementById('loginErr');
      err.classList.add('hidden');
      document.getElementById('btnLogin').disabled = true;
      gasCall('adminLogin', pw).then(function(res) {
        if (!res || !res.ok) { err.textContent = (res && res.error) || 'Invalid password.'; err.classList.remove('hidden'); return; }
        STATE.pw = pw; STATE.data = res; STATE.attClass = res.classes[0] || '';
        document.getElementById('viewAdminLogin').classList.add('hidden');
        document.getElementById('viewAdmin').classList.remove('hidden');
        document.getElementById('btnLogout').classList.remove('hidden');
        renderAdmin();
      }).catch(function(ex) { err.textContent = ex.message; err.classList.remove('hidden'); })
        .finally(function() { document.getElementById('btnLogin').disabled = false; });
    }
    function refreshData() {
      gasCall('getAdminDashboard', STATE.pw).then(function(res) {
        if (res && res.ok) { STATE.data = res; renderAdmin(); toast('Database refreshed.'); }
      });
    }
    function switchTab(t) {
      STATE.tab = t;
      document.querySelectorAll('.atab').forEach(function(b) {
        var act = b.getAttribute('data-atab') === t;
        b.className = 'atab px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 ' + (act ? 'border-[#1E3A5F] text-[#1E3A5F]' : 'border-transparent text-slate-600');
      });
      renderTab();
    }
    function renderAdmin() {
      var st = STATE.data.stats;
      document.getElementById('statsGrid').innerHTML =
        '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500">Total Students</div><div class="font-mono font-bold text-2xl tabular mt-1">' + st.totalStudents + '</div></div>' +
        '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500">Pending Dues</div><div class="font-mono font-bold text-2xl text-red-700 tabular mt-1">' + money(st.totalPendingDues) + '</div></div>' +
        '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500">Today\\'s Present</div><div class="font-mono font-bold text-2xl text-emerald-700 tabular mt-1">' + st.todayPresent + '/' + st.todayTotalMarked + '</div></div>' +
        '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500">Pending Requests</div><div class="font-mono font-bold text-2xl text-amber-700 tabular mt-1">' + st.pendingRequestsCount + '</div></div>';
      switchTab(STATE.tab);
    }
    function renderTab() {
      var d = STATE.data, box = document.getElementById('adminContent');
      if (STATE.tab === 'inbox') {
        var items = (d.requests || []).map(function(r) {
          var badge = r.Status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.Status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200';
          var actions = r.Status === 'Pending'
            ? '<div class="flex gap-2"><button onclick="actReq(\\'' + esc(r.RequestID) + '\\',\\'approve\\')" class="px-3 py-1 text-xs font-semibold bg-emerald-700 text-white rounded-md">Approve</button>' +
              '<button onclick="actReq(\\'' + esc(r.RequestID) + '\\',\\'reject\\')" class="px-3 py-1 text-xs font-semibold bg-white border border-red-300 text-red-700 rounded-md">Reject</button></div>'
            : '<span class="px-2 py-0.5 rounded text-xs font-semibold border ' + badge + '">' + esc(r.Status) + '</span>';
          return '<div class="p-4 flex flex-wrap items-start justify-between gap-3"><div><div class="text-xs text-slate-500">' + esc(r.RequestType) + ' · ' + esc(r.SubmittedAt) + (r.RollNo ? ' · Roll ' + esc(r.RollNo) : ' · New Student') + '</div>' +
            '<div class="font-semibold text-slate-900">' + esc(r.StudentName) + ' (' + esc(r.Class) + ')</div>' +
            '<div class="text-xs text-slate-600">' + esc(r.Contact) + (r.DateOrMonth ? ' · ' + esc(r.DateOrMonth) : '') + (r.AmountOrRef ? ' · ' + esc(r.AmountOrRef) : '') + '</div>' +
            '<p class="text-sm text-slate-700 mt-1">' + esc(r.Message) + '</p></div>' + actions + '</div>';
        }).join('') || '<div class="p-8 text-center text-sm text-slate-500">No student submissions yet.</div>';
        box.innerHTML = '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><div class="px-5 py-3.5 border-b border-slate-200 font-display font-semibold">Incoming Submissions from Student App</div><div class="divide-y divide-slate-100">' + items + '</div></div>';
        return;
      }
      if (STATE.tab === 'students') {
        var rows = d.students.map(function(s) {
          return '<tr class="border-t border-slate-100"><td class="py-2.5 px-4 font-mono text-xs">' + esc(s.RollNo) + '</td><td class="py-2.5 px-4 font-medium">' + esc(s.Name) + '</td><td class="py-2.5 px-4">' + esc(s.Class) + '</td><td class="py-2.5 px-4 text-right font-mono tabular">' + money(s.MonthlyFee) + '</td><td class="py-2.5 px-4 text-right font-mono tabular">' + money(s.PreviousDues) + '</td></tr>';
        }).join('');
        box.innerHTML = '<form onsubmit="runAct(event,\\'addStudent\\')" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3"><h3 class="font-display font-semibold">Add Student</h3><div class="grid sm:grid-cols-3 gap-3">' +
          '<input name="RollNo" required placeholder="Roll No" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="Name" required placeholder="Full Name" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="Class" required placeholder="Class" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="PIN" placeholder="4-digit PIN" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="BatchTiming" placeholder="Batch Timing" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="Contact" placeholder="Contact" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="MonthlyFee" type="number" required placeholder="Monthly Fee (PKR)" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="PreviousDues" type="number" value="0" placeholder="Opening Dues (PKR)" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>' +
          '<button type="submit" class="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Save Student</button></form>' +
          '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden"><table class="w-full text-sm"><thead class="bg-slate-50 text-left text-xs text-slate-500"><tr><th class="py-2 px-4">Roll</th><th class="py-2 px-4">Name</th><th class="py-2 px-4">Class</th><th class="py-2 px-4 text-right">Fee</th><th class="py-2 px-4 text-right">Arrears</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        return;
      }
      if (STATE.tab === 'attendance') {
        var classes = d.classes.length ? d.classes : ['Class 10'];
        if (!STATE.attClass) STATE.attClass = classes[0];
        var list = d.students.filter(function(s) { return s.Class === STATE.attClass; });
        var opts = classes.map(function(c) { return '<option value="' + esc(c) + '"' + (c === STATE.attClass ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
        var aRows = list.map(function(s) {
          var cur = (d.attendance.find(function(a) { return a.Date === STATE.attDate && String(a.RollNo) === String(s.RollNo); }) || {}).Status || 'Present';
          return '<tr class="border-t border-slate-100"><td class="py-2 px-4 font-mono text-xs">' + esc(s.RollNo) + '</td><td class="py-2 px-4">' + esc(s.Name) + '</td><td class="py-2 px-4"><select data-ar="' + esc(s.RollNo) + '" data-an="' + esc(s.Name) + '" class="px-2 py-1 border border-slate-300 rounded">' +
            '<option value="Present"' + (cur==='Present'?' selected':'') + '>Present</option><option value="Absent"' + (cur==='Absent'?' selected':'') + '>Absent</option><option value="Leave"' + (cur==='Leave'?' selected':'') + '>Leave</option></select></td></tr>';
        }).join('');
        box.innerHTML = '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4"><div class="flex flex-wrap gap-3 items-end"><select onchange="STATE.attClass=this.value;renderTab()" class="px-3 py-2 text-sm border border-slate-300 rounded-lg">' + opts + '</select>' +
          '<input type="date" value="' + esc(STATE.attDate) + '" onchange="STATE.attDate=this.value;renderTab()" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<button onclick="saveAtt()" class="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Save Attendance</button></div>' +
          '<table class="w-full text-sm border border-slate-200 rounded-lg">' + aRows + '</table></div>';
        return;
      }
      if (STATE.tab === 'homework') {
        var cOpts = '<option value="All">All Classes</option>' + d.classes.map(function(c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
        box.innerHTML = '<div class="grid md:grid-cols-2 gap-6">' +
          '<form onsubmit="runAct(event,\\'postHomeworkOrTask\\')" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3"><h3 class="font-display font-semibold">Post Homework / Task</h3><select name="Class" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">' + cOpts + '</select><input name="Subject" required placeholder="Subject" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="Title" required placeholder="Title" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /><textarea name="Description" rows="2" placeholder="Instructions" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"></textarea><input name="DueDate" type="date" value="' + d.today + '" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /><button type="submit" class="ml-2 px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Post</button></form>' +
          '<form onsubmit="runAct(event,\\'postTestSchedule\\')" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3"><h3 class="font-display font-semibold">Schedule Test</h3><select name="Class" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">' + cOpts + '</select><input name="TestName" required placeholder="Test Name" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="Subject" required placeholder="Subject" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="Syllabus" required placeholder="Syllabus" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="TestDate" type="date" value="' + d.today + '" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="MaxMarks" type="number" value="50" class="ml-2 w-24 px-3 py-2 text-sm border border-slate-300 rounded-lg" /><button type="submit" class="ml-2 px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Schedule</button></form></div>';
        return;
      }
      if (STATE.tab === 'marks') {
        var sOpts = d.students.map(function(s) { return '<option value="' + esc(s.RollNo) + '">' + esc(s.RollNo) + ' — ' + esc(s.Name) + '</option>'; }).join('');
        box.innerHTML = '<form onsubmit="runAct(event,\\'enterTestMarks\\')" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3 max-w-xl"><h3 class="font-display font-semibold">Enter Test Marks</h3>' +
          '<select name="RollNo" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">' + sOpts + '</select>' +
          '<input name="TestName" required placeholder="Test Name" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<input name="Subject" required placeholder="Subject" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />' +
          '<div class="grid grid-cols-2 gap-3"><input name="MarksObtained" type="number" required placeholder="Scored" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /><input name="MaxMarks" type="number" value="50" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>' +
          '<button type="submit" class="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Save Marks</button></form>';
        return;
      }
      if (STATE.tab === 'fees') {
        var fsOpts = d.students.map(function(s) { return '<option value="' + esc(s.RollNo) + '">' + esc(s.RollNo) + ' — ' + esc(s.Name) + ' (Fee ' + money(s.MonthlyFee) + ', Arrears ' + money(s.PreviousDues) + ')</option>'; }).join('');
        var mOpts = MONTHS.map(function(m) { return '<option value="' + m + '"' + (m===d.currentMonth?' selected':'') + '>' + m + '</option>'; }).join('');
        box.innerHTML = '<form onsubmit="runFee(event)" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3 max-w-xl"><h3 class="font-display font-semibold">Record PKR Fee Payment</h3>' +
          '<select name="RollNo" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">' + fsOpts + '</select>' +
          '<div class="grid grid-cols-2 gap-3"><select name="Month" class="px-3 py-2 text-sm border border-slate-300 rounded-lg">' + mOpts + '</select><input name="Year" type="number" value="' + d.currentYear + '" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>' +
          '<div class="grid grid-cols-2 gap-3"><input name="AmountPaid" type="number" required placeholder="Amount (PKR)" class="px-3 py-2 text-sm border border-slate-300 rounded-lg" /><select name="PaymentMode" class="px-3 py-2 text-sm border border-slate-300 rounded-lg"><option>EasyPaisa</option><option>JazzCash</option><option>Cash</option><option>Bank Transfer</option></select></div>' +
          '<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="clearAllArrears" /> Clear all Previous Dues to ' + money(0) + '</label>' +
          '<button type="submit" class="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] text-white rounded-lg">Update Fee</button></form>';
      }
    }
    function actReq(id, action) {
      gasCall('handleRequestAction', STATE.pw, id, action).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        STATE.data = res.data; renderAdmin(); toast(res.message);
      });
    }
    function runAct(e, fn) {
      e.preventDefault();
      var fd = new FormData(e.target), p = {}; fd.forEach(function(v, k) { p[k] = v; });
      gasCall(fn, STATE.pw, p).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        STATE.data = res.data; e.target.reset(); renderAdmin(); toast(res.message);
      });
    }
    function runFee(e) {
      e.preventDefault();
      var fd = new FormData(e.target), p = {}; fd.forEach(function(v, k) { p[k] = v; });
      p.clearAllArrears = Boolean(e.target.clearAllArrears.checked);
      gasCall('recordFeePayment', STATE.pw, p).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        STATE.data = res.data; e.target.reset(); renderAdmin(); toast(res.message);
      });
    }
    function saveAtt() {
      var entries = [];
      document.querySelectorAll('[data-ar]').forEach(function(el) {
        entries.push({ rollNo: el.getAttribute('data-ar'), studentName: el.getAttribute('data-an'), status: el.value, remarks: '' });
      });
      gasCall('markAttendance', STATE.pw, { date: STATE.attDate, className: STATE.attClass, entries: entries }).then(function(res) {
        if (!res || !res.ok) { toast((res && res.error) || 'Failed', 'error'); return; }
        STATE.data = res.data; renderAdmin(); toast(res.message);
      });
    }
  </script>
</body>
</html>`;
}
