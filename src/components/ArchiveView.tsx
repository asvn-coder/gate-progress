import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Upload, X } from 'lucide-react';
import type { GateMeta, PaperDataset, PaperMeta } from '../types';

interface ArchiveViewProps {
  meta: GateMeta;
  primaryPaper: PaperMeta;
  dataset: PaperDataset;
}

export function ArchiveView({ meta, primaryPaper, dataset }: ArchiveViewProps) {
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [localPdfName, setLocalPdfName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    };
  }, [localPdfUrl]);

  const handleSelectPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    setLocalPdfUrl(URL.createObjectURL(file));
    setLocalPdfName(file.name);
    e.target.value = '';
  };

  const clearPdf = () => {
    if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    setLocalPdfUrl(null);
    setLocalPdfName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Last 15 Years Papers Archive ({primaryPaper.code})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Range: {primaryPaper.archiveRange} · Zero bloated PDFs bundled — open your own downloaded PDFs offline below.
          </p>
        </div>

        <a
          href={meta.officialWebsite}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          Official IIT Madras Portal
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Offline Local PDF Reader */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Offline Local PDF Reader
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick any downloaded GATE PYQ PDF from your device to read right inside the app without uploading anywhere.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleSelectPdf}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Open PDF File
            </button>
            {localPdfUrl && (
              <button
                type="button"
                onClick={clearPdf}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close local PDF"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            )}
          </div>
        </div>

        {localPdfUrl ? (
          <div className="space-y-2">
            <p className="text-xs font-mono text-slate-600 dark:text-slate-400 truncate">
              Viewing: {localPdfName}
            </p>
            <iframe
              src={localPdfUrl}
              title={`Local PDF preview: ${localPdfName}`}
              className="w-full h-[540px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
            No PDF selected yet. Choose a file from your phone or laptop to preview offline.
          </div>
        )}
      </section>

      {/* CS 17-PDF Archive Inventory OR Dynamic Template for Other 29 Branches */}
      {dataset.archiveInventory && dataset.archiveInventory.length > 0 ? (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                CS Archival Inventory (2010–2026)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {dataset.verification.totalPdfs} PDFs audited · {dataset.verification.totalPages} pages · {dataset.verification.totalSizeMb} MB · {dataset.verification.uniqueQuestions.toLocaleString()} unique questions · Denominator = {dataset.verification.denominatorSets} sets
              </p>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Official splits: GA 15 + Maths 13 + Core 72
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Year</th>
                  <th className="py-2.5 pr-4 font-medium">Sets Counted</th>
                  <th className="py-2.5 pr-4 font-medium">Extraction Mode</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium">Audit Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dataset.archiveInventory.map((row) => (
                  <tr
                    key={row.year}
                    className={row.status === 'Missing' ? 'bg-slate-50/70 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400' : ''}
                  >
                    <td className="py-2.5 pr-4 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {row.year}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums">{row.sets}</td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{row.extractionMode}</td>
                    <td className="py-2.5 pr-4 whitespace-nowrap font-medium">
                      <span
                        className={
                          row.status === 'Audited'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-400">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Strict Data Honesty Note: Individual per-PDF page counts are not supplied in the summary audit, so only the verified aggregate (680 pages, 19.8 MB, 13 text PDFs + 4 scanned visual audits) is reported without invented estimates.
          </p>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {primaryPaper.code} Archive Slot
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Available window: <strong>{primaryPaper.archiveRange}</strong>.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {primaryPaper.isNew2027
              ? 'Robotics & Automation (RA) is a brand-new GATE 2027 paper, so no prior historical question papers exist yet. Refer to the official IIT Madras sample paper and syllabus PDF.'
              : `No audited archival PDF inventory has been loaded for ${primaryPaper.code} yet. Download official question papers from the IIT Madras portal and use the local offline PDF reader above, or upload a custom JSON audit in the Blueprint tab.`}
          </p>
          <div className="pt-2 text-xs text-slate-600 dark:text-slate-400">
            Official Mark Split: <strong className="text-slate-900 dark:text-slate-100">{primaryPaper.markSplit.label}</strong>
          </div>
        </section>
      )}
    </div>
  );
}
