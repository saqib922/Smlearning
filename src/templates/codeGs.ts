import type { BundleConfig } from '../types';

function escapeJsString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}

export function generateCodeGs(config: BundleConfig): string {
  const instituteName = escapeJsString(config.instituteName.trim() || 'S.M Learning Institute');
  const adminPassword = escapeJsString(config.adminPassword || 'admin123');
  const currency = escapeJsString(config.currencySymbol || 'PKR');
  const dueDay = Math.min(28, Math.max(1, Number(config.feeDueDay) || 5));
  const requirePin = config.requirePin ? 'true' : 'false';
  const supportContact = escapeJsString(config.supportContact.trim() || 'Institute Desk');

  return `/**
 * ============================================================================
 * ${instituteName} — Two Separate Apps, One Shared Google Sheet Database
 * Host: Google Sheets (Database) + Google Apps Script (Free Web App)
 * ============================================================================
 * TWO SEPARATE URLS:
 *   Student App (share with students):  <WEB_APP_URL>
 *   Admin App (keep strictly private):  <WEB_APP_URL>?page=admin
 *
 * SETUP:
 * 1. Create a Google Sheet and open Extensions -> Apps Script.
 * 2. Paste Code.gs into Code.gs.
 * 3. Add HTML file "Student" (becomes Student.html) and paste Student.html.
 * 4. Add HTML file "Admin" (becomes Admin.html) and paste Admin.html.
 * 5. Run "setupSheets" once to auto-create all 6 tabs with bold headers.
 *    (Optional: run "seedSampleData" once to add sample records.)
 * 6. Deploy -> New deployment -> Web app -> Execute as: Me -> Access: Anyone.
 * ============================================================================
 */

var CONFIG = {
  INSTITUTE_NAME: '${instituteName}',
  ADMIN_PASSWORD: '${adminPassword}', // Change anytime and deploy a new version
  CURRENCY_SYMBOL: '${currency}',
  FEE_DUE_DAY: ${dueDay},
  REQUIRE_STUDENT_PIN: ${requirePin},
  SUPPORT_CONTACT: '${supportContact}'
};

var TABS = {
  STUDENTS: 'Students',
  HOMEWORK: 'Homework_Tasks',
  TESTS: 'Tests_Marks',
  ATTENDANCE: 'Attendance',
  FEES: 'Fees',
  REQUESTS: 'Student_Requests'
};

var HEADERS = {
  Students: [
    'RollNo', 'PIN', 'Name', 'Class', 'BatchTiming', 'Contact',
    'ParentContact', 'AdmissionDate', 'MonthlyFee', 'PreviousDues', 'Status'
  ],
  Homework_Tasks: [
    'TaskID', 'DatePosted', 'Class', 'Subject', 'Title', 'Description', 'DueDate', 'Type'
  ],
  Tests_Marks: [
    'RecordID', 'EntryType', 'TestName', 'Class', 'Subject', 'TestDate',
    'Syllabus', 'RollNo', 'StudentName', 'MarksObtained', 'MaxMarks', 'Remarks'
  ],
  Attendance: [
    'AttendanceID', 'Date', 'Class', 'RollNo', 'StudentName', 'Status', 'Remarks'
  ],
  Fees: [
    'FeeID', 'RollNo', 'StudentName', 'Class', 'Month', 'Year',
    'MonthlyFeeAmount', 'PreviousDuesAtBilling', 'AmountPaid', 'BalanceRemaining',
    'PaymentStatus', 'PaymentDate', 'PaymentMode', 'Notes'
  ],
  Student_Requests: [
    'RequestID', 'SubmittedAt', 'RequestType', 'RollNo', 'StudentName',
    'Class', 'Contact', 'DateOrMonth', 'AmountOrRef', 'Message', 'Status'
  ]
};

var MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Routes requests to TWO separate HTML apps sharing the same Sheet database:
 *   Default URL           -> Student.html (no admin buttons or links)
 *   URL + ?page=admin     -> Admin.html (owner password required)
 */
function doGet(e) {
  var isAdmin = e && e.parameter && String(e.parameter.page || '').toLowerCase() === 'admin';
  var fileName = isAdmin ? 'Admin' : 'Student';
  var template = HtmlService.createTemplateFromFile(fileName);
  template.configJson = JSON.stringify(getPublicConfig());
  return template.evaluate()
    .setTitle(CONFIG.INSTITUTE_NAME + (isAdmin ? ' — Admin Panel' : ' — Student Portal'))
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getPublicConfig() {
  return {
    instituteName: CONFIG.INSTITUTE_NAME,
    currencySymbol: CONFIG.CURRENCY_SYMBOL,
    feeDueDay: CONFIG.FEE_DUE_DAY,
    requirePin: CONFIG.REQUIRE_STUDENT_PIN,
    supportContact: CONFIG.SUPPORT_CONTACT
  };
}

/**
 * Creates all 6 shared Google Sheet tabs with formatted bold Row 1 headers.
 */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HEADERS).forEach(function(tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    var expected = HEADERS[tabName];
    var firstRowRange = sheet.getRange(1, 1, 1, expected.length);
    var current = firstRowRange.getValues()[0];
    var isEmpty = current.every(function(cell) { return cell === '' || cell === null; });
    if (isEmpty) {
      firstRowRange.setValues([expected]);
    }
    firstRowRange
      .setFontWeight('bold')
      .setBackground('#1E3A5F')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, expected.length);
  });
  return { ok: true, message: 'All 6 database tabs are ready.' };
}

/**
 * Optional: inserts realistic PKR sample rows for testing.
 */
function seedSampleData() {
  setupSheets();
  var today = formatDate_(new Date());
  var now = new Date();
  var curMonth = MONTHS[now.getMonth()];
  var curYear = now.getFullYear();

  var sSheet = getSheet_(TABS.STUDENTS);
  if (sSheet.getLastRow() <= 1) {
    sSheet.appendRow(['101', '1234', 'Aarav Sharma', 'Class 10', 'Mon-Sat 4:00 PM - 5:30 PM', '+92 300 4321098', '+92 300 4321099', '2026-04-10', 2500, 1000, 'Active']);
    sSheet.appendRow(['102', '2345', 'Ananya Verma', 'Class 10', 'Mon-Sat 4:00 PM - 5:30 PM', '+92 301 1112233', '+92 301 1112234', '2026-04-12', 2500, 0, 'Active']);
    sSheet.appendRow(['201', '3456', 'Rohan Patel', 'Class 12 Science', 'Mon-Sat 5:45 PM - 7:30 PM', '+92 302 2223344', '+92 302 2223345', '2026-05-01', 3500, 1500, 'Active']);
  }

  var hSheet = getSheet_(TABS.HOMEWORK);
  if (hSheet.getLastRow() <= 1) {
    hSheet.appendRow(['HW-1001', today, 'Class 10', 'Mathematics', 'Quadratic Equations Set B', 'Solve Q1 to Q12 in notebook.', today, 'Homework']);
    hSheet.appendRow(['HW-1002', today, 'All', 'General', 'Weekly Formula Revision', 'Revise weekly formula summary.', today, 'Task']);
  }

  var tSheet = getSheet_(TABS.TESTS);
  if (tSheet.getLastRow() <= 1) {
    tSheet.appendRow(['TS-1001', 'SCHEDULE', 'Weekly Unit Test 4', 'Class 10', 'Physics', today, 'Light Reflection & Refraction', '', '', '', 50, 'Bring ruler']);
    tSheet.appendRow(['TM-1001', 'MARK', 'Unit Test 3', 'Class 10', 'Mathematics', today, 'Polynomials', '101', 'Aarav Sharma', 44, 50, 'Strong steps']);
  }

  var aSheet = getSheet_(TABS.ATTENDANCE);
  if (aSheet.getLastRow() <= 1) {
    aSheet.appendRow(['ATT-' + today + '-101', today, 'Class 10', '101', 'Aarav Sharma', 'Present', '']);
    aSheet.appendRow(['ATT-' + today + '-102', today, 'Class 10', '102', 'Ananya Verma', 'Present', '']);
  }

  var fSheet = getSheet_(TABS.FEES);
  if (fSheet.getLastRow() <= 1) {
    fSheet.appendRow(['FEE-' + curYear + '-' + pad2_(now.getMonth() + 1) + '-101', '101', 'Aarav Sharma', 'Class 10', curMonth, curYear, 2500, 1000, 0, 3500, 'UNPAID', '', 'Pending', 'Monthly fee pending']);
    fSheet.appendRow(['FEE-' + curYear + '-' + pad2_(now.getMonth() + 1) + '-102', '102', 'Ananya Verma', 'Class 10', curMonth, curYear, 2500, 0, 2500, 0, 'PAID', today, 'EasyPaisa', 'Cleared on time']);
  }

  var rSheet = getSheet_(TABS.REQUESTS);
  if (rSheet.getLastRow() <= 1) {
    rSheet.appendRow(['REQ-1001', today, 'Leave', '101', 'Aarav Sharma', 'Class 10', '+92 300 4321098', today, '', 'Family function tomorrow.', 'Pending']);
  }
  return { ok: true, message: 'Sample data seeded successfully.' };
}

// ============================================================================
// STUDENT APP ENDPOINTS (Read Dashboard + Submit Requests to Admin Database)
// ============================================================================

function studentLogin(rollNo, pin) {
  var cleanRoll = String(rollNo || '').trim().toUpperCase();
  var cleanPin = String(pin || '').trim();
  if (!cleanRoll) return { ok: false, error: 'Please enter your Roll Number.' };

  var students = readRows_(TABS.STUDENTS);
  var student = null;
  for (var i = 0; i < students.length; i++) {
    if (String(students[i].RollNo || '').trim().toUpperCase() === cleanRoll) {
      student = students[i];
      break;
    }
  }
  if (!student) return { ok: false, error: 'Roll Number not found. Contact institute desk or register below.' };

  var storedPin = String(student.PIN || '').trim();
  if (CONFIG.REQUIRE_STUDENT_PIN || (storedPin && cleanPin !== '')) {
    if (storedPin !== cleanPin) {
      return { ok: false, error: 'Incorrect 4-digit PIN for Roll No ' + student.RollNo + '.' };
    }
  }

  var studentClass = String(student.Class || '').trim();
  var studentRoll = String(student.RollNo || '').trim();

  var homework = readRows_(TABS.HOMEWORK).filter(function(hw) {
    var c = String(hw.Class || '').trim().toLowerCase();
    return c === 'all' || c === studentClass.toLowerCase();
  }).sort(function(a, b) {
    return String(b.DueDate || '').localeCompare(String(a.DueDate || ''));
  });

  var allTests = readRows_(TABS.TESTS);
  var upcomingTests = allTests.filter(function(t) {
    var c = String(t.Class || '').trim().toLowerCase();
    return String(t.EntryType || '').toUpperCase() === 'SCHEDULE' && (c === 'all' || c === studentClass.toLowerCase());
  }).sort(function(a, b) {
    return String(a.TestDate || '').localeCompare(String(b.TestDate || ''));
  });

  var marks = allTests.filter(function(t) {
    return String(t.EntryType || '').toUpperCase() === 'MARK' &&
      String(t.RollNo || '').trim().toUpperCase() === studentRoll.toUpperCase();
  }).sort(function(a, b) {
    return String(b.TestDate || '').localeCompare(String(a.TestDate || ''));
  });

  var subjectMap = {};
  var totalScored = 0;
  var totalPossible = 0;
  marks.forEach(function(m) {
    var obtained = toNumber_(m.MarksObtained);
    var maxM = Math.max(1, toNumber_(m.MaxMarks));
    totalScored += obtained;
    totalPossible += maxM;
    var subj = String(m.Subject || 'General');
    if (!subjectMap[subj]) subjectMap[subj] = { subject: subj, obtained: 0, maxMarks: 0, tests: 0 };
    subjectMap[subj].obtained += obtained;
    subjectMap[subj].maxMarks += maxM;
    subjectMap[subj].tests += 1;
  });

  var subjectProgress = Object.keys(subjectMap).map(function(subj) {
    var item = subjectMap[subj];
    return {
      subject: item.subject,
      obtained: item.obtained,
      maxMarks: item.maxMarks,
      tests: item.tests,
      percentage: Math.round((item.obtained / item.maxMarks) * 100)
    };
  });

  var attendanceLogs = readRows_(TABS.ATTENDANCE).filter(function(a) {
    return String(a.RollNo || '').trim().toUpperCase() === studentRoll.toUpperCase();
  }).sort(function(a, b) {
    return String(b.Date || '').localeCompare(String(a.Date || ''));
  });

  var presentCount = 0, absentCount = 0, leaveCount = 0;
  attendanceLogs.forEach(function(a) {
    var st = String(a.Status || '').trim().toLowerCase();
    if (st === 'present') presentCount++;
    else if (st === 'absent') absentCount++;
    else if (st === 'leave') leaveCount++;
  });
  var totalClasses = presentCount + absentCount + leaveCount;

  var now = new Date();
  var curMonth = MONTHS[now.getMonth()];
  var curYear = now.getFullYear();
  var feeHistory = readRows_(TABS.FEES).filter(function(f) {
    return String(f.RollNo || '').trim().toUpperCase() === studentRoll.toUpperCase();
  }).sort(function(a, b) {
    return (toNumber_(b.Year) * 12 + MONTHS.indexOf(b.Month)) - (toNumber_(a.Year) * 12 + MONTHS.indexOf(a.Month));
  });

  var currentFeeRow = feeHistory.find(function(f) {
    return String(f.Month) === curMonth && toNumber_(f.Year) === curYear;
  }) || null;

  var myRequests = readRows_(TABS.REQUESTS).filter(function(r) {
    return String(r.RollNo || '').trim().toUpperCase() === studentRoll.toUpperCase();
  }).sort(function(a, b) {
    return String(b.SubmittedAt || '').localeCompare(String(a.SubmittedAt || ''));
  });

  var nextMonthIdx = (now.getMonth() + 1) % 12;
  var nextMonthYear = now.getMonth() === 11 ? curYear + 1 : curYear;

  return {
    ok: true,
    config: getPublicConfig(),
    profile: {
      RollNo: studentRoll,
      Name: String(student.Name || ''),
      Class: studentClass,
      BatchTiming: String(student.BatchTiming || ''),
      Contact: String(student.Contact || ''),
      ParentContact: String(student.ParentContact || ''),
      AdmissionDate: String(student.AdmissionDate || ''),
      MonthlyFee: toNumber_(student.MonthlyFee),
      PreviousDues: toNumber_(student.PreviousDues),
      Status: String(student.Status || 'Active')
    },
    homework: homework,
    upcomingTests: upcomingTests,
    marks: marks,
    progress: {
      overallPercent: totalPossible > 0 ? Math.round((totalScored / totalPossible) * 100) : 0,
      totalScored: totalScored,
      totalPossible: totalPossible,
      subjects: subjectProgress
    },
    attendance: {
      present: presentCount,
      absent: absentCount,
      leave: leaveCount,
      total: totalClasses,
      percentage: totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0,
      recent: attendanceLogs.slice(0, 20)
    },
    fees: {
      currentMonth: curMonth,
      currentYear: curYear,
      currentMonthStatus: currentFeeRow && String(currentFeeRow.PaymentStatus).toUpperCase() === 'PAID' ? 'PAID' : 'UNPAID',
      monthlyFee: toNumber_(student.MonthlyFee),
      previousDues: toNumber_(student.PreviousDues),
      upcomingReminder: {
        monthLabel: MONTHS[nextMonthIdx] + ' ' + nextMonthYear,
        dueDate: pad2_(CONFIG.FEE_DUE_DAY) + ' ' + MONTHS[nextMonthIdx] + ' ' + nextMonthYear,
        amount: toNumber_(student.MonthlyFee) + toNumber_(student.PreviousDues)
      },
      history: feeHistory
    },
    requests: myRequests
  };
}

/**
 * Allows a NEW student to submit an admission/registration request directly
 * into the Admin Panel's shared Student_Requests sheet.
 */
function submitStudentRegistration(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var name = String(payload.StudentName || '').trim();
    var cls = String(payload.Class || '').trim();
    var contact = String(payload.Contact || '').trim();
    var msg = String(payload.Message || '').trim();
    if (!name || !cls || !contact) {
      return { ok: false, error: 'Name, Class, and Contact Number are required.' };
    }
    var sheet = getSheet_(TABS.REQUESTS);
    var reqId = 'REQ-' + Math.floor(Date.now() / 1000);
    var today = formatDate_(new Date());
    sheet.appendRow([
      reqId, today, 'Registration', '',
      safeCell_(name), safeCell_(cls), safeCell_(contact),
      today, '', safeCell_(msg || 'New student registration request'), 'Pending'
    ]);
    return { ok: true, message: 'Registration sent to Admin! ID: ' + reqId };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Logged-in student submits Leave request, Fee Payment proof, or Query
 * straight into the Admin Panel's Student_Requests sheet.
 */
function submitStudentRequest(rollNo, pin, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var found = findStudentRow_(rollNo);
    if (!found) return { ok: false, error: 'Student not found.' };
    var storedPin = String(found.data.PIN || '').trim();
    if (CONFIG.REQUIRE_STUDENT_PIN && storedPin !== String(pin || '').trim()) {
      return { ok: false, error: 'Invalid PIN.' };
    }
    var rType = String(payload.RequestType || 'Query').trim();
    var dateOrMonth = String(payload.DateOrMonth || formatDate_(new Date())).trim();
    var amountOrRef = String(payload.AmountOrRef || '').trim();
    var msg = String(payload.Message || '').trim();
    if (!msg && !amountOrRef) {
      return { ok: false, error: 'Please write a message or payment reference.' };
    }

    var sheet = getSheet_(TABS.REQUESTS);
    var reqId = 'REQ-' + Math.floor(Date.now() / 1000);
    var today = formatDate_(new Date());
    sheet.appendRow([
      reqId, today, safeCell_(rType),
      safeCell_(String(found.data.RollNo)),
      safeCell_(String(found.data.Name)),
      safeCell_(String(found.data.Class)),
      safeCell_(String(found.data.Contact || '')),
      safeCell_(dateOrMonth),
      safeCell_(amountOrRef),
      safeCell_(msg),
      'Pending'
    ]);
    return { ok: true, message: 'Sent to Admin Inbox (' + reqId + ').', requests: readRows_(TABS.REQUESTS).filter(function(r) {
      return String(r.RollNo).trim().toUpperCase() === String(found.data.RollNo).trim().toUpperCase();
    }).sort(function(a, b) {
      return String(b.SubmittedAt || '').localeCompare(String(a.SubmittedAt || ''));
    }) };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// ADMIN APP ENDPOINTS (Strictly Private — Password Verified Server-Side)
// ============================================================================

function verifyAdmin_(password) {
  if (String(password || '') !== String(CONFIG.ADMIN_PASSWORD)) {
    throw new Error('Unauthorized: Invalid admin password.');
  }
}

function adminLogin(password) {
  try {
    verifyAdmin_(password);
    return getAdminDashboardData_();
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function getAdminDashboard(password) {
  try {
    verifyAdmin_(password);
    return getAdminDashboardData_();
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function getAdminDashboardData_() {
  var students = readRows_(TABS.STUDENTS);
  var homework = readRows_(TABS.HOMEWORK);
  var tests = readRows_(TABS.TESTS);
  var attendance = readRows_(TABS.ATTENDANCE);
  var fees = readRows_(TABS.FEES);
  var requests = readRows_(TABS.REQUESTS).sort(function(a, b) {
    return String(b.SubmittedAt || '').localeCompare(String(a.SubmittedAt || ''));
  });

  var today = formatDate_(new Date());
  var now = new Date();
  var curMonth = MONTHS[now.getMonth()];
  var curYear = now.getFullYear();

  var todayAtt = attendance.filter(function(a) { return String(a.Date) === today; });
  var todayPresent = todayAtt.filter(function(a) { return String(a.Status) === 'Present'; }).length;

  var totalArrears = 0;
  var paidCurrentCount = 0;
  var totalPendingDues = 0;
  var classSet = {};

  students.forEach(function(s) {
    var arrears = toNumber_(s.PreviousDues);
    var mFee = toNumber_(s.MonthlyFee);
    totalArrears += arrears;
    if (s.Class) classSet[String(s.Class).trim()] = true;

    var curPaid = fees.some(function(f) {
      return String(f.RollNo).trim() === String(s.RollNo).trim() &&
        String(f.Month) === curMonth &&
        toNumber_(f.Year) === curYear &&
        String(f.PaymentStatus).toUpperCase() === 'PAID';
    });
    if (curPaid) {
      paidCurrentCount++;
      totalPendingDues += arrears;
    } else {
      totalPendingDues += (arrears + mFee);
    }
  });

  var pendingRequestsCount = requests.filter(function(r) {
    return String(r.Status || 'Pending') === 'Pending';
  }).length;

  return {
    ok: true,
    config: getPublicConfig(),
    today: today,
    currentMonth: curMonth,
    currentYear: curYear,
    stats: {
      totalStudents: students.length,
      totalPendingDues: totalPendingDues,
      totalArrears: totalArrears,
      paidCurrentCount: paidCurrentCount,
      todayPresent: todayPresent,
      todayTotalMarked: todayAtt.length,
      pendingRequestsCount: pendingRequestsCount
    },
    classes: Object.keys(classSet).sort(),
    students: students,
    homework: homework,
    tests: tests,
    attendance: attendance,
    fees: fees,
    requests: requests
  };
}

/**
 * Approves or rejects a student submission from Student_Requests.
 * - Approving Registration auto-creates the student in Students tab.
 * - Approving Leave auto-marks Leave in Attendance tab for that date.
 */
function handleRequestAction(password, requestId, action) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var rSheet = getSheet_(TABS.REQUESTS);
    var values = rSheet.getDataRange().getValues();
    var targetRow = -1;
    var rowObj = null;
    var headers = HEADERS.Student_Requests;

    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim() === String(requestId).trim()) {
        targetRow = i + 1;
        rowObj = {};
        for (var c = 0; c < headers.length; c++) {
          rowObj[headers[c]] = values[i][c] instanceof Date ? formatDate_(values[i][c]) : values[i][c];
        }
        break;
      }
    }
    if (targetRow === -1) return { ok: false, error: 'Request not found.' };

    var newStatus = action === 'approve' ? 'Approved' : 'Rejected';
    rSheet.getRange(targetRow, 11).setValue(newStatus);

    var extraMsg = '';
    if (newStatus === 'Approved' && rowObj.RequestType === 'Registration') {
      var sSheet = getSheet_(TABS.STUDENTS);
      var nextRoll = String(100 + sSheet.getLastRow());
      sSheet.appendRow([
        nextRoll,
        String(Math.floor(1000 + Math.random() * 9000)),
        safeCell_(String(rowObj.StudentName)),
        safeCell_(String(rowObj.Class)),
        'TBA',
        safeCell_(String(rowObj.Contact)),
        '',
        formatDate_(new Date()),
        2500,
        0,
        'Active'
      ]);
      rSheet.getRange(targetRow, 4).setValue(nextRoll);
      extraMsg = ' Added as Roll No ' + nextRoll + '.';
    } else if (newStatus === 'Approved' && rowObj.RequestType === 'Leave' && rowObj.RollNo) {
      var leaveDate = formatDate_(rowObj.DateOrMonth) || formatDate_(new Date());
      var aSheet = getSheet_(TABS.ATTENDANCE);
      aSheet.appendRow([
        'ATT-' + leaveDate.replace(/-/g, '') + '-' + rowObj.RollNo,
        leaveDate,
        safeCell_(String(rowObj.Class)),
        safeCell_(String(rowObj.RollNo)),
        safeCell_(String(rowObj.StudentName)),
        'Leave',
        safeCell_(String(rowObj.Message || 'Approved leave'))
      ]);
      extraMsg = ' Leave logged in Attendance.';
    }

    return { ok: true, message: 'Request ' + newStatus + '.' + extraMsg, data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function addStudent(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var sheet = getSheet_(TABS.STUDENTS);
    var rollNo = String(payload.RollNo || '').trim();
    var name = String(payload.Name || '').trim();
    var cls = String(payload.Class || '').trim();
    if (!rollNo || !name || !cls) return { ok: false, error: 'Roll No, Name, and Class are required.' };

    var existing = readRows_(TABS.STUDENTS);
    if (existing.some(function(s) { return String(s.RollNo).trim().toUpperCase() === rollNo.toUpperCase(); })) {
      return { ok: false, error: 'Roll Number ' + rollNo + ' already exists.' };
    }

    var admissionDate = payload.AdmissionDate ? String(payload.AdmissionDate).trim() : formatDate_(new Date());
    sheet.appendRow([
      safeCell_(rollNo),
      safeCell_(String(payload.PIN || '').trim()),
      safeCell_(name),
      safeCell_(cls),
      safeCell_(String(payload.BatchTiming || '').trim()),
      safeCell_(String(payload.Contact || '').trim()),
      safeCell_(String(payload.ParentContact || '').trim()),
      admissionDate,
      toNumber_(payload.MonthlyFee),
      toNumber_(payload.PreviousDues),
      safeCell_(String(payload.Status || 'Active'))
    ]);
    return { ok: true, message: 'Student ' + name + ' (Roll ' + rollNo + ') added.', data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function markAttendance(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var dateStr = String(payload.date || formatDate_(new Date())).trim();
    var cls = String(payload.className || '').trim();
    var entries = payload.entries || [];
    if (!entries.length) return { ok: false, error: 'No students provided.' };

    var sheet = getSheet_(TABS.ATTENDANCE);
    var values = sheet.getDataRange().getValues();
    var rowIndexByKey = {};
    for (var r = 1; r < values.length; r++) {
      rowIndexByKey[formatDate_(values[r][1]) + '|' + String(values[r][3]).trim().toUpperCase()] = r + 1;
    }

    entries.forEach(function(item) {
      var roll = String(item.rollNo || '').trim();
      var name = String(item.studentName || '').trim();
      var status = String(item.status || 'Present').trim();
      var remarks = String(item.remarks || '').trim();
      var rowData = ['ATT-' + dateStr.replace(/-/g, '') + '-' + roll, dateStr, safeCell_(cls), safeCell_(roll), safeCell_(name), status, safeCell_(remarks)];
      var key = dateStr + '|' + roll.toUpperCase();
      if (rowIndexByKey[key]) {
        sheet.getRange(rowIndexByKey[key], 1, 1, 7).setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
    });
    return { ok: true, message: 'Attendance saved for ' + entries.length + ' student(s).', data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function postHomeworkOrTask(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var sheet = getSheet_(TABS.HOMEWORK);
    var posted = formatDate_(new Date());
    sheet.appendRow([
      'HW-' + Math.floor(Date.now() / 1000),
      posted,
      safeCell_(String(payload.Class || 'All').trim()),
      safeCell_(String(payload.Subject || 'General').trim()),
      safeCell_(String(payload.Title || '').trim()),
      safeCell_(String(payload.Description || '').trim()),
      String(payload.DueDate || posted).trim(),
      safeCell_(String(payload.Type || 'Homework').trim())
    ]);
    return { ok: true, message: 'Homework/Task posted.', data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function postTestSchedule(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var sheet = getSheet_(TABS.TESTS);
    sheet.appendRow([
      'TS-' + Math.floor(Date.now() / 1000),
      'SCHEDULE',
      safeCell_(String(payload.TestName || '').trim()),
      safeCell_(String(payload.Class || 'All').trim()),
      safeCell_(String(payload.Subject || 'General').trim()),
      String(payload.TestDate || formatDate_(new Date())).trim(),
      safeCell_(String(payload.Syllabus || '').trim()),
      '', '', '',
      toNumber_(payload.MaxMarks || 50),
      safeCell_(String(payload.Remarks || '').trim())
    ]);
    return { ok: true, message: 'Test schedule published.', data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function enterTestMarks(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var rollNo = String(payload.RollNo || '').trim();
    var student = findStudentRow_(rollNo);
    if (!student) return { ok: false, error: 'Student Roll No ' + rollNo + ' not found.' };

    var sheet = getSheet_(TABS.TESTS);
    sheet.appendRow([
      'TM-' + Math.floor(Date.now() / 1000) + '-' + rollNo,
      'MARK',
      safeCell_(String(payload.TestName || '').trim()),
      safeCell_(String(student.data.Class || '').trim()),
      safeCell_(String(payload.Subject || '').trim()),
      String(payload.TestDate || formatDate_(new Date())).trim(),
      safeCell_(String(payload.Syllabus || '').trim()),
      safeCell_(rollNo),
      safeCell_(String(student.data.Name || '').trim()),
      toNumber_(payload.MarksObtained),
      Math.max(1, toNumber_(payload.MaxMarks || 50)),
      safeCell_(String(payload.Remarks || '').trim())
    ]);
    return { ok: true, message: 'Marks saved for ' + student.data.Name + '.', data: getAdminDashboardData_() };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function recordFeePayment(password, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    verifyAdmin_(password);
    var rollNo = String(payload.RollNo || '').trim();
    var month = String(payload.Month || MONTHS[new Date().getMonth()]).trim();
    var year = toNumber_(payload.Year || new Date().getFullYear());
    var amountPaid = Math.max(0, toNumber_(payload.AmountPaid));
    var paymentMode = String(payload.PaymentMode || 'Cash').trim();
    var notes = String(payload.Notes || '').trim();
    var paymentDate = String(payload.PaymentDate || formatDate_(new Date())).trim();
    var clearAllArrears = Boolean(payload.clearAllArrears);

    var found = findStudentRow_(rollNo);
    if (!found) return { ok: false, error: 'Student Roll No ' + rollNo + ' not found.' };

    var monthlyFee = toNumber_(found.data.MonthlyFee);
    var prevDues = toNumber_(found.data.PreviousDues);
    var totalPayable = monthlyFee + prevDues;
    var paymentStatus = amountPaid >= monthlyFee ? 'PAID' : 'UNPAID';
    var newPrevDues = clearAllArrears
      ? 0
      : (amountPaid > monthlyFee ? Math.max(0, prevDues - (amountPaid - monthlyFee)) : prevDues);
    var balanceRemaining = (clearAllArrears && paymentStatus === 'PAID') ? 0 : Math.max(0, totalPayable - amountPaid);

    var mIdx = MONTHS.indexOf(month) + 1;
    var feeId = 'FEE-' + year + '-' + pad2_(mIdx > 0 ? mIdx : 1) + '-' + rollNo;
    var fSheet = getSheet_(TABS.FEES);
    var fValues = fSheet.getDataRange().getValues();
    var existingRow = -1;
    for (var i = 1; i < fValues.length; i++) {
      if (String(fValues[i][1]).trim().toUpperCase() === rollNo.toUpperCase() &&
          String(fValues[i][4]).trim() === month &&
          toNumber_(fValues[i][5]) === year) {
        existingRow = i + 1;
        break;
      }
    }

    var feeRow = [
      feeId, safeCell_(rollNo), safeCell_(String(found.data.Name)), safeCell_(String(found.data.Class)),
      month, year, monthlyFee, prevDues, amountPaid, balanceRemaining,
      paymentStatus, amountPaid > 0 ? paymentDate : '', safeCell_(paymentMode), safeCell_(notes)
    ];

    if (existingRow > 0) {
      fSheet.getRange(existingRow, 1, 1, 14).setValues([feeRow]);
    } else {
      fSheet.appendRow(feeRow);
    }

    getSheet_(TABS.STUDENTS).getRange(found.rowNumber, 10).setValue(newPrevDues);
    return {
      ok: true,
      message: 'Fee updated for ' + found.data.Name + ' (' + paymentStatus + ', Arrears: ' + formatMoney_(newPrevDues) + ').',
      data: getAdminDashboardData_()
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function getSheet_(tabName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName(tabName);
  }
  return sheet;
}

function readRows_(tabName) {
  var sheet = getSheet_(tabName);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = HEADERS[tabName];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (row.every(function(c) { return c === '' || c === null; })) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var val = row[c];
      obj[headers[c]] = val instanceof Date ? formatDate_(val) : (val === null || val === undefined ? '' : val);
    }
    rows.push(obj);
  }
  return rows;
}

function findStudentRow_(rollNo) {
  var sheet = getSheet_(TABS.STUDENTS);
  var values = sheet.getDataRange().getValues();
  var headers = HEADERS.Students;
  var target = String(rollNo || '').trim().toUpperCase();
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][0] || '').trim().toUpperCase() === target) {
      var obj = {};
      for (var c = 0; c < headers.length; c++) {
        obj[headers[c]] = values[r][c] instanceof Date ? formatDate_(values[r][c]) : values[r][c];
      }
      return { rowNumber: r + 1, data: obj };
    }
  }
  return null;
}

function formatDate_(value) {
  if (!value) return '';
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
  }
  return String(value).trim().slice(0, 10);
}

function toNumber_(val) {
  var n = Number(val);
  return isNaN(n) ? 0 : n;
}

function formatMoney_(val) {
  var c = String(CONFIG.CURRENCY_SYMBOL || 'PKR').trim();
  var sep = /^[A-Za-z.]+$/.test(c) ? ' ' : '';
  return c + sep + toNumber_(val).toLocaleString();
}

function pad2_(n) {
  return n < 10 ? '0' + n : String(n);
}

function safeCell_(val) {
  var s = String(val === null || val === undefined ? '' : val);
  return /^[=+\\-@]/.test(s) ? "'" + s : s;
}
`;
}
