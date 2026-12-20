import { useState } from 'react';
import { Check, Copy, Download, Table } from 'lucide-react';
import {
  buildAllHeadersText,
  buildTabCSV,
  getHeadersTSV,
  SHEET_SCHEMAS,
} from '../templates/schema';
import type { InstituteData, SheetTabName } from '../types';
import { copyToClipboard, downloadTextFile } from '../utils/download';

interface SheetSchemaViewProps {
  data: InstituteData;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SheetSchemaView({ data, onNotify }: SheetSchemaViewProps) {
  const [selectedTab, setSelectedTab] = useState<SheetTabName>('Students');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const schema = SHEET_SCHEMAS.find((s) => s.tabName === selectedTab) ?? SHEET_SCHEMAS[0];
  const liveRows = data[selectedTab] as unknown as Record<string, unknown>[];

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      onNotify(`Copied ${label} — paste directly into cell A1 of Google Sheets.`);
      setTimeout(() => setCopiedKey(''), 2000);
    }
  };

  const handleDownloadCsv = (tabName: SheetTabName) => {
    const csv = buildTabCSV(tabName, data);
    downloadTextFile(`${tabName}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify(`Downloaded ${tabName}.csv with ${data[tabName].length} row(s).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Google Sheet Tabs &amp; Exact Row 1 Headers
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Create these 6 exact tab names inside a single blank Google Sheet, or let <span className="font-mono text-xs text-slate-800">setupSheets()</span> inside <span className="font-mono text-xs text-slate-800">Code.gs</span> create and format them automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('all', buildAllHeadersText(), 'all 6 tab header sets')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1E3A5F] hover:bg-[#162C49] text-white rounded-lg whitespace-nowrap"
        >
          {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          Copy All 6 Tab Headers
        </button>
      </div>

      {/* Tab selector strip */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {SHEET_SCHEMAS.map((s) => {
          const active = s.tabName === selectedTab;
          return (
            <button
              key={s.tabName}
              type="button"
              onClick={() => setSelectedTab(s.tabName)}
              className={`px-3.5 py-2.5 text-sm font-mono font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-[#1E3A5F] text-[#1E3A5F]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.tabName}{' '}
              <span className="text-xs font-sans text-slate-400">({data[s.tabName].length})</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Table className="w-4 h-4 text-[#1E3A5F]" />
              <h2 className="font-mono text-base font-semibold text-slate-900">{schema.tabName}</h2>
              <span className="text-xs text-slate-500">· {schema.columns.length} columns</span>
            </div>
            <p className="text-sm text-slate-600 mt-1">{schema.purpose}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy(schema.tabName, getHeadersTSV(schema.tabName), `${schema.tabName} Row 1 headers`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedKey === schema.tabName ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              Copy Row 1 (Paste into A1)
            </button>
            <button
              type="button"
              onClick={() => handleDownloadCsv(schema.tabName)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Column Definition Matrix */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="py-2.5 px-5 w-16">Col</th>
                <th className="py-2.5 px-4">Exact Row 1 Header</th>
                <th className="py-2.5 px-4">Example Value</th>
                <th className="py-2.5 px-5">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schema.columns.map((col, idx) => (
                <tr key={col.name} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-5 font-mono text-xs text-slate-400">
                    {String.fromCharCode(65 + idx)}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900">
                    {col.name}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-600">{col.example}</td>
                  <td className="py-2.5 px-5 text-xs text-slate-600">{col.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Preview Spreadsheet Rows */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display font-semibold text-slate-900">
            Live Preview Data in <span className="font-mono text-sm">{schema.tabName}</span>
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">{liveRows.length} row(s) synced</span>
        </div>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead className="bg-[#1E3A5F] text-white text-left font-mono">
              <tr>
                <th className="py-2 px-3 border-r border-white/15 w-10 text-center">#</th>
                {schema.columns.map((col) => (
                  <th key={col.name} className="py-2 px-3 border-r border-white/15 whitespace-nowrap">
                    {col.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {liveRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={schema.columns.length + 1}
                    className="py-6 text-center font-sans text-slate-500"
                  >
                    No rows yet. Add records from the Admin Panel to see them populate here.
                  </td>
                </tr>
              ) : (
                liveRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 border-r border-slate-100 text-center text-slate-400 tabular-nums">
                      {rIdx + 2}
                    </td>
                    {schema.columns.map((col) => (
                      <td
                        key={col.name}
                        className="py-2 px-3 border-r border-slate-100 text-slate-700 whitespace-nowrap max-w-[240px] truncate"
                      >
                        {String(row[col.name] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
