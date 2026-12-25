import { Check, Code2, Copy, Database, KeyRound, RefreshCw, Table2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';
import { formatBytes } from '../lib/format';

export default function DatabasePage() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [selectedTable, setSelectedTable] = useState('tracks');
  const [tableData, setTableData] = useState(null);
  const [tab, setTab] = useState('data');
  const [copied, setCopied] = useState(false);

  const loadOverview = () => {
    api
      .dbOverview()
      .then((res) => setOverview(res))
      .catch(() => {});
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!selectedTable) return;
    api
      .dbTable(selectedTable)
      .then((res) => setTableData(res))
      .catch(() => {});
  }, [selectedTable]);

  const copySchema = async () => {
    if (!overview?.schema_sql) return;
    await navigator.clipboard.writeText(overview.schema_sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!overview) {
    return <div className="p-6 text-sm text-neutral-400">{t('loadingDb')}</div>;
  }

  const totalRows = overview.tables.reduce((acc, tbl) => acc + tbl.row_count, 0);
  const activeTableMeta = overview.tables.find((tbl) => tbl.name === selectedTable);

  return (
    <div className="space-y-6 px-6 pb-12 pt-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-accent/15 px-3 py-1 text-xs font-bold text-accent">
            <Database className="h-3.5 w-3.5" />
            {overview.engine}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {t('dbExplorer')}
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            {t('dbFileLabel')}: <code className="text-neutral-200">{overview.db_path}</code>
          </p>
        </div>
        <button
          onClick={() => {
            loadOverview();
            if (selectedTable) api.dbTable(selectedTable).then(setTableData).catch(() => {});
          }}
          className="flex items-center gap-1.5 rounded-full bg-obsidian-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-obsidian-650"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t('refreshLive')}
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/5 bg-obsidian-800 p-4">
          <p className="text-xs font-semibold text-neutral-400">{t('totalTables')}</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{overview.table_count}</p>
        </div>
        <div className="rounded-xl border border-white/5 bg-obsidian-800 p-4">
          <p className="text-xs font-semibold text-neutral-400">{t('totalRows')}</p>
          <p className="mt-1 text-2xl font-extrabold text-accent">{totalRows}</p>
        </div>
        <div className="rounded-xl border border-white/5 bg-obsidian-800 p-4">
          <p className="text-xs font-semibold text-neutral-400">{t('sqliteSize')}</p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {formatBytes(overview.file_size_bytes)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setTab('data')}
          className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === 'data' ? 'bg-white text-black' : 'bg-obsidian-750 text-neutral-300 hover:text-white'
          }`}
        >
          <Table2 className="h-3.5 w-3.5" />
          {t('tabBrowseTables')}
        </button>
        <button
          onClick={() => setTab('schema')}
          className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === 'schema'
              ? 'bg-white text-black'
              : 'bg-obsidian-750 text-neutral-300 hover:text-white'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          schema.sql
        </button>
      </div>

      {tab === 'data' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
          <div className="flex flex-col gap-1 rounded-xl border border-white/5 bg-obsidian-800 p-2">
            {overview.tables.map((tbl) => (
              <button
                key={tbl.name}
                onClick={() => setSelectedTable(tbl.name)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                  selectedTable === tbl.name
                    ? 'bg-accent/20 text-accent'
                    : 'text-neutral-300 hover:bg-obsidian-700 hover:text-white'
                }`}
              >
                <span className="truncate">{tbl.name}</span>
                <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] tabular-nums">
                  {tbl.row_count}
                </span>
              </button>
            ))}
          </div>

          <div className="min-w-0 space-y-4 rounded-xl border border-white/5 bg-obsidian-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-white">{selectedTable}</h2>
              <span className="text-xs text-neutral-400">
                {t('rowsShown', { count: tableData?.rows?.length || 0 })}
              </span>
            </div>

            {activeTableMeta && (
              <div className="flex flex-wrap gap-1.5">
                {activeTableMeta.columns.map((col) => (
                  <span
                    key={col.name}
                    className="inline-flex items-center gap-1 rounded-md border border-white/5 bg-obsidian-900 px-2 py-1 font-mono text-[11px] text-neutral-300"
                  >
                    {col.pk && <KeyRound className="h-3 w-3 text-amber-400" />}
                    <span className="font-semibold text-white">{col.name}</span>
                    <span className="text-neutral-500">{col.type || 'ANY'}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-white/5 bg-obsidian-900">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-obsidian-750 text-[11px] uppercase tracking-wider text-neutral-400">
                  <tr>
                    {(tableData?.columns || []).map((col) => (
                      <th key={col} className="whitespace-nowrap px-3 py-2.5 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(tableData?.rows || []).map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-white/[0.03]">
                      {(tableData?.columns || []).map((col) => {
                        const val = row[col];
                        const display =
                          val === null || val === undefined
                            ? 'NULL'
                            : String(val).length > 52
                            ? `${String(val).slice(0, 52)}...`
                            : String(val);
                        return (
                          <td
                            key={col}
                            className={`whitespace-nowrap px-3 py-2 font-mono ${
                              val === null ? 'italic text-neutral-600' : 'text-neutral-200'
                            }`}
                          >
                            {display}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {tableData?.rows?.length === 0 && (
                    <tr>
                      <td
                        colSpan={Math.max(1, tableData?.columns?.length || 1)}
                        className="px-3 py-8 text-center text-neutral-500"
                      >
                        {t('emptyTable')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/5 bg-obsidian-900">
          <div className="flex items-center justify-between border-b border-white/10 bg-obsidian-800 px-4 py-2.5">
            <span className="font-mono text-xs font-semibold text-neutral-300">
              database/schema.sql
            </span>
            <button
              onClick={copySchema}
              className="flex items-center gap-1.5 rounded-full bg-obsidian-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-obsidian-650"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t('copiedSql') : t('copySql')}
            </button>
          </div>
          <pre className="max-h-[540px] overflow-auto p-4 font-mono text-xs leading-relaxed text-emerald-200/90">
            {overview.schema_sql}
          </pre>
        </div>
      )}
    </div>
  );
}
