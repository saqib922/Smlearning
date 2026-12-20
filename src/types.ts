export type SheetTabName =
  | 'Students'
  | 'Homework_Tasks'
  | 'Tests_Marks'
  | 'Attendance'
  | 'Fees'
  | 'Student_Requests';

export type AttendanceStatus = 'Present' | 'Absent' | 'Leave';
export type PaymentStatus = 'PAID' | 'UNPAID';
export type TestEntryType = 'SCHEDULE' | 'MARK';
export type HomeworkType = 'Homework' | 'Task';
export type RequestType = 'Registration' | 'Leave' | 'FeeProof' | 'Query';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface StudentRecord {
  RollNo: string;
  PIN: string;
  Name: string;
  Class: string;
  BatchTiming: string;
  Contact: string;
  ParentContact: string;
  AdmissionDate: string; // YYYY-MM-DD
  MonthlyFee: number;
  PreviousDues: number;
  Status: 'Active' | 'Inactive';
}

export interface HomeworkTaskRecord {
  TaskID: string;
  DatePosted: string; // YYYY-MM-DD
  Class: string; // e.g., "Class 10" or "All"
  Subject: string;
  Title: string;
  Description: string;
  DueDate: string; // YYYY-MM-DD
  Type: HomeworkType;
}

export interface TestMarkRecord {
  RecordID: string;
  EntryType: TestEntryType;
  TestName: string;
  Class: string;
  Subject: string;
  TestDate: string; // YYYY-MM-DD
  Syllabus: string;
  RollNo: string; // empty for SCHEDULE
  StudentName: string; // empty for SCHEDULE
  MarksObtained: number | ''; // empty for SCHEDULE
  MaxMarks: number;
  Remarks: string;
}

export interface AttendanceRecord {
  AttendanceID: string;
  Date: string; // YYYY-MM-DD
  Class: string;
  RollNo: string;
  StudentName: string;
  Status: AttendanceStatus;
  Remarks: string;
}

export interface FeeRecord {
  FeeID: string;
  RollNo: string;
  StudentName: string;
  Class: string;
  Month: string; // e.g., "December"
  Year: number;
  MonthlyFeeAmount: number;
  PreviousDuesAtBilling: number;
  AmountPaid: number;
  BalanceRemaining: number;
  PaymentStatus: PaymentStatus;
  PaymentDate: string; // YYYY-MM-DD or ''
  PaymentMode: string; // Cash, UPI, Bank Transfer, EasyPaisa, JazzCash, Pending
  Notes: string;
}

export interface StudentRequestRecord {
  RequestID: string;
  SubmittedAt: string; // YYYY-MM-DD
  RequestType: RequestType;
  RollNo: string; // blank for new Registration
  StudentName: string;
  Class: string;
  Contact: string;
  DateOrMonth: string; // leave date, billing month, etc.
  AmountOrRef: string; // PKR amount / JazzCash / EasyPaisa / Bank ref
  Message: string;
  Status: RequestStatus;
}

export interface InstituteData {
  Students: StudentRecord[];
  Homework_Tasks: HomeworkTaskRecord[];
  Tests_Marks: TestMarkRecord[];
  Attendance: AttendanceRecord[];
  Fees: FeeRecord[];
  Student_Requests: StudentRequestRecord[];
}

export interface BundleConfig {
  instituteName: string;
  adminPassword: string;
  currencySymbol: string;
  feeDueDay: number; // 1-28
  requirePin: boolean;
  supportContact: string;
}

export type AppSection = 'student' | 'admin' | 'schema' | 'export';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
