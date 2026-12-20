import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ExportCodeView } from './components/ExportCodeView';
import { SheetSchemaView } from './components/SheetSchemaView';
import { StudentPortal } from './components/StudentPortal';
import { createSeedData, DEFAULT_CONFIG } from './data/seed';
import { generateAdminHtml } from './templates/adminHtml';
import { generateCodeGs } from './templates/codeGs';
import { generateStudentHtml } from './templates/studentHtml';
import type { AppSection, BundleConfig, InstituteData, RequestType } from './types';
import { downloadTextFile } from './utils/download';

const STORAGE_DATA_KEY = 'classledger_data_v3';
const STORAGE_CONFIG_KEY = 'classledger_config_v3';

function loadInitialData(): InstituteData {
  try {
    const raw = localStorage.getItem(STORAGE_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InstituteData;
      if (parsed && Array.isArray(parsed.Students)) {
        if (!Array.isArray(parsed.Student_Requests)) {
          parsed.Student_Requests = [];
        }
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return createSeedData();
}

function loadInitialConfig(): BundleConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BundleConfig>;
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {
    // ignore
  }
  return DEFAULT_CONFIG;
}

function getInitialSection(): AppSection {
  try {
    const params = new URLSearchParams(window.location.search);
    const page = params.get('page')?.toLowerCase();
    if (page === 'admin') return 'admin';
    if (page === 'schema') return 'schema';
    if (page === 'export') return 'export';
  } catch {
    // ignore
  }
  return 'student';
}

export default function App() {
  const [section, setSection] = useState<AppSection>(getInitialSection);
  const [data, setData] = useState<InstituteData>(loadInitialData);
  const [config, setConfig] = useState<BundleConfig>(loadInitialConfig);
  const [activeStudentRoll, setActiveStudentRoll] = useState<string | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(data));
    } catch {
      // ignore quota error
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore quota error
    }
  }, [config]);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleUpdateData = useCallback((updater: (prev: InstituteData) => InstituteData) => {
    setData((prev) => updater(prev));
  }, []);

  const handleSubmitRegistration = useCallback(
    (payload: { StudentName: string; Class: string; Contact: string; Message: string }) => {
      const reqId = `REQ-${Math.floor(Date.now() / 1000)}`;
      const today = new Date().toISOString().slice(0, 10);
      setData((prev) => ({
        ...prev,
        Student_Requests: [
          {
            RequestID: reqId,
            SubmittedAt: today,
            RequestType: 'Registration',
            RollNo: '',
            StudentName: payload.StudentName,
            Class: payload.Class,
            Contact: payload.Contact,
            DateOrMonth: today,
            AmountOrRef: '',
            Message: payload.Message || 'New student registration request',
            Status: 'Pending',
          },
          ...(prev.Student_Requests || []),
        ],
      }));
      notify(`Registration sent to Admin Inbox (${reqId}).`);
    },
    [notify]
  );

  const handleSubmitStudentRequest = useCallback(
    (payload: {
      RequestType: RequestType;
      RollNo: string;
      StudentName: string;
      Class: string;
      Contact: string;
      DateOrMonth: string;
      AmountOrRef: string;
      Message: string;
    }) => {
      const reqId = `REQ-${Math.floor(Date.now() / 1000)}`;
      const today = new Date().toISOString().slice(0, 10);
      setData((prev) => ({
        ...prev,
        Student_Requests: [
          {
            RequestID: reqId,
            SubmittedAt: today,
            RequestType: payload.RequestType,
            RollNo: payload.RollNo,
            StudentName: payload.StudentName,
            Class: payload.Class,
            Contact: payload.Contact,
            DateOrMonth: payload.DateOrMonth || today,
            AmountOrRef: payload.AmountOrRef,
            Message: payload.Message,
            Status: 'Pending',
          },
          ...(prev.Student_Requests || []),
        ],
      }));
      notify(`Submitted straight to Admin database (${reqId}).`);
    },
    [notify]
  );

  const handleResetDemoData = useCallback(() => {
    setData(createSeedData());
    notify('Sample records restored to default.');
  }, [notify]);

  const handleQuickDownload = useCallback(() => {
    downloadTextFile('Code.gs', generateCodeGs(config), 'text/plain;charset=utf-8');
    setTimeout(
      () => downloadTextFile('Student.html', generateStudentHtml(config), 'text/html;charset=utf-8'),
      200
    );
    setTimeout(
      () => downloadTextFile('Admin.html', generateAdminHtml(config), 'text/html;charset=utf-8'),
      400
    );
    notify('Downloaded Code.gs, Student.html, and Admin.html.');
  }, [config, notify]);

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'student', label: 'Student App' },
    { id: 'admin', label: 'Admin App' },
    { id: 'schema', label: 'Sheet Schema' },
    { id: 'export', label: 'Export Code' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setSection('student')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            S.M Learning Institute
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-slate-900 border-[#1E3A5F]'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleQuickDownload}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Download Bundle
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-slate-100 px-3 flex items-center gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'text-[#1E3A5F] border-[#1E3A5F]'
                    : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {section === 'student' && (
          <StudentPortal
            data={data}
            config={config}
            activeRollNo={activeStudentRoll}
            onLogin={(roll) => setActiveStudentRoll(roll)}
            onLogout={() => setActiveStudentRoll(null)}
            onSubmitRegistration={handleSubmitRegistration}
            onSubmitRequest={handleSubmitStudentRequest}
          />
        )}

        {section === 'admin' && (
          <AdminPanel
            data={data}
            config={config}
            isUnlocked={adminUnlocked}
            onUnlock={() => setAdminUnlocked(true)}
            onLock={() => setAdminUnlocked(false)}
            onUpdateData={handleUpdateData}
            onResetSampleData={handleResetDemoData}
            onNotify={notify}
          />
        )}

        {section === 'schema' && <SheetSchemaView data={data} onNotify={notify} />}

        {section === 'export' && (
          <ExportCodeView config={config} onChangeConfig={setConfig} onNotify={notify} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>S.M Learning Institute · Free Google Sheets &amp; Apps Script System</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setSection('schema')} className="hover:text-slate-900">
              Sheet Headers
            </button>
            <button type="button" onClick={() => setSection('export')} className="hover:text-slate-900">
              Deployment Steps
            </button>
          </div>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border text-sm font-medium shadow-md ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
