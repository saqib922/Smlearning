import { useMemo, useState, type FormEvent } from 'react';
import { Lock, LogOut, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  MONTH_NAMES,
  type AttendanceStatus,
  type BundleConfig,
  type HomeworkType,
  type InstituteData,
  type PaymentStatus,
} from '../types';
import { formatMoney } from '../utils/download';

interface AdminPanelProps {
  data: InstituteData;
  config: BundleConfig;
  isUnlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onUpdateData: (updater: (prev: InstituteData) => InstituteData) => void;
  onResetSampleData: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'inbox' | 'students' | 'attendance' | 'homework' | 'marks' | 'fees';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AdminPanel({
  data,
  config,
  isUnlocked,
  onUnlock,
  onLock,
  onUpdateData,
  onResetSampleData,
  onNotify,
}: AdminPanelProps) {
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState('');
  const [tab, setTab] = useState<AdminTab>('inbox');

  // Attendance state
  const today = todayIso();
  const classes = useMemo(() => {
    const set = new Set<string>();
    data.Students.forEach((s) => s.Class && set.add(s.Class));
    return Array.from(set).sort();
  }, [data.Students]);

  const [attClass, setAttClass] = useState<string>('');
  const [attDate, setAttDate] = useState<string>(today);
  const [attDraft, setAttDraft] = useState<Record<string, AttendanceStatus>>({});

  // Fee selection state
  const now = new Date();
  const curMonth = MONTH_NAMES[now.getMonth()];
  const curYear = now.getFullYear();
  const [feeRollNo, setFeeRollNo] = useState<string>('');
  const [feeMonth, setFeeMonth] = useState<string>(curMonth);
  const [feeYear, setFeeYear] = useState<number>(curYear);
  const [feeAmountPaid, setFeeAmountPaid] = useState<string>('');
  const [feeMode, setFeeMode] = useState<string>('EasyPaisa');
  const [feeNotes, setFeeNotes] = useState<string>('');
  const [feeClearAll, setFeeClearAll] = useState<boolean>(false);

  // Student search filter
  const [studentSearch, setStudentSearch] = useState('');

  // Dashboard Stats
  const stats = useMemo(() => {
    const todayAtt = data.Attendance.filter((a) => a.Date === today);
    const todayPresent = todayAtt.filter((a) => a.Status === 'Present').length;
    const todayAbsent = todayAtt.filter((a) => a.Status === 'Absent').length;
    const todayLeave = todayAtt.filter((a) => a.Status === 'Leave').length;

    let totalArrears = 0;
    let totalPendingDues = 0;
    let paidCurrentCount = 0;

    for (const s of data.Students) {
      const arrears = Number(s.PreviousDues) || 0;
      const mFee = Number(s.MonthlyFee) || 0;
      totalArrears += arrears;
      const isPaid = data.Fees.some(
        (f) =>
          f.RollNo === s.RollNo &&
          f.Month === curMonth &&
          f.Year === curYear &&
          f.PaymentStatus === 'PAID'
      );
      if (isPaid) {
        paidCurrentCount++;
        totalPendingDues += arrears;
      } else {
        totalPendingDues += arrears + mFee;
      }
    }

    const pendingRequests = (data.Student_Requests || []).filter(
      (r) => r.Status === 'Pending'
    ).length;

    return {
      totalStudents: data.Students.length,
      totalPendingDues,
      totalArrears,
      paidCurrentCount,
      todayPresent,
      todayAbsent,
      todayLeave,
      todayMarked: todayAtt.length,
      pendingRequests,
    };
  }, [data, today, curMonth, curYear]);

  const activeAttClass = attClass && classes.includes(attClass) ? attClass : classes[0] || '';
  const classStudents = useMemo(
    () => data.Students.filter((s) => s.Class === activeAttClass),
    [data.Students, activeAttClass]
  );

  const selectedFeeStudent = useMemo(
    () => data.Students.find((s) => s.RollNo === (feeRollNo || data.Students[0]?.RollNo)) ?? null,
    [data.Students, feeRollNo]
  );

  const feePreview = useMemo(() => {
    if (!selectedFeeStudent) return null;
    const monthlyFee = Number(selectedFeeStudent.MonthlyFee) || 0;
    const prevDues = Number(selectedFeeStudent.PreviousDues) || 0;
    const totalDue = monthlyFee + prevDues;
    const paid = feeAmountPaid === '' ? 0 : Math.max(0, Number(feeAmountPaid) || 0);
    const status: PaymentStatus = paid >= monthlyFee ? 'PAID' : 'UNPAID';
    const nextArrears = feeClearAll
      ? 0
      : paid > monthlyFee
      ? Math.max(0, prevDues - (paid - monthlyFee))
      : prevDues;
    const remaining = feeClearAll && status === 'PAID' ? 0 : Math.max(0, totalDue - paid);
    return { monthlyFee, prevDues, totalDue, paid, status, nextArrears, remaining };
  }, [selectedFeeStudent, feeAmountPaid, feeClearAll]);

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (pwInput === config.adminPassword) {
      setPwError('');
      setPwInput('');
      onUnlock();
    } else {
      setPwError(`Incorrect password. Current configured password is "${config.adminPassword}".`);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            Private owner access
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1.5">
            Admin Login
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Protected by the server-side password defined inside <span className="font-mono text-xs text-slate-800">Code.gs</span>. Default is <span className="font-mono text-xs font-semibold text-slate-800">{config.adminPassword}</span>.
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pw" className="block text-sm font-medium text-slate-700 mb-1.5">
                Admin Password
              </label>
              <input
                id="admin-pw"
                type="password"
                required
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
            {pwError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
                {pwError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Unlock Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Form submit handlers
  const handleAddStudent = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const roll = String(fd.get('RollNo') || '').trim();
    const name = String(fd.get('Name') || '').trim();
    const cls = String(fd.get('Class') || '').trim();
    if (!roll || !name || !cls) return;

    if (data.Students.some((s) => s.RollNo.toUpperCase() === roll.toUpperCase())) {
      onNotify(`Roll Number ${roll} already exists.`, 'error');
      return;
    }

    onUpdateData((prev) => ({
      ...prev,
      Students: [
        ...prev.Students,
        {
          RollNo: roll,
          PIN: String(fd.get('PIN') || '').trim(),
          Name: name,
          Class: cls,
          BatchTiming: String(fd.get('BatchTiming') || '').trim(),
          Contact: String(fd.get('Contact') || '').trim(),
          ParentContact: String(fd.get('ParentContact') || '').trim(),
          AdmissionDate: String(fd.get('AdmissionDate') || today).trim(),
          MonthlyFee: Number(fd.get('MonthlyFee')) || 0,
          PreviousDues: Number(fd.get('PreviousDues')) || 0,
          Status: 'Active',
        },
      ],
    }));
    e.currentTarget.reset();
    onNotify(`Added ${name} (Roll ${roll}) to Students sheet.`);
  };

  const getDraftStatus = (rollNo: string): AttendanceStatus => {
    if (attDraft[rollNo]) return attDraft[rollNo];
    const existing = data.Attendance.find((a) => a.Date === attDate && a.RollNo === rollNo);
    return existing ? existing.Status : 'Present';
  };

  const handleSaveAttendance = () => {
    if (!classStudents.length) return;
    onUpdateData((prev) => {
      const remaining = prev.Attendance.filter(
        (a) => !(a.Date === attDate && classStudents.some((s) => s.RollNo === a.RollNo))
      );
      const updated = classStudents.map((s) => ({
        AttendanceID: `ATT-${attDate.replace(/-/g, '')}-${s.RollNo}`,
        Date: attDate,
        Class: activeAttClass,
        RollNo: s.RollNo,
        StudentName: s.Name,
        Status: getDraftStatus(s.RollNo),
        Remarks: '',
      }));
      return { ...prev, Attendance: [...remaining, ...updated] };
    });
    setAttDraft({});
    onNotify(`Attendance saved for ${classStudents.length} student(s) on ${attDate}.`);
  };

  const handlePostHomework = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get('Title') || '').trim();
    if (!title) return;
    onUpdateData((prev) => ({
      ...prev,
      Homework_Tasks: [
        {
          TaskID: `HW-${Math.floor(Date.now() / 1000)}`,
          DatePosted: today,
          Class: String(fd.get('Class') || 'All'),
          Subject: String(fd.get('Subject') || 'General'),
          Title: title,
          Description: String(fd.get('Description') || ''),
          DueDate: String(fd.get('DueDate') || today),
          Type: String(fd.get('Type') || 'Homework') as HomeworkType,
        },
        ...prev.Homework_Tasks,
      ],
    }));
    e.currentTarget.reset();
    onNotify('Homework/Task posted to Homework_Tasks sheet.');
  };

  const handlePostTestSchedule = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const testName = String(fd.get('TestName') || '').trim();
    if (!testName) return;
    onUpdateData((prev) => ({
      ...prev,
      Tests_Marks: [
        {
          RecordID: `TS-${Math.floor(Date.now() / 1000)}`,
          EntryType: 'SCHEDULE',
          TestName: testName,
          Class: String(fd.get('Class') || 'All'),
          Subject: String(fd.get('Subject') || 'General'),
          TestDate: String(fd.get('TestDate') || today),
          Syllabus: String(fd.get('Syllabus') || ''),
          RollNo: '',
          StudentName: '',
          MarksObtained: '',
          MaxMarks: Number(fd.get('MaxMarks')) || 50,
          Remarks: String(fd.get('Remarks') || ''),
        },
        ...prev.Tests_Marks,
      ],
    }));
    e.currentTarget.reset();
    onNotify('Upcoming test schedule published to Tests_Marks sheet.');
  };

