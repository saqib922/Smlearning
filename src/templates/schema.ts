import type { InstituteData, SheetTabName } from '../types';

export interface SheetColumnDef {
  name: string;
  example: string;
  description: string;
}

export interface SheetSchemaDef {
  tabName: SheetTabName;
  purpose: string;
  columns: SheetColumnDef[];
}

export const SHEET_SCHEMAS: SheetSchemaDef[] = [
  {
    tabName: 'Students',
    purpose: 'Master roster of enrolled students, admission date, monthly fee, and running arrears.',
    columns: [
      { name: 'RollNo', example: '101', description: 'Unique roll number used for Student Portal login' },
      { name: 'PIN', example: '1234', description: 'Optional 4-digit security PIN for student access' },
      { name: 'Name', example: 'Aarav Sharma', description: 'Full student name' },
      { name: 'Class', example: 'Class 10', description: 'Class or grade level' },
      { name: 'BatchTiming', example: 'Mon-Sat · 4:00 PM - 5:30 PM', description: 'Batch schedule' },
      { name: 'Contact', example: '+91 98765 43210', description: 'Student phone number' },
      { name: 'ParentContact', example: '+91 98765 43211', description: 'Parent or guardian contact' },
      { name: 'AdmissionDate', example: '2026-04-10', description: 'Date joined (YYYY-MM-DD)' },
      { name: 'MonthlyFee', example: '2500', description: 'Standard monthly tuition fee' },
      { name: 'PreviousDues', example: '1000', description: 'Pending arrears carried from past months' },
      { name: 'Status', example: 'Active', description: 'Active or Inactive' },
    ],
  },
  {
    tabName: 'Homework_Tasks',
    purpose: 'Daily homework assignments and practice tasks filtered by class.',
    columns: [
      { name: 'TaskID', example: 'HW-1001', description: 'Unique task identifier' },
      { name: 'DatePosted', example: '2026-12-18', description: 'Date published (YYYY-MM-DD)' },
      { name: 'Class', example: 'Class 10', description: 'Target class name or "All"' },
      { name: 'Subject', example: 'Mathematics', description: 'Subject name' },
      { name: 'Title', example: 'Quadratic Equations Set B', description: 'Short assignment title' },
      { name: 'Description', example: 'Solve questions 1-12 in notebook', description: 'Detailed instructions' },
      { name: 'DueDate', example: '2026-12-22', description: 'Submission deadline (YYYY-MM-DD)' },
      { name: 'Type', example: 'Homework', description: 'Homework or Task' },
    ],
  },
  {
    tabName: 'Tests_Marks',
    purpose: 'Stores both upcoming test schedules/syllabus and individual student test marks.',
    columns: [
      { name: 'RecordID', example: 'TM-2001', description: 'Unique record identifier' },
      { name: 'EntryType', example: 'MARK', description: 'SCHEDULE (upcoming) or MARK (result)' },
      { name: 'TestName', example: 'Unit Test 3', description: 'Name of the test or exam' },
      { name: 'Class', example: 'Class 10', description: 'Target class name' },
      { name: 'Subject', example: 'Physics', description: 'Subject tested' },
      { name: 'TestDate', example: '2026-12-24', description: 'Exam date (YYYY-MM-DD)' },
      { name: 'Syllabus', example: 'Light Reflection & Refraction', description: 'Chapters/topics covered' },
      { name: 'RollNo', example: '101', description: 'Student RollNo (blank for SCHEDULE)' },
      { name: 'StudentName', example: 'Aarav Sharma', description: 'Student name (blank for SCHEDULE)' },
      { name: 'MarksObtained', example: '44', description: 'Score achieved (blank for SCHEDULE)' },
      { name: 'MaxMarks', example: '50', description: 'Total maximum marks' },
      { name: 'Remarks', example: 'Strong numericals', description: 'Teacher feedback' },
    ],
  },
  {
    tabName: 'Attendance',
    purpose: 'Daily attendance register per student, upserted by Date and RollNo.',
    columns: [
      { name: 'AttendanceID', example: 'ATT-20261220-101', description: 'Composite unique key' },
      { name: 'Date', example: '2026-12-20', description: 'Attendance date (YYYY-MM-DD)' },
      { name: 'Class', example: 'Class 10', description: 'Class at time of attendance' },
      { name: 'RollNo', example: '101', description: 'Student roll number' },
      { name: 'StudentName', example: 'Aarav Sharma', description: 'Student full name' },
      { name: 'Status', example: 'Present', description: 'Present, Absent, or Leave' },
      { name: 'Remarks', example: '', description: 'Optional leave note or comment' },
    ],
  },
  {
    tabName: 'Fees',
    purpose: 'Monthly fee ledger linked directly to automatic Previous Dues adjustment.',
    columns: [
      { name: 'FeeID', example: 'FEE-2026-12-101', description: 'Unique billing cycle key' },
      { name: 'RollNo', example: '101', description: 'Student roll number' },
      { name: 'StudentName', example: 'Aarav Sharma', description: 'Student full name' },
      { name: 'Class', example: 'Class 10', description: 'Student class' },
      { name: 'Month', example: 'December', description: 'Billing month name' },
      { name: 'Year', example: '2026', description: 'Billing year' },
      { name: 'MonthlyFeeAmount', example: '2500', description: 'Fee charged for this month' },
      { name: 'PreviousDuesAtBilling', example: '1000', description: 'Arrears prior to this payment' },
      { name: 'AmountPaid', example: '3500', description: 'Total received in this cycle' },
      { name: 'BalanceRemaining', example: '0', description: 'Total remaining after payment' },
      { name: 'PaymentStatus', example: 'PAID', description: 'PAID or UNPAID for current month' },
      { name: 'PaymentDate', example: '2026-12-05', description: 'Date paid (YYYY-MM-DD)' },
      { name: 'PaymentMode', example: 'UPI', description: 'Cash, UPI, Bank Transfer, or Pending' },
      { name: 'Notes', example: 'Cleared Dec fee + prior dues', description: 'Receipt or admin note' },
    ],
  },
  {
    tabName: 'Student_Requests',
    purpose: 'Receives live data submitted from the separate Student App (new registrations, leave requests, fee payment proofs, and queries) directly into the Admin Panel.',
    columns: [
      { name: 'RequestID', example: 'REQ-1001', description: 'Unique submission ID' },
      { name: 'SubmittedAt', example: '2026-12-20', description: 'Submission date (YYYY-MM-DD)' },
      { name: 'RequestType', example: 'FeeProof', description: 'Registration, Leave, FeeProof, or Query' },
      { name: 'RollNo', example: '101', description: 'Student RollNo (blank for new Registration)' },
      { name: 'StudentName', example: 'Aarav Sharma', description: 'Full student name' },
      { name: 'Class', example: 'Class 10', description: 'Student or requested class' },
      { name: 'Contact', example: '+92 300 1234567', description: 'Phone number for follow-up' },
      { name: 'DateOrMonth', example: 'December 2026', description: 'Leave date or fee billing month' },
      { name: 'AmountOrRef', example: 'PKR 2,500 · Ref #4412', description: 'Paid amount & JazzCash/EasyPaisa/Bank ref' },
      { name: 'Message', example: 'Sent December fee via EasyPaisa', description: 'Details written by student' },
      { name: 'Status', example: 'Pending', description: 'Pending, Approved, or Rejected' },
    ],
  },
];

export function getHeadersForTab(tabName: SheetTabName): string[] {
  const schema = SHEET_SCHEMAS.find((s) => s.tabName === tabName);
  return schema ? schema.columns.map((c) => c.name) : [];
}

/** Tab-separated Row 1 string ready to paste straight into Google Sheets cell A1 */
export function getHeadersTSV(tabName: SheetTabName): string {
  return getHeadersForTab(tabName).join('\t');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTabCSV(tabName: SheetTabName, data: InstituteData): string {
  const headers = getHeadersForTab(tabName);
  const rows = data[tabName] as unknown as Record<string, unknown>[];
  const lines: string[] = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
  }
  return lines.join('\n');
}

export function buildAllHeadersText(): string {
  return SHEET_SCHEMAS.map(
    (s) => `${s.tabName}\n${s.columns.map((c) => c.name).join('\t')}`
  ).join('\n\n');
}
