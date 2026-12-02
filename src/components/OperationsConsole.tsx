import React from 'react';
import { Terminal } from 'lucide-react';
import { LogEntry } from '../types/medimo';

interface OperationsConsoleProps {
  logs: LogEntry[];
}

export const OperationsConsole: React.FC<OperationsConsoleProps> = ({ logs }) => {
  return (
    <section aria-label="Live Operations Console" className="mx-auto max-w-[1440px] px-4 pb-6 pt-4 sm:px-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#040813] p-3.5">
        <div className="mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-300">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            <span>LIVE OPERATIONS CONSOLE</span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            {logs.length} event{logs.length === 1 ? '' : 's'} logged
          </span>
        </div>

        <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 font-mono text-xs">
          {logs.map((entry) => {
            const colorClass =
              entry.type === 'critical'
                ? 'text-rose-400'
                : entry.type === 'warning'
                  ? 'text-amber-300'
                  : entry.type === 'success'
                    ? 'text-emerald-400'
                    : 'text-slate-300';

            return (
              <div key={entry.id} className={`flex items-start gap-2 leading-relaxed ${colorClass}`}>
                <span className="shrink-0 tabular-nums text-slate-500">[{entry.timestamp}]</span>
                <span className="break-words">{entry.message}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
