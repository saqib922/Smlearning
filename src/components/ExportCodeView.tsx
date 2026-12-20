import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Rocket } from 'lucide-react';
import { generateAdminHtml } from '../templates/adminHtml';
import { generateCodeGs } from '../templates/codeGs';
import { generateStudentHtml } from '../templates/studentHtml';
import type { BundleConfig } from '../types';
import { copyToClipboard, downloadTextFile } from '../utils/download';

interface ExportCodeViewProps {
  config: BundleConfig;
  onChangeConfig: (next: BundleConfig) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type CodeTab = 'codegs' | 'studenthtml' | 'adminhtml' | 'deploy';

export function ExportCodeView({ config, onChangeConfig, onNotify }: ExportCodeViewProps) {
  const [activeTab, setActiveTab] = useState<CodeTab>('codegs');
  const [copiedFile, setCopiedFile] = useState<string>('');

  const codeGs = useMemo(() => generateCodeGs(config), [config]);
  const studentHtml = useMemo(() => generateStudentHtml(config), [config]);
  const adminHtml = useMemo(() => generateAdminHtml(config), [config]);

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedFile(key);
      onNotify(`Copied ${label} to clipboard.`);
      setTimeout(() => setCopiedFile(''), 2000);
    }
  };

  const handleDownloadAll = () => {
    downloadTextFile('Code.gs', codeGs, 'text/plain;charset=utf-8');
    setTimeout(() => downloadTextFile('Student.html', studentHtml, 'text/html;charset=utf-8'), 200);
    setTimeout(() => downloadTextFile('Admin.html', adminHtml, 'text/html;charset=utf-8'), 400);
    onNotify('Downloaded Code.gs, Student.html, and Admin.html.');
  };

  const activeContent =
    activeTab === 'codegs' ? codeGs : activeTab === 'studenthtml' ? studentHtml : adminHtml;
  const activeFilename =
    activeTab === 'codegs' ? 'Code.gs' : activeTab === 'studenthtml' ? 'Student.html' : 'Admin.html';

  const steps = [
    {
      num: '01',
      title: 'Create one free Google Sheet',
      body: 'Go to sheets.google.com, create a blank spreadsheet, and name it "S.M Learning Institute Database". Both the Student App and Admin App share this exact same database.',
    },
    {
      num: '02',
      title: 'Open Apps Script & add 3 files',
      body: 'Inside your Google Sheet click Extensions → Apps Script. Replace Code.gs with the generated Code.gs. Then click the + icon beside Files → HTML twice: name one exactly Student (creates Student.html) and the other exactly Admin (creates Admin.html), pasting each generated file. Press Ctrl+S to save.',
    },
    {
      num: '03',
      title: 'Auto-create all 6 database tabs',
      body: 'Select setupSheets in the toolbar dropdown and click Run once (authorize when prompted). It creates Students, Homework_Tasks, Tests_Marks, Attendance, Fees, and Student_Requests with formatted bold Row 1 headers. Optional: run seedSampleData once to test.',
    },
    {
      num: '04',
      title: 'Deploy as a Web App to get your 2 separate links',
      body: 'Click Deploy → New deployment → Web app. Choose Execute as: Me and Who has access: Anyone, then click Deploy and copy your Web App URL.',
    },
    {
      num: '05',
      title: 'Share the Student Link & keep the Admin Link private',
      body: 'Give students your base URL (it only loads Student.html with zero Admin buttons). Bookmark your base URL with ?page=admin added at the end for yourself (it only loads Admin.html and asks for your password). All student registrations, leave requests, and fee proofs go straight into your Admin Inbox.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Two Separate Apps · One Shared Database
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Customize your settings below to generate <span className="font-mono text-xs text-slate-800">Code.gs</span>, <span className="font-mono text-xs text-slate-800">Student.html</span> (for students only), and <span className="font-mono text-xs text-slate-800">Admin.html</span> (strictly private).
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Download All 3 Files
        </button>
      </div>

      {/* Live Two-Link Preview */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-emerald-700">Student App Link (Share with Students)</div>
          <div className="mt-1 font-mono text-xs text-slate-800 break-all">
            https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec
          </div>
          <div className="mt-1 text-xs text-slate-500">Loads <span className="font-mono">Student.html</span> — zero admin links inside.</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-[#1E3A5F]">Admin App Link (Keep Strictly Private)</div>
          <div className="mt-1 font-mono text-xs text-slate-800 break-all">
            https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec?page=admin
          </div>
          <div className="mt-1 text-xs text-slate-500">Loads <span className="font-mono">Admin.html</span> — receives all student data &amp; requests.</div>
        </div>
      </div>

      {/* Live Customization Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">Institute Name</label>
          <input
            type="text"
            value={config.instituteName}
            onChange={(e) => onChangeConfig({ ...config, instituteName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Admin Password</label>
          <input
            type="text"
            value={config.adminPassword}
            onChange={(e) => onChangeConfig({ ...config, adminPassword: e.target.value })}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Currency</label>
          <input
            type="text"
            maxLength={6}
            value={config.currencySymbol}
            onChange={(e) => onChangeConfig({ ...config, currencySymbol: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Fee Due Day (1–28)</label>
          <input
            type="number"
            min={1}
            max={28}
            value={config.feeDueDay}
            onChange={(e) =>
              onChangeConfig({
                ...config,
                feeDueDay: Math.min(28, Math.max(1, Number(e.target.value) || 5)),
              })
            }
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
          />
        </div>
        <div className="flex flex-col justify-end">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 pb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.requirePin}
              onChange={(e) => onChangeConfig({ ...config, requirePin: e.target.checked })}
              className="rounded border-slate-300"
            />
            Require Student PIN
          </label>
        </div>
      </div>

      {/* File Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200">
        {(
          [
            { id: 'codegs', label: 'Code.gs', lines: codeGs.split('\n').length },
            { id: 'studenthtml', label: 'Student.html', lines: studentHtml.split('\n').length },
            { id: 'adminhtml', label: 'Admin.html', lines: adminHtml.split('\n').length },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeTab === item.id
                ? 'border-[#1E3A5F] text-[#1E3A5F]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCode2 className="w-4 h-4" />
            {item.label} <span className="text-xs text-slate-400 font-mono">({item.lines} lines)</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setActiveTab('deploy')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
            activeTab === 'deploy'
              ? 'border-[#1E3A5F] text-[#1E3A5F]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Rocket className="w-4 h-4" />
          Deployment Steps
        </button>
      </div>

      {activeTab !== 'deploy' && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-xs text-slate-300">
              {activeFilename} ·{' '}
              {activeTab === 'codegs'
                ? 'Shared Google Apps Script Backend'
                : activeTab === 'studenthtml'
                ? 'Standalone Student App (Zero Admin Links)'
                : 'Standalone Private Admin App (?page=admin)'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeTab, activeContent, activeFilename)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md"
              >
                {copiedFile === activeTab ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                Copy Full File
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    activeFilename,
                    activeContent,
                    activeTab === 'codegs' ? 'text/plain;charset=utf-8' : 'text/html;charset=utf-8'
                  );
                  onNotify(`Downloaded ${activeFilename}.`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E3A5F] hover:bg-[#2A4E7E] text-white rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                Download {activeFilename}
              </button>
            </div>
          </div>

          <pre className="p-4 sm:p-5 text-xs leading-relaxed font-mono text-slate-200 overflow-x-auto max-h-[600px] thin-scroll">
            <code>{activeContent}</code>
          </pre>
        </div>
      )}

      {activeTab === 'deploy' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {steps.map((step) => (
            <div key={step.num} className="p-5 sm:p-6 flex gap-4">
              <div className="font-mono text-sm font-bold text-[#1E3A5F] shrink-0 pt-0.5 tabular-nums">
                {step.num}.
              </div>
              <div>
                <h3 className="font-display font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed max-w-3xl">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