  const handleEnterMarks = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const roll = String(fd.get('RollNo') || '').trim();
    const student = data.Students.find((s) => s.RollNo === roll);
    if (!student) return;
    onUpdateData((prev) => ({
      ...prev,
      Tests_Marks: [
        {
          RecordID: `TM-${Math.floor(Date.now() / 1000)}-${roll}`,
          EntryType: 'MARK',
          TestName: String(fd.get('TestName') || '').trim(),
          Class: student.Class,
          Subject: String(fd.get('Subject') || '').trim(),
          TestDate: String(fd.get('TestDate') || today),
          Syllabus: String(fd.get('Syllabus') || ''),
          RollNo: student.RollNo,
          StudentName: student.Name,
          MarksObtained: Number(fd.get('MarksObtained')) || 0,
          MaxMarks: Math.max(1, Number(fd.get('MaxMarks')) || 50),
          Remarks: String(fd.get('Remarks') || ''),
        },
        ...prev.Tests_Marks,
      ],
    }));
    e.currentTarget.reset();
    onNotify(`Saved test marks for ${student.Name}.`);
  };

  const handleRecordFee = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFeeStudent || !feePreview) return;
    const mIdx = String(MONTH_NAMES.indexOf(feeMonth as (typeof MONTH_NAMES)[number]) + 1).padStart(2, '0');
    const feeId = `FEE-${feeYear}-${mIdx}-${selectedFeeStudent.RollNo}`;

    onUpdateData((prev) => {
      const nextStudents = prev.Students.map((s) =>
        s.RollNo === selectedFeeStudent.RollNo
          ? { ...s, PreviousDues: feePreview.nextArrears }
          : s
      );
      const otherFees = prev.Fees.filter(
        (f) => !(f.RollNo === selectedFeeStudent.RollNo && f.Month === feeMonth && f.Year === feeYear)
      );
      return {
        ...prev,
        Students: nextStudents,
        Fees: [
          {
            FeeID: feeId,
            RollNo: selectedFeeStudent.RollNo,
            StudentName: selectedFeeStudent.Name,
            Class: selectedFeeStudent.Class,
            Month: feeMonth,
            Year: feeYear,
            MonthlyFeeAmount: feePreview.monthlyFee,
            PreviousDuesAtBilling: feePreview.prevDues,
            AmountPaid: feePreview.paid,
            BalanceRemaining: feePreview.remaining,
            PaymentStatus: feePreview.status,
            PaymentDate: feePreview.paid > 0 ? today : '',
            PaymentMode: feePreview.paid > 0 ? feeMode : 'Pending',
            Notes: feeNotes.trim() || `${feePreview.status} via Admin Panel`,
          },
          ...otherFees,
        ],
      };
    });
    setFeeAmountPaid('');
    setFeeNotes('');
    setFeeClearAll(false);
    onNotify(
      `Updated ${selectedFeeStudent.Name} (${feePreview.status} · New arrears: ${formatMoney(
        feePreview.nextArrears,
        config.currencySymbol
      )}).`
    );
  };

  const filteredStudents = data.Students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.Name.toLowerCase().includes(q) ||
      s.RollNo.toLowerCase().includes(q) ||
      s.Class.toLowerCase().includes(q)
    );
  });

  const handleRequestAction = (requestId: string, action: 'approve' | 'reject') => {
    const req = (data.Student_Requests || []).find((r) => r.RequestID === requestId);
    if (!req) return;
    const newStatus = action === 'approve' ? 'Approved' : 'Rejected';
    let message = `Request ${newStatus}.`;

    onUpdateData((prev) => {
      let nextStudents = prev.Students;
      let nextAttendance = prev.Attendance;
      let assignedRoll = req.RollNo;

      if (newStatus === 'Approved' && req.RequestType === 'Registration') {
        const nextNum = 101 + prev.Students.length;
        assignedRoll = String(nextNum);
        nextStudents = [
          ...prev.Students,
          {
            RollNo: assignedRoll,
            PIN: String(Math.floor(1000 + Math.random() * 9000)),
            Name: req.StudentName,
            Class: req.Class,
            BatchTiming: 'TBA',
            Contact: req.Contact,
            ParentContact: '',
            AdmissionDate: today,
            MonthlyFee: 2500,
            PreviousDues: 0,
            Status: 'Active',
          },
        ];
        message = `Approved! ${req.StudentName} added as Roll No ${assignedRoll}.`;
      } else if (newStatus === 'Approved' && req.RequestType === 'Leave' && req.RollNo) {
        const leaveDate = /^\d{4}-\d{2}-\d{2}$/.test(req.DateOrMonth) ? req.DateOrMonth : today;
        const attId = `ATT-${leaveDate.replace(/-/g, '')}-${req.RollNo}`;
        nextAttendance = [
          ...prev.Attendance.filter((a) => a.AttendanceID !== attId),
          {
            AttendanceID: attId,
            Date: leaveDate,
            Class: req.Class,
            RollNo: req.RollNo,
            StudentName: req.StudentName,
            Status: 'Leave',
            Remarks: req.Message || 'Approved leave',
          },
        ];
        message = `Leave approved and logged in Attendance for ${leaveDate}.`;
      }

      return {
        ...prev,
        Students: nextStudents,
        Attendance: nextAttendance,
        Student_Requests: (prev.Student_Requests || []).map((r) =>
          r.RequestID === requestId
            ? { ...r, Status: newStatus, RollNo: assignedRoll || r.RollNo }
            : r
        ),
      };
    });
    onNotify(message);
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'inbox', label: `Student Inbox (${stats.pendingRequests})` },
    { id: 'students', label: 'Students' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'homework', label: 'Homework & Tests' },
    { id: 'marks', label: 'Enter Marks' },
    { id: 'fees', label: 'Manage Fees' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5" />
            Owner mode unlocked · Syncs to Sheet Schema preview
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Admin Control Panel
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onResetSampleData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
          <button
            type="button"
            onClick={onLock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Admin
          </button>
        </div>
      </div>

      {/* Dashboard Stats KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Total Students</div>
          <div className="mt-1 font-mono font-bold text-2xl text-slate-900 tabular-nums">
            {stats.totalStudents}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{classes.length} active batch(es)</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Total Pending Dues</div>
          <div className="mt-1 font-mono font-bold text-2xl text-red-700 tabular-nums">
            {formatMoney(stats.totalPendingDues, config.currencySymbol)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Prior arrears: {formatMoney(stats.totalArrears, config.currencySymbol)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Today&apos;s Attendance</div>
          <div className="mt-1 font-mono font-bold text-2xl text-emerald-700 tabular-nums">
            {stats.todayPresent}/{stats.todayMarked}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {stats.todayAbsent} absent · {stats.todayLeave} leave
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Pending Requests</div>
          <div className={`mt-1 font-mono font-bold text-2xl tabular-nums ${stats.pendingRequests > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
            {stats.pendingRequests}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">From Student App</div>
        </div>
      </div>

      {/* Admin Tabs */}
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

      {/* TAB: STUDENT INBOX */}
      {tab === 'inbox' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Incoming Student Data &amp; Requests
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Approving a Registration automatically adds the student to <span className="font-mono">Students</span>. Approving a Leave automatically marks <span className="font-mono">Leave</span> in <span className="font-mono">Attendance</span>.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {(data.Student_Requests || []).length} total
            </span>
          </div>

          {(data.Student_Requests || []).length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No submissions received from the Student App yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {(data.Student_Requests || []).map((r) => (
                <div key={r.RequestID} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">
                      {r.RequestType} · {r.SubmittedAt} · {r.RollNo ? `Roll ${r.RollNo}` : 'New Admission'}
                      {r.DateOrMonth ? ` · ${r.DateOrMonth}` : ''}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {r.StudentName} <span className="text-slate-500 font-normal">({r.Class})</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {r.Contact}
                      {r.AmountOrRef ? ` · ${r.AmountOrRef}` : ''}
                    </div>
                    <p className="text-sm text-slate-700 mt-1.5">{r.Message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {r.Status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRequestAction(r.RequestID, 'approve')}
                          className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestAction(r.RequestID, 'reject')}
                          className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 text-red-700 hover:bg-red-50 rounded-lg"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                          r.Status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {r.Status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: STUDENTS */}
      {tab === 'students' && (
        <div className="space-y-6">
          <form onSubmit={handleAddStudent} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">Add New Student</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input name="RollNo" required placeholder="Roll No (e.g. 104)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Name" required placeholder="Full Name" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Class" required placeholder="Class (e.g. Class 10)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="PIN" maxLength={6} placeholder="4-digit PIN (optional)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="BatchTiming" placeholder="Batch Timing" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Contact" placeholder="Student Contact" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="AdmissionDate" type="date" defaultValue={today} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="MonthlyFee" type="number" required min="0" placeholder="Monthly Fee" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="PreviousDues" type="number" min="0" defaultValue="0" placeholder="Opening Arrears" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="ParentContact" placeholder="Parent Contact" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg transition-colors"
            >
              Save Student
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display font-semibold text-slate-900">Enrolled Students</h3>
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search name, roll, or class..."
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg w-full sm:w-64"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-5">Roll</th>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Class</th>
                    <th className="py-2.5 px-4">Admission</th>
                    <th className="py-2.5 px-4 text-right">Monthly Fee</th>
                    <th className="py-2.5 px-5 text-right">Previous Dues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s.RollNo} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-5 font-mono text-xs font-semibold tabular-nums">{s.RollNo}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{s.Name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{s.Class}</td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">{s.AdmissionDate}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatMoney(s.MonthlyFee, config.currencySymbol)}
                      </td>
                      <td
                        className={`py-2.5 px-5 text-right font-mono tabular-nums ${
                          s.PreviousDues > 0 ? 'text-red-700 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {formatMoney(s.PreviousDues, config.currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Class / Batch</label>
                <select
                  value={activeAttClass}
                  onChange={(e) => {
                    setAttClass(e.target.value);
                    setAttDraft({});
                  }}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Date</label>
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => {
                    setAttDate(e.target.value);
                    setAttDraft({});
                  }}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, AttendanceStatus> = {};
                  classStudents.forEach((s) => (next[s.RollNo] = 'Present'));
                  setAttDraft(next);
                }}
                className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={handleSaveAttendance}
                className="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg"
              >
                Save Attendance
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Roll</th>
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-4">Mark Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((s) => {
                  const st = getDraftStatus(s.RollNo);
                  return (
                    <tr key={s.RollNo}>
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold tabular-nums">{s.RollNo}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{s.Name}</td>
                      <td className="py-2.5 px-4">
                        <div className="inline-flex gap-1 bg-slate-100 p-1 rounded-lg">
                          {(['Present', 'Absent', 'Leave'] as AttendanceStatus[]).map((option) => (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setAttDraft((prev) => ({ ...prev, [s.RollNo]: option }))}
                              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                                st === option
                                  ? option === 'Present'
                                    ? 'bg-emerald-700 text-white'
                                    : option === 'Absent'
                                    ? 'bg-red-700 text-white'
                                    : 'bg-amber-600 text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: HOMEWORK & TESTS */}
      {tab === 'homework' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <form onSubmit={handlePostHomework} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">Post Homework / Task</h2>
              <div className="grid grid-cols-2 gap-3">
                <select name="Class" className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="All">All Classes</option>
                  {classes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select name="Type" className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="Homework">Homework</option>
                  <option value="Task">Task</option>
                </select>
              </div>
              <input name="Subject" required placeholder="Subject" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Title" required placeholder="Assignment Title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <textarea name="Description" rows={2} placeholder="Detailed instructions..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <div className="flex items-center justify-between gap-3">
                <input name="DueDate" type="date" defaultValue={today} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg">
                  Publish Update
                </button>
              </div>
            </form>

            <form onSubmit={handlePostTestSchedule} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">Schedule Upcoming Test</h2>
              <div className="grid grid-cols-2 gap-3">
                <select name="Class" className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="All">All Classes</option>
                  {classes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input name="MaxMarks" type="number" defaultValue={50} placeholder="Max Marks" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <input name="TestName" required placeholder="Test Name (e.g. Unit Test 4)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Subject" required placeholder="Subject" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="Syllabus" required placeholder="Syllabus / Chapters covered" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <div className="flex items-center justify-between gap-3">
                <input name="TestDate" type="date" defaultValue={today} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg">
                  Publish Test Date
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-display font-semibold text-slate-900">
              Recent Homework &amp; Tasks ({data.Homework_Tasks.length})
            </div>
            <div className="divide-y divide-slate-100">
              {data.Homework_Tasks.map((hw) => (
                <div key={hw.TaskID} className="px-5 py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">{hw.Class} · {hw.Subject} · Due {hw.DueDate}</div>
                    <div className="font-medium text-sm text-slate-900">{hw.Title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateData((prev) => ({
                        ...prev,
                        Homework_Tasks: prev.Homework_Tasks.filter((x) => x.TaskID !== hw.TaskID),
                      }));
                      onNotify('Deleted homework entry.');
                    }}
                    className="p-1.5 text-slate-400 hover:text-red-700"
                    aria-label="Delete homework"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ENTER MARKS */}
      {tab === 'marks' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleEnterMarks} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
            <h2 className="font-display text-lg font-semibold text-slate-900">Enter Test Marks</h2>
            <select name="RollNo" required className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {data.Students.map((s) => (
                <option key={s.RollNo} value={s.RollNo}>
                  {s.RollNo} — {s.Name} ({s.Class})
                </option>
              ))}
            </select>
            <input name="TestName" required placeholder="Test Name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input name="Subject" required placeholder="Subject" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <div className="grid grid-cols-2 gap-3">
              <input name="MarksObtained" type="number" required min="0" placeholder="Marks Scored" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input name="MaxMarks" type="number" required min="1" defaultValue={50} placeholder="Max Marks" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <input name="TestDate" type="date" defaultValue={today} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input name="Remarks" placeholder="Teacher remarks (optional)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-full py-2 px-4 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg">
              Save Marks
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-display font-semibold text-slate-900">
              Recorded Marks
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Test / Subject</th>
                    <th className="py-2.5 px-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.Tests_Marks.filter((t) => t.EntryType === 'MARK').map((m) => (
                    <tr key={m.RecordID}>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{m.StudentName}</div>
                        <div className="text-xs font-mono text-slate-500">Roll {m.RollNo}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-800">{m.TestName}</div>
                        <div className="text-xs text-slate-500">{m.Subject} · {m.TestDate}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                        {m.MarksObtained}/{m.MaxMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MANAGE FEES */}
      {tab === 'fees' && selectedFeeStudent && feePreview && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleRecordFee} className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Record Fee Payment &amp; Adjust Arrears
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Payments above the monthly fee automatically reduce Previous Dues in the <span className="font-mono">Students</span> tab.
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">Student</label>
              <select
                value={selectedFeeStudent.RollNo}
                onChange={(e) => {
                  setFeeRollNo(e.target.value);
                  setFeeAmountPaid('');
                  setFeeClearAll(false);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {data.Students.map((s) => (
                  <option key={s.RollNo} value={s.RollNo}>
                    {s.RollNo} — {s.Name} (Fee {formatMoney(s.MonthlyFee, config.currencySymbol)} · Arrears {formatMoney(s.PreviousDues, config.currencySymbol)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Billing Month</label>
                <select value={feeMonth} onChange={(e) => setFeeMonth(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  {MONTH_NAMES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Year</label>
                <input type="number" value={feeYear} onChange={(e) => setFeeYear(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Amount Received ({config.currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={feeAmountPaid}
                  onChange={(e) => setFeeAmountPaid(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Payment Mode</label>
                <select value={feeMode} onChange={(e) => setFeeMode(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="EasyPaisa">EasyPaisa</option>
                  <option value="JazzCash">JazzCash</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFeeAmountPaid(String(feePreview.monthlyFee))}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
              >
                Monthly Fee Only ({formatMoney(feePreview.monthlyFee, config.currencySymbol)})
              </button>
              <button
                type="button"
                onClick={() => setFeeAmountPaid(String(feePreview.totalDue))}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
              >
                Full Due with Arrears ({formatMoney(feePreview.totalDue, config.currencySymbol)})
              </button>
            </div>

            <input
              type="text"
              value={feeNotes}
              onChange={(e) => setFeeNotes(e.target.value)}
              placeholder="Receipt number or notes (optional)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={feeClearAll}
                onChange={(e) => setFeeClearAll(e.target.checked)}
                className="rounded border-slate-300"
              />
              Force clear all Previous Dues (Arrears) to {formatMoney(0, config.currencySymbol)}
            </label>

            {/* Live balance preview */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-500">New Status</div>
                <div className={`font-semibold mt-0.5 ${feePreview.status === 'PAID' ? 'text-emerald-700' : 'text-red-700'}`}>
                  {feePreview.status}
                </div>
              </div>
              <div>
                <div className="text-slate-500">New Arrears</div>
                <div className="font-mono font-semibold mt-0.5 text-slate-900 tabular-nums">
                  {formatMoney(feePreview.nextArrears, config.currencySymbol)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Remaining</div>
                <div className="font-mono font-semibold mt-0.5 text-slate-900 tabular-nums">
                  {formatMoney(feePreview.remaining, config.currencySymbol)}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg"
            >
              Save Fee &amp; Update Arrears
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden h-fit">
            <div className="px-5 py-3.5 border-b border-slate-200 font-display font-semibold text-slate-900">
              Fee Ledger ({data.Fees.length} records)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Month</th>
                    <th className="py-2.5 px-4 text-right">Paid</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.Fees.map((f) => (
                    <tr key={f.FeeID}>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{f.StudentName}</div>
                        <div className="text-xs font-mono text-slate-500">Roll {f.RollNo}</div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{f.Month} {f.Year}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatMoney(f.AmountPaid, config.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-4">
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
