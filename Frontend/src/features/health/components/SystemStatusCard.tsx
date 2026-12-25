'use client';

import { Activity, Database, RefreshCw, Server } from 'lucide-react';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/lib/cn';
import { useHealthStatus } from '../hooks/useHealthStatus';

export function SystemStatusCard() {
  const { data, error, isLoading, refresh } = useHealthStatus();

  const apiUp = Boolean(data?.services.api === 'up');
  const dbUp = Boolean(data?.services.database.status === 'up');

  return (
    <Card className="w-full max-w-2xl">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              System Health
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live connectivity between Next.js, Express API, and MySQL
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <Server className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Express API</p>
              <p className="text-xs text-slate-500">
                {data ? `Uptime ${data.uptimeSeconds}s` : 'Port 5000'}
              </p>
            </div>
          </div>
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium',
              isLoading
                ? 'bg-slate-200 text-slate-600'
                : apiUp
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
            )}
          >
            {isLoading ? 'Checking' : apiUp ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <Database className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">MySQL Pool</p>
              <p className="text-xs text-slate-500">
                {data?.services.database.latencyMs !== null && data?.services.database.latencyMs !== undefined
                  ? `${data.services.database.latencyMs} ms`
                  : 'mysql2/promise'}
              </p>
            </div>
          </div>
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium',
              isLoading
                ? 'bg-slate-200 text-slate-600'
                : dbUp
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
            )}
          >
            {isLoading ? 'Checking' : dbUp ? 'Connected' : 'Unavailable'}
          </span>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}. Make sure the Express server is running on port 5000.
        </p>
      )}

      {!error && data && !dbUp && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          Backend is online, but MySQL could not be reached
          {data.services.database.message ? `: ${data.services.database.message}` : '.'} Update
          Backend/.env and run npm run db:migrate.
        </p>
      )}
    </Card>
  );
}
