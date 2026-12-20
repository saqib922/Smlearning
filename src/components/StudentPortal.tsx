import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  LogOut,
  Phone,
  ReceiptText,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  MONTH_NAMES,
  type BundleConfig,
  type InstituteData,
  type RequestType,
} from '../types';
import { formatMoney } from '../utils/download';

interface StudentPortalProps {
  data: InstituteData;
  config: BundleConfig;
  activeRollNo: string | null;
  onLogin: (rollNo: string) => void;
  onLogout: () => void;
  onSubmitRegistration: (payload: {
    StudentName: string;
    Class: string;
    Contact: string;
    Message: string;
  }) => void;
  onSubmitRequest: (payload: {
    RequestType: RequestType;
    RollNo: string;
    StudentName: string;
    Class: string;
    Contact: string;
    DateOrMonth: string;
    AmountOrRef: string;
    Message: string;
  }) => void;
}

type StudentTab = 'overview' | 'homework' | 'tests' | 'attendance' | 'fees' | 'request';

export function StudentPortal({
  data,
  config,
  activeRollNo,
  onLogin,
  onLogout,
  onSubmitRegistration,
  onSubmitRequest,
}: StudentPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [rollInput, setRollInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<StudentTab>('overview');

  const student = useMemo(
    () =>
      activeRollNo
        ? data.Students.find(
            (s) => s.RollNo.trim().toUpperCase() === activeRollNo.trim().toUpperCase()
          ) ?? null
        : null,
    [data.Students, activeRollNo]
  );

  const dashboard = useMemo(() => {
    if (!student) return null;
    const studentClass = student.Class.trim().toLowerCase();
    const studentRoll = student.RollNo.trim().toUpperCase();

    const homework = data.Homework_Tasks.filter((h) => {
      const c = h.Class.trim().toLowerCase();
      return c === 'all' || c === studentClass;
    }).sort((a, b) => b.DueDate.localeCompare(a.DueDate));

    const upcomingTests = data.Tests_Marks.filter((t) => {
      const c = t.Class.trim().toLowerCase();
      return t.EntryType === 'SCHEDULE' && (c === 'all' || c === studentClass);
    }).sort((a, b) => a.TestDate.localeCompare(b.TestDate));

    const marks = data.Tests_Marks.filter(
      (t) => t.EntryType === 'MARK' && t.RollNo.trim().toUpperCase() === studentRoll
    ).sort((a, b) => b.TestDate.localeCompare(a.TestDate));

    const subjectMap = new Map<string, { subject: string; obtained: number; maxMarks: number; tests: number }>();
    let totalScored = 0;
    let totalPossible = 0;
    for (const m of marks) {
      const obtained = Number(m.MarksObtained) || 0;
      const maxM = Math.max(1, Number(m.MaxMarks) || 1);
      totalScored += obtained;
      totalPossible += maxM;
      const prev = subjectMap.get(m.Subject) ?? { subject: m.Subject, obtained: 0, maxMarks: 0, tests: 0 };
      prev.obtained += obtained;
      prev.maxMarks += maxM;
      prev.tests += 1;
      subjectMap.set(m.Subject, prev);
    }

    const subjects = Array.from(subjectMap.values()).map((item) => ({
      ...item,
      percentage: Math.round((item.obtained / item.maxMarks) * 100),
    }));
    const overallPercent = totalPossible > 0 ? Math.round((totalScored / totalPossible) * 100) : 0;

    const attendanceLogs = data.Attendance.filter(
      (a) => a.RollNo.trim().toUpperCase() === studentRoll
    ).sort((a, b) => b.Date.localeCompare(a.Date));

    const present = attendanceLogs.filter((a) => a.Status === 'Present').length;
    const absent = attendanceLogs.filter((a) => a.Status === 'Absent').length;
    const leave = attendanceLogs.filter((a) => a.Status === 'Leave').length;
    const totalAtt = present + absent + leave;
    const attendancePercent = totalAtt > 0 ? Math.round((present / totalAtt) * 100) : 0;

    const now = new Date();
    const curMonth = MONTH_NAMES[now.getMonth()];
    const curYear = now.getFullYear();
    const feeHistory = data.Fees.filter(
      (f) => f.RollNo.trim().toUpperCase() === studentRoll
    ).sort(
      (a, b) =>
        b.Year * 12 +
        MONTH_NAMES.indexOf(b.Month as (typeof MONTH_NAMES)[number]) -
        (a.Year * 12 + MONTH_NAMES.indexOf(a.Month as (typeof MONTH_NAMES)[number]))
    );

    const currentFeeRow = feeHistory.find((f) => f.Month === curMonth && f.Year === curYear);
    const currentMonthStatus = currentFeeRow?.PaymentStatus === 'PAID' ? 'PAID' : 'UNPAID';

    const nextIdx = (now.getMonth() + 1) % 12;
    const nextYear = now.getMonth() === 11 ? curYear + 1 : curYear;
    const upcomingMonthLabel = `${MONTH_NAMES[nextIdx]} ${nextYear}`;
    const dueDayStr = String(config.feeDueDay).padStart(2, '0');

    const myRequests = (data.Student_Requests || [])
      .filter((r) => r.RollNo.trim().toUpperCase() === studentRoll)
      .sort((a, b) => b.SubmittedAt.localeCompare(a.SubmittedAt));

    return {
      homework,
      upcomingTests,
      marks,
      progress: { overallPercent, totalScored, totalPossible, subjects },
      attendance: { present, absent, leave, total: totalAtt, percentage: attendancePercent, logs: attendanceLogs },
      fees: {
        currentMonth: curMonth,
        currentYear: curYear,
        currentMonthStatus,
        monthlyFee: Number(student.MonthlyFee) || 0,
        previousDues: Number(student.PreviousDues) || 0,
        upcomingDueDate: `${dueDayStr} ${upcomingMonthLabel}`,
        upcomingMonthLabel,
        upcomingTotal: (Number(student.MonthlyFee) || 0) + (Number(student.PreviousDues) || 0),
        history: feeHistory,
      },
      myRequests,
    };
  }, [student, data, config.feeDueDay]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanRoll = rollInput.trim().toUpperCase();
    const cleanPin = pinInput.trim();
    if (!cleanRoll) {
      setError('Please enter your Roll Number.');
      return;
    }
    const found = data.Students.find((s) => s.RollNo.trim().toUpperCase() === cleanRoll);
    if (!found) {
      setError('Roll Number not found. Try a demo roll number below (101, 102, 201).');
      return;
    }
    if (config.requirePin || (found.PIN && cleanPin !== '')) {
      if (found.PIN !== cleanPin) {
        setError(`Incorrect 4-digit PIN for Roll No ${found.RollNo}.`);
        return;
      }
    }
    setTab('overview');
    onLogin(found.RollNo);
  };

  if (!student || !dashboard) {
    return (
      <div className="max-w-4xl mx-auto py-6 sm:py-10">
        <div className="grid md:grid-cols-12 gap-8 items-stretch">
          {/* Left: Login & New Registration Form */}
          <div className="md:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="grid grid-cols-2 border-b border-slate-200 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-3 border-b-2 transition-colors ${
                    authMode === 'login'
                      ? 'bg-white text-[#1E3A5F] border-[#1E3A5F]'
                      : 'bg-slate-50 text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  Student Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError('');
                  }}
                  className={`py-3 border-b-2 transition-colors ${
                    authMode === 'register'
                      ? 'bg-white text-[#1E3A5F] border-[#1E3A5F]'
                      : 'bg-slate-50 text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  New Registration
                </button>
              </div>

              {authMode === 'login' ? (
                <div className="p-6 sm:p-8">
                  <p className="text-xs font-medium text-slate-500">
                    {config.instituteName} · Student App
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tracking-tight">
                    Student Portal
                  </h1>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Check daily homework, test schedules, marks, attendance percentage, and monthly PKR fee dues.
                  </p>

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="portal-roll" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Roll Number
                      </label>
                      <input
                        id="portal-roll"
                        type="text"
                        value={rollInput}
                        onChange={(e) => setRollInput(e.target.value)}
                        placeholder="e.g. 101"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                      />
                    </div>

                    <div>
                      <label htmlFor="portal-pin" className="block text-sm font-medium text-slate-700 mb-1.5">
                        4-Digit PIN{' '}
                        <span className="text-slate-400 font-normal">
                          ({config.requirePin ? 'Required' : 'Optional'})
                        </span>
                      </label>
                      <input
                        id="portal-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        placeholder="••••"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                      />
                    </div>

                    {error && (
                      <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      Open Student Dashboard
                    </button>
                  </form>
                </div>
              ) : (
                <div className="p-6 sm:p-8">
                  <p className="text-xs font-medium text-slate-500">
                    {config.instituteName} · New Admission
                  </p>
                  <h1 className="font-display text-2xl font-bold text-slate-900 mt-1.5">
                    Register as a Student
                  </h1>
                  <p className="mt-2 text-sm text-slate-600">
                    Your details are saved straight into the Admin Panel&apos;s database for approval and Roll Number assignment.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      onSubmitRegistration({
                        StudentName: String(fd.get('StudentName') || '').trim(),
                        Class: String(fd.get('Class') || '').trim(),
                        Contact: String(fd.get('Contact') || '').trim(),
                        Message: String(fd.get('Message') || '').trim(),
                      });
                      e.currentTarget.reset();
                      setAuthMode('login');
                    }}
                    className="mt-5 space-y-3"
                  >
                    <input name="StudentName" required placeholder="Full Name" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
                    <input name="Class" required placeholder="Class / Batch (e.g. Class 10)" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
                    <input name="Contact" required placeholder="Phone / WhatsApp Number" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
                    <textarea name="Message" rows={2} placeholder="Preferred timing or note (optional)" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-semibold rounded-lg transition-colors"
                    >
                      Send Admission Request
                    </button>
                  </form>
                </div>
              )}
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-slate-100 text-xs text-slate-500">
              Dedicated student-only portal · Support: {config.supportContact}
            </div>
          </div>

          {/* Right: Quick Sample Accounts */}
          <div className="md:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Try live sample student records
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Select any student below to preview the exact read-only dashboard students see after you deploy to Google Apps Script.
              </p>

              <div className="mt-5 divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {data.Students.slice(0, 4).map((s) => (
                  <button
                    key={s.RollNo}
                    type="button"
                    onClick={() => {
                      setRollInput(s.RollNo);
                      setPinInput(s.PIN);
                      setError('');
                      setTab('overview');
                      onLogin(s.RollNo);
                    }}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{s.Name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        Roll {s.RollNo} · PIN {s.PIN} · {s.Class}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono tabular-nums text-slate-700">
                        {formatMoney(s.MonthlyFee, config.currencySymbol)}/mo
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          s.PreviousDues > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {s.PreviousDues > 0
                          ? `Arrears ${formatMoney(s.PreviousDues, config.currencySymbol)}`
                          : 'No arrears'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              Every student account above mirrors Row 2+ of your <span className="font-mono text-slate-700">Students</span> Google Sheet tab. Switch to <span className="font-medium text-slate-700">Admin Panel</span> to add records, or <span className="font-medium text-slate-700">Export Code</span> to copy <span className="font-mono text-slate-700">Code.gs</span> and <span className="font-mono text-slate-700">Index.html</span>.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: StudentTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'homework', label: 'Homework & Tasks' },
    { id: 'tests', label: 'Tests & Marks' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'fees', label: 'Fees & Dues' },
    { id: 'request', label: 'Send Request' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Row (Zero Admin Links) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Switch Student
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Upcoming Fee Notification Banner (Highlighted Yellow/Amber Alert) */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#92400E]">
          <Bell className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-amber-600" />
          <span>
            <strong className="font-semibold">Upcoming Fee Reminder:</strong>{' '}
            {dashboard.fees.upcomingMonthLabel} tuition fee is due on{' '}
            <strong className="font-semibold">{dashboard.fees.upcomingDueDate}</strong>.
          </span>
        </div>
        <span className="font-mono font-semibold text-sm text-[#92400E] tabular-nums whitespace-nowrap">
          {formatMoney(dashboard.fees.upcomingTotal, config.currencySymbol)}
        </span>
      </div>

      {/* Student Profile Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Roll No {student.RollNo} · {student.Class} · {student.Status}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1 truncate">
            {student.Name}
          </h1>
          <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {student.BatchTiming || 'Timing not set'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {student.Contact || 'No contact'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Admission Date: <span className="font-mono tabular-nums">{student.AdmissionDate}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6 shrink-0">
          <div>
            <div className="text-xs text-slate-500">{dashboard.fees.currentMonth} Fee</div>
            <div
              className={`mt-1 inline-block px-2.5 py-0.5 rounded text-xs font-semibold border ${
                dashboard.fees.currentMonthStatus === 'PAID'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {dashboard.fees.currentMonthStatus}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Previous Dues</div>
            <div
              className={`mt-0.5 font-mono font-semibold text-lg tabular-nums ${
                dashboard.fees.previousDues > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {formatMoney(dashboard.fees.previousDues, config.currencySymbol)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Attendance</div>
            <div className="mt-0.5 font-mono font-semibold text-lg text-slate-900 tabular-nums">
              {dashboard.attendance.percentage}%
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              tab === item.id
                ? 'border-[#1E3A5F] text-[#1E3A5F]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Progress Overview */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Academic Progress Overview
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aggregate performance across {dashboard.marks.length} graded test(s)
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-2xl text-[#1E3A5F] tabular-nums">
                  {dashboard.progress.overallPercent}%
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {dashboard.progress.totalScored}/{dashboard.progress.totalPossible}
                </div>
              </div>
            </div>

            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E3A5F] rounded-full transition-all"
                style={{ width: `${dashboard.progress.overallPercent}%` }}
              />
            </div>

            <div className="pt-2 space-y-3.5">
              {dashboard.progress.subjects.length === 0 ? (
                <p className="text-sm text-slate-500">No graded tests recorded yet.</p>
              ) : (
                dashboard.progress.subjects.map((sub) => (
                  <div key={sub.subject}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-800">{sub.subject}</span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {sub.obtained}/{sub.maxMarks} · {sub.percentage}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sub.percentage >= 75
                            ? 'bg-emerald-600'
                            : sub.percentage >= 50
                            ? 'bg-amber-500'
                            : 'bg-red-600'
                        }`}
                        style={{ width: `${sub.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Attendance & Fees Summary */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Attendance Summary
              </h2>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span className="tabular-nums">
                  Present: <strong className="text-emerald-700">{dashboard.attendance.present}</strong> · Absent:{' '}
                  <strong className="text-red-700">{dashboard.attendance.absent}</strong> · Leave:{' '}
                  <strong className="text-amber-700">{dashboard.attendance.leave}</strong>
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {dashboard.attendance.percentage}%
                </span>
              </div>
              <div className="mt-2 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${dashboard.attendance.percentage}%` }}
                />
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Monthly Fee &amp; Dues
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold border ${
                    dashboard.fees.currentMonthStatus === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {dashboard.fees.currentMonthStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <div className="text-xs text-slate-500">Monthly Fee</div>
                  <div className="mt-0.5 font-mono font-semibold text-base text-slate-900 tabular-nums">
                    {formatMoney(dashboard.fees.monthlyFee, config.currencySymbol)}
                  </div>
                </div>
                <div
                  className={`p-3 rounded-lg border ${
                    dashboard.fees.previousDues > 0
                      ? 'bg-red-50 border-red-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <div
                    className={`text-xs ${
                      dashboard.fees.previousDues > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    Previous Dues
                  </div>
                  <div
                    className={`mt-0.5 font-mono font-semibold text-base tabular-nums ${
                      dashboard.fees.previousDues > 0 ? 'text-red-800' : 'text-emerald-800'
                    }`}
                  >
                    {formatMoney(dashboard.fees.previousDues, config.currencySymbol)}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Active Homework &amp; Tasks</span>
                <button
                  type="button"
                  onClick={() => setTab('homework')}
                  className="font-medium text-[#1E3A5F] hover:underline"
                >
                  {dashboard.homework.length} items
                </button>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-slate-600">Upcoming Tests</span>
                <button
                  type="button"
                  onClick={() => setTab('tests')}
                  className="font-medium text-[#1E3A5F] hover:underline"
                >
                  {dashboard.upcomingTests.length} scheduled
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'homework' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-500" />
            <h2 className="font-display font-semibold text-slate-900">Daily Homework &amp; Tasks</h2>
          </div>
          {dashboard.homework.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No homework or tasks assigned for your class yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboard.homework.map((hw) => (
                <div key={hw.TaskID} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">
                      {hw.Subject} · {hw.Type} · {hw.Class}
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-0.5">{hw.Title}</h3>
                    <p className="text-sm text-slate-600 mt-1 max-w-2xl">{hw.Description}</p>
                  </div>
                  <div className="text-xs font-mono text-slate-600 whitespace-nowrap shrink-0 tabular-nums">
                    Due {hw.DueDate}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'tests' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-slate-500" />
              <h2 className="font-display font-semibold text-slate-900">Upcoming Test Schedule &amp; Syllabus</h2>
            </div>
            {dashboard.upcomingTests.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No upcoming tests scheduled.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {dashboard.upcomingTests.map((t) => (
                  <div key={t.RecordID} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {t.Subject} · {t.Class} · Max {t.MaxMarks} marks
                      </div>
                      <h3 className="font-semibold text-slate-900 mt-0.5">{t.TestName}</h3>
                      <p className="text-sm text-slate-600 mt-1">Syllabus: {t.Syllabus}</p>
                      {t.Remarks && <p className="text-xs text-slate-500 mt-1">{t.Remarks}</p>}
                    </div>
                    <div className="text-xs font-mono font-semibold text-[#1E3A5F] whitespace-nowrap shrink-0 tabular-nums">
                      {t.TestDate}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display font-semibold text-slate-900">Past Test Results</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-5">Test</th>
                    <th className="py-2.5 px-4">Subject</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4 text-right">Score</th>
                    <th className="py-2.5 px-4 text-right">%</th>
                    <th className="py-2.5 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboard.marks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No past test marks recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dashboard.marks.map((m) => {
                      const pct = Math.round(
                        ((Number(m.MarksObtained) || 0) / Math.max(1, Number(m.MaxMarks) || 1)) * 100
                      );
                      return (
                        <tr key={m.RecordID} className="hover:bg-slate-50/60">
                          <td className="py-3 px-5 font-medium text-slate-900">{m.TestName}</td>
                          <td className="py-3 px-4 text-slate-600">{m.Subject}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">{m.TestDate}</td>
                          <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                            {m.MarksObtained}/{m.MaxMarks}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{pct}%</td>
                          <td className="py-3 px-5 text-xs text-slate-500">{m.Remarks || '—'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-slate-500" />
              <h2 className="font-display font-semibold text-slate-900">Attendance Summary</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div className="text-xs text-emerald-700">Present</div>
                <div className="font-mono font-bold text-2xl text-emerald-800 tabular-nums mt-0.5">
                  {dashboard.attendance.present}
                </div>
              </div>
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg">
                <div className="text-xs text-red-700">Absent</div>
                <div className="font-mono font-bold text-2xl text-red-800 tabular-nums mt-0.5">
                  {dashboard.attendance.absent}
                </div>
              </div>
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="text-xs text-amber-700">Leave</div>
                <div className="font-mono font-bold text-2xl text-amber-800 tabular-nums mt-0.5">
                  {dashboard.attendance.leave}
                </div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-600">Attendance Rate</div>
                <div className="font-mono font-bold text-2xl text-slate-900 tabular-nums mt-0.5">
                  {dashboard.attendance.percentage}%
                </div>
              </div>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full"
                style={{ width: `${dashboard.attendance.percentage}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-semibold text-slate-900">Attendance Register Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-5">Date</th>
                    <th className="py-2.5 px-4">Class</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboard.attendance.logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No attendance entries yet.
                      </td>
                    </tr>
                  ) : (
                    dashboard.attendance.logs.map((a) => (
                      <tr key={a.AttendanceID}>
                        <td className="py-2.5 px-5 font-mono text-xs tabular-nums">{a.Date}</td>
                        <td className="py-2.5 px-4 text-slate-600">{a.Class}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium border ${
                              a.Status === 'Present'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : a.Status === 'Leave'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {a.Status}
                          </span>
                        </td>
                        <td className="py-2.5 px-5 text-xs text-slate-500">{a.Remarks || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Monthly Fee Structure</div>
              <div className="mt-1 font-mono font-bold text-2xl text-slate-900 tabular-nums">
                {formatMoney(dashboard.fees.monthlyFee, config.currencySymbol)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Due on day {config.feeDueDay} of every month
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">
                {dashboard.fees.currentMonth} {dashboard.fees.currentYear} Status
              </div>
              <div className="mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-bold border ${
                    dashboard.fees.currentMonthStatus === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {dashboard.fees.currentMonthStatus === 'PAID' && <CheckCircle2 className="w-4 h-4" />}
                  {dashboard.fees.currentMonthStatus}
                </span>
              </div>
            </div>

            <div
              className={`rounded-xl p-5 border ${
                dashboard.fees.previousDues > 0
                  ? 'bg-red-50 border-red-200'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div
                className={`text-xs font-medium ${
                  dashboard.fees.previousDues > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                Previous Dues (Arrears)
              </div>
              <div
                className={`mt-1 font-mono font-bold text-2xl tabular-nums ${
                  dashboard.fees.previousDues > 0 ? 'text-red-800' : 'text-emerald-800'
                }`}
              >
                {formatMoney(dashboard.fees.previousDues, config.currencySymbol)}
              </div>
              <div
                className={`mt-1 text-xs ${
                  dashboard.fees.previousDues > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {dashboard.fees.previousDues > 0
                  ? 'Pending balance carried from past months'
                  : 'All prior months are completely cleared'}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-slate-500" />
              <h3 className="font-display font-semibold text-slate-900">Fee Payment History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-5">Billing Month</th>
                    <th className="py-2.5 px-4 text-right">Monthly Fee</th>
                    <th className="py-2.5 px-4 text-right">Amount Paid</th>
                    <th className="py-2.5 px-4 text-right">Balance</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-5">Date &amp; Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboard.fees.history.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No fee receipts recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dashboard.fees.history.map((f) => (
                      <tr key={f.FeeID}>
                        <td className="py-3 px-5 font-medium text-slate-900">
                          {f.Month} {f.Year}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatMoney(f.MonthlyFeeAmount, config.currencySymbol)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatMoney(f.AmountPaid, config.currencySymbol)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatMoney(f.BalanceRemaining, config.currencySymbol)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold border ${
                              f.PaymentStatus === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {f.PaymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-xs text-slate-500">
                          {f.PaymentDate || '—'} · {f.PaymentMode}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'request' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              onSubmitRequest({
                RequestType: String(fd.get('RequestType') || 'Query') as RequestType,
                RollNo: student.RollNo,
                StudentName: student.Name,
                Class: student.Class,
                Contact: student.Contact,
                DateOrMonth: String(fd.get('DateOrMonth') || '').trim(),
                AmountOrRef: String(fd.get('AmountOrRef') || '').trim(),
                Message: String(fd.get('Message') || '').trim(),
              });
              e.currentTarget.reset();
            }}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-[#1E3A5F]" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Send Request to Admin Panel
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Every leave application, EasyPaisa/JazzCash/bank fee proof, or question goes straight into the Admin Panel&apos;s <span className="font-mono">Student_Requests</span> database tab.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Request Type</label>
              <select name="RequestType" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="Leave">Leave Application</option>
                <option value="FeeProof">Fee Payment Proof (EasyPaisa / JazzCash / Bank)</option>
                <option value="Query">Question / Profile Correction</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date or Billing Month</label>
              <input
                name="DateOrMonth"
                placeholder={`e.g. ${dashboard.fees.currentMonth} ${dashboard.fees.currentYear} or 2026-12-22`}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                PKR Amount / Transaction Ref (for Fee Proof)
              </label>
              <input
                name="AmountOrRef"
                placeholder="e.g. PKR 2,500 · EasyPaisa #992841"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Message / Details</label>
              <textarea
                name="Message"
                rows={3}
                required
                placeholder="Write details for the institute admin..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-semibold rounded-lg"
            >
              Submit to Admin Database
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden h-fit">
            <div className="px-5 py-4 border-b border-slate-200 font-display font-semibold text-slate-900">
              My Submitted Requests ({dashboard.myRequests.length})
            </div>
            {dashboard.myRequests.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No requests submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {dashboard.myRequests.map((r) => (
                  <div key={r.RequestID} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        {r.RequestType} · {r.SubmittedAt}
                        {r.DateOrMonth ? ` · ${r.DateOrMonth}` : ''}
                      </div>
                      {r.AmountOrRef && (
                        <div className="text-xs font-mono font-semibold text-slate-800 mt-0.5">
                          {r.AmountOrRef}
                        </div>
                      )}
                      <p className="text-sm text-slate-700 mt-1">{r.Message}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-xs font-semibold border ${
                        r.Status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : r.Status === 'Rejected'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {r.Status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
