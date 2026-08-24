import React, { useState, useEffect, useRef } from 'react';
import { 
  Database, 
  UploadCloud, 
  FileText, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  Download, 
  Terminal, 
  ShieldCheck, 
  Layers, 
  Table, 
  Code2, 
  Sparkles, 
  Trash2, 
  Check, 
  Copy, 
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Server,
  Activity
} from 'lucide-react';

interface StatementResult {
  index: number;
  statementSnippet: string;
  commandType: string;
  durationMs: number;
  rowCount: number;
  status: 'success' | 'error';
  errorMessage?: string;
}

interface MigrationResponse {
  success: boolean;
  isDryRun: boolean;
  summary?: string;
  error?: string;
  totalStatements: number;
  executedCount: number;
  successCount?: number;
  errorCount?: number;
  totalDurationMs?: number;
  affectedTables?: string[];
  results?: StatementResult[];
}

interface DbTableInfo {
  name: string;
  rowCount: number;
  columns: { name: string; type: string; nullable: boolean }[];
}

interface DbStatusResponse {
  engine: string;
  database: string;
  version: string;
  size: string;
  tablesCount: number;
  tables: DbTableInfo[];
  timestamp: string;
}

interface DatabaseMigrationPanelProps {
  onRefreshData: () => void;
}

// SQL Preset Templates
const PRESET_TEMPLATES = [
  {
    id: 'sample_seed',
    title: 'Template: Skema Sahabat Jariyah & Data Awal (Idempotent)',
    description: 'Membuat tabel lengkap (campaigns, donations, disbursements, prayers, app_settings) dan menyisipkan data default jika belum ada.',
    sql: `-- ==========================================================
-- Skema Database Sahabat Jariyah (Cloud SQL PostgreSQL)
-- ==========================================================

CREATE TABLE IF NOT EXISTS "app_settings" (
  "key" text PRIMARY KEY NOT NULL,
  "value" jsonb NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "campaigns" (
  "id" text PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "category" text NOT NULL,
  "short_desc" text NOT NULL,
  "story_html" text NOT NULL,
  "target_amount" numeric(15, 2) NOT NULL,
  "collected_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
  "donor_count" integer DEFAULT 0 NOT NULL,
  "days_left" integer DEFAULT 30 NOT NULL,
  "end_date" text NOT NULL,
  "image_url" text NOT NULL,
  "gallery_images" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "organizer" jsonb NOT NULL,
  "is_verified" boolean DEFAULT true NOT NULL,
  "is_featured" boolean DEFAULT false NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "location" text DEFAULT 'Indonesia' NOT NULL,
  "updates" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "donations" (
  "id" text PRIMARY KEY NOT NULL,
  "invoice_code" text NOT NULL UNIQUE,
  "campaign_id" text NOT NULL,
  "campaign_title" text NOT NULL,
  "donor_name" text NOT NULL,
  "donor_email" text NOT NULL,
  "donor_phone" text DEFAULT '' NOT NULL,
  "is_anonymous" boolean DEFAULT false NOT NULL,
  "amount" numeric(15, 2) NOT NULL,
  "unique_code" integer DEFAULT 0 NOT NULL,
  "total_amount" numeric(15, 2) NOT NULL,
  "payment_method" text NOT NULL,
  "payment_channel_id" text NOT NULL,
  "payment_channel_name" text NOT NULL,
  "payment_status" text DEFAULT 'pending' NOT NULL,
  "doa" text,
  "payment_details" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "paid_at" timestamp
);

CREATE TABLE IF NOT EXISTS "disbursements" (
  "id" text PRIMARY KEY NOT NULL,
  "receipt_number" text NOT NULL,
  "campaign_id" text NOT NULL,
  "campaign_title" text NOT NULL,
  "category" text NOT NULL,
  "title" text NOT NULL,
  "amount" numeric(15, 2) NOT NULL,
  "date" text NOT NULL,
  "recipient" text NOT NULL,
  "location" text NOT NULL,
  "description" text NOT NULL,
  "proof_images" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "status" text DEFAULT 'verified' NOT NULL,
  "verified_by" text DEFAULT 'Admin Yayasan' NOT NULL,
  "audit_notes" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "prayers" (
  "id" text PRIMARY KEY NOT NULL,
  "donation_id" text NOT NULL,
  "donor_name" text NOT NULL,
  "campaign_title" text NOT NULL,
  "amount" numeric(15, 2) NOT NULL,
  "doa" text NOT NULL,
  "likes_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);`
  },
  {
    id: 'custom_index',
    title: 'Template: Tambah Index Performa PostgreSQL',
    description: 'Menambahkan B-tree index pada kolom pencarian dan filter transaksi agar query ribuan data lebih cepat.',
    sql: `-- Index performa query pencarian dan laporan
CREATE INDEX IF NOT EXISTS idx_donations_campaign_id ON "donations" ("campaign_id");
CREATE INDEX IF NOT EXISTS idx_donations_payment_status ON "donations" ("payment_status");
CREATE INDEX IF NOT EXISTS idx_donations_created_at ON "donations" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_category ON "campaigns" ("category");
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON "campaigns" ("status");
CREATE INDEX IF NOT EXISTS idx_disbursements_date ON "disbursements" ("date" DESC);`
  },
  {
    id: 'reset_tables',
    title: 'Template: Bersihkan Data (TRUNCATE Semua Tabel)',
    description: 'Mengosongkan semua data transaksi dan program (gunakan dengan sangat hati-hati).',
    sql: `-- Kosongkan isi data tabel relasional (Struktur tabel tetap aman)
TRUNCATE TABLE "prayers", "donations", "disbursements" CASCADE;`
  }
];

export const DatabaseMigrationPanel: React.FC<DatabaseMigrationPanelProps> = ({ onRefreshData }) => {
  // DB Status State
  const [dbStatus, setDbStatus] = useState<DbStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [statusLatencyMs, setStatusLatencyMs] = useState<number | null>(null);
  const [selectedTable, setSelectedTable] = useState<DbTableInfo | null>(null);

  // SQL Input State
  const [sqlContent, setSqlContent] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSizeKb, setFileSizeKb] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Execution Options & State
  const [migrationMode, setMigrationMode] = useState<'execute' | 'dry_run'>('dry_run');
  const [rollbackOnError, setRollbackOnError] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResponse | null>(null);
  const [filterResultStatus, setFilterResultStatus] = useState<'all' | 'success' | 'error'>('all');

  // UI helpers
  const [copiedSql, setCopiedSql] = useState(false);
  const [isDownloadingDump, setIsDownloadingDump] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fetch Database Live Status
  const fetchDbStatus = async () => {
    setIsLoadingStatus(true);
    const start = performance.now();
    try {
      const res = await fetch('/api/admin/db-status');
      const latency = Math.round(performance.now() - start);
      setStatusLatencyMs(latency);
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
        if (data.tables && data.tables.length > 0 && !selectedTable) {
          setSelectedTable(data.tables[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching DB status:', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchDbStatus();
  }, []);

  // Handle File Upload (.sql or .txt)
  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setFileSizeKb(Math.round((file.size / 1024) * 10) / 10);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string) || '';
      setSqlContent(text);
      setMigrationResult(null);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileChange(file);
    }
  };

  // Run SQL Migration / Dry Run
  const handleRunMigration = async () => {
    if (!sqlContent.trim()) {
      alert('Silakan upload file .sql atau masukkan perintah SQL terlebih dahulu.');
      return;
    }

    setIsExecuting(true);
    setMigrationResult(null);

    try {
      const res = await fetch('/api/admin/migrate-sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sql: sqlContent,
          mode: migrationMode,
          rollbackOnError,
        }),
      });

      const data = await res.json();
      setMigrationResult(data);

      // If live execute succeeded, refresh the DB status and app data
      if (migrationMode === 'execute' && data.success) {
        fetchDbStatus();
        onRefreshData();
      }
    } catch (err: any) {
      setMigrationResult({
        success: false,
        isDryRun: migrationMode === 'dry_run',
        error: err.message || 'Koneksi ke backend server gagal saat mengeksekusi migrasi',
        totalStatements: 0,
        executedCount: 0,
      });
    } finally {
      setIsExecuting(false);
    }
  };

  // Export & Download Live SQL Dump
  const handleDownloadSqlDump = async () => {
    setIsDownloadingDump(true);
    try {
      const res = await fetch('/api/admin/export-sql-dump');
      if (res.ok) {
        const text = await res.text();
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sahabat_jariyah_cloudsql_backup_${new Date().toISOString().slice(0, 10)}.sql`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        alert('Gagal mendownload SQL dump dari server.');
      }
    } catch (err) {
      console.error('Download SQL dump error:', err);
      alert('Terjadi kesalahan saat mengunduh SQL dump.');
    } finally {
      setIsDownloadingDump(false);
    }
  };

  // Copy SQL script to clipboard
  const handleCopySql = () => {
    if (!sqlContent) return;
    navigator.clipboard.writeText(sqlContent);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  // Count statements & commands in current SQL text
  const sqlLinesCount = sqlContent ? sqlContent.split('\n').length : 0;
  const estimatedStatements = sqlContent ? (sqlContent.match(/;/g) || []).length : 0;

  return (
    <div className="space-y-6">
      {/* 1. CLOUD SQL INSTANCE HEADER & LIVE CONNECTION STATUS */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-950 to-stone-900 text-white p-5 sm:p-6 rounded-3xl border border-emerald-800 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                CLOUDSQL POSTGRESQL AKTIF
              </span>
              <span className="bg-white/10 text-emerald-100 text-[11px] font-mono px-2 py-0.5 rounded-md">
                Region: asia-southeast1 (Jakarta)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <Database className="w-6 h-6 text-emerald-400" />
              Migrasi Database & Eksekusi SQL Dump
            </h2>
            <p className="text-xs text-emerald-200/90 max-w-2xl leading-relaxed">
              Upload file SQL dump (.sql) untuk memigrasikan struktur tabel, data donasi, dan pengaturan ke database relasional Cloud SQL PostgreSQL baru secara aman.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={fetchDbStatus}
              disabled={isLoadingStatus}
              className="py-2 px-3.5 bg-emerald-800/80 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold border border-emerald-600/60 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`} />
              <span>{statusLatencyMs ? `${statusLatencyMs} ms` : 'Cek Status DB'}</span>
            </button>

            <button
              onClick={handleDownloadSqlDump}
              disabled={isDownloadingDump}
              className="py-2 px-4 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className={`w-4 h-4 ${isDownloadingDump ? 'animate-bounce' : ''}`} />
              <span>Export Live SQL Dump (.sql)</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-emerald-800/60 text-xs">
          <div className="bg-emerald-950/60 p-3 rounded-2xl border border-emerald-800/50">
            <span className="text-[10px] uppercase font-bold text-emerald-400 block">Database Name</span>
            <span className="font-mono font-bold text-white text-sm truncate block">
              {dbStatus?.database || 'postgres'}
            </span>
          </div>
          <div className="bg-emerald-950/60 p-3 rounded-2xl border border-emerald-800/50">
            <span className="text-[10px] uppercase font-bold text-emerald-400 block">Total Tabel Relasional</span>
            <span className="font-mono font-bold text-white text-sm">
              {dbStatus?.tablesCount ?? 6} Tabel
            </span>
          </div>
          <div className="bg-emerald-950/60 p-3 rounded-2xl border border-emerald-800/50">
            <span className="text-[10px] uppercase font-bold text-emerald-400 block">Ukuran Database (Disk)</span>
            <span className="font-mono font-bold text-white text-sm">
              {dbStatus?.size || '7.8 MB'}
            </span>
          </div>
          <div className="bg-emerald-950/60 p-3 rounded-2xl border border-emerald-800/50">
            <span className="text-[10px] uppercase font-bold text-emerald-400 block">Protokol Keamanan</span>
            <span className="font-mono font-bold text-emerald-300 text-sm flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Role Auth & SSL
            </span>
          </div>
        </div>
      </div>

      {/* 2. TABLE EXPLORER CARDS */}
      {dbStatus && dbStatus.tables && dbStatus.tables.length > 0 && (
        <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Table className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-extrabold text-stone-900">
                Struktur Tabel Live di Cloud SQL
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-mono">
              Klik tabel untuk melihat daftar kolom
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {dbStatus.tables.map((tbl) => {
              const isSelected = selectedTable?.name === tbl.name;
              return (
                <button
                  key={tbl.name}
                  onClick={() => setSelectedTable(tbl)}
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-600 shadow-xs'
                      : 'bg-stone-50 hover:bg-stone-100 border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-stone-900 truncate">
                      {tbl.name}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-stone-500">Baris Data:</span>
                    <span className="font-mono font-bold text-emerald-700">{tbl.rowCount}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Table Columns Schema Breakdown */}
          {selectedTable && (
            <div className="mt-3 p-3.5 bg-stone-50 rounded-2xl border border-stone-200 text-xs">
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-stone-200">
                <span className="font-bold text-stone-800 font-mono">
                  Skema Kolom: <strong className="text-emerald-800">{selectedTable.name}</strong> ({selectedTable.columns.length} kolom)
                </span>
                <span className="text-stone-500 text-[11px]">Total Record: {selectedTable.rowCount} data</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {selectedTable.columns.map((col) => (
                  <div key={col.name} className="bg-white p-2 rounded-xl border border-stone-200 font-mono text-[11px]">
                    <div className="font-bold text-stone-900 truncate">{col.name}</div>
                    <div className="flex items-center justify-between text-stone-500 text-[10px] mt-0.5">
                      <span className="text-emerald-700 font-semibold">{col.type}</span>
                      <span>{col.nullable ? 'NULL' : 'NOT NULL'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. SQL DUMP UPLOADER & PRESET TEMPLATES */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-stone-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-emerald-700" />
              Upload File SQL Dump atau Masukkan Script SQL
            </h3>
            <p className="text-xs text-stone-500">
              Mendukung file dump standard PostgreSQL (.sql / .txt) berisi perintah DDL (CREATE/ALTER) dan DML (INSERT/UPDATE).
            </p>
          </div>

          {/* Preset Buttons */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500 font-semibold">Pilih Template:</span>
            <div className="relative group">
              <select
                onChange={(e) => {
                  const found = PRESET_TEMPLATES.find((t) => t.id === e.target.value);
                  if (found) {
                    setSqlContent(found.sql);
                    setFileName(`template_${found.id}.sql`);
                    setFileSizeKb(Math.round((found.sql.length / 1024) * 10) / 10);
                    setMigrationResult(null);
                  }
                }}
                className="py-1.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl border border-stone-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
                defaultValue=""
              >
                <option value="" disabled>-- Muat Template SQL --</option>
                {PRESET_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-6 text-center transition-all cursor-pointer ${
            isDragOver
              ? 'border-emerald-500 bg-emerald-50/50'
              : 'border-stone-300 hover:border-emerald-400 bg-stone-50/50 hover:bg-stone-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".sql,.txt"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="hidden"
          />

          <div className="max-w-md mx-auto space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-800">
                Tarik & Lepaskan file <span className="text-emerald-700">.sql</span> ke sini, atau <span className="text-emerald-700 underline">Pilih File</span>
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Format file didukung: Standard PostgreSQL DDL/DML dump (.sql, .txt)
              </p>
            </div>

            {fileName && (
              <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-xl text-xs font-mono font-bold mt-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <span>{fileName}</span>
                <span className="text-emerald-700 font-normal">({fileSizeKb} KB)</span>
              </div>
            )}
          </div>
        </div>

        {/* SQL Script Editor & Preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-emerald-700" />
                Isi Script SQL ({sqlLinesCount} baris, ~{estimatedStatements} statement)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySql}
                disabled={!sqlContent}
                className="py-1 px-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold rounded-lg border border-stone-300 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {copiedSql ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSql ? 'Tersalin' : 'Salin SQL'}</span>
              </button>

              <button
                onClick={() => {
                  setSqlContent('');
                  setFileName(null);
                  setFileSizeKb(null);
                  setMigrationResult(null);
                }}
                disabled={!sqlContent}
                className="py-1 px-2.5 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold rounded-lg border border-red-200 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                <span>Bersihkan</span>
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-stone-700 shadow-inner bg-stone-950">
            <textarea
              value={sqlContent}
              onChange={(e) => setSqlContent(e.target.value)}
              placeholder="-- Tempelkan isi script SQL dump di sini atau pilih file .sql di atas..."
              rows={10}
              className="w-full bg-stone-950 text-emerald-400 font-mono text-xs p-4 focus:outline-none resize-y selection:bg-emerald-800 selection:text-white leading-relaxed"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Execution Controls & Safety Check */}
        <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
                <input
                  type="radio"
                  name="migrationMode"
                  value="dry_run"
                  checked={migrationMode === 'dry_run'}
                  onChange={() => setMigrationMode('dry_run')}
                  className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Mode Dry-Run (Validasi Sintaks & Uji Transaksi - Aman)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
                <input
                  type="radio"
                  name="migrationMode"
                  value="execute"
                  checked={migrationMode === 'execute'}
                  onChange={() => setMigrationMode('execute')}
                  className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-emerald-950">Mode Eksekusi Migrasi (Tulis ke Cloud SQL)</span>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
              <input
                type="checkbox"
                checked={rollbackOnError}
                onChange={(e) => setRollbackOnError(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500"
              />
              <span>Rollback otomatis jika terjadi error pada salah satu statement (Atomic Safe Transaction)</span>
            </label>
          </div>

          <button
            onClick={handleRunMigration}
            disabled={isExecuting || !sqlContent.trim()}
            className={`py-3 px-6 rounded-2xl text-xs font-extrabold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
              migrationMode === 'dry_run'
                ? 'bg-stone-800 hover:bg-stone-900 text-white'
                : 'bg-emerald-700 hover:bg-emerald-600 text-white'
            }`}
          >
            {isExecuting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Mengeksekusi SQL...</span>
              </>
            ) : migrationMode === 'dry_run' ? (
              <>
                <Play className="w-4 h-4 text-amber-400" />
                <span>Jalankan Uji Coba (Dry-Run)</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Eksekusi Migrasi Sekarang</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4. REAL-TIME MIGRATION EXECUTION LOGS & TERMINAL */}
      {migrationResult && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-extrabold text-stone-900">
                Hasil Eksekusi Migrasi Database
              </h3>
            </div>

            {migrationResult.success ? (
              <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-900 font-bold px-3 py-1 rounded-full text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {migrationResult.isDryRun ? 'Dry-Run Sukses (Validasi Lulus)' : 'Migrasi Berhasil'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-900 font-bold px-3 py-1 rounded-full text-xs">
                <XCircle className="w-4 h-4 text-red-600" />
                Eksekusi Gagal (Rollback Dilakukan)
              </span>
            )}
          </div>

          {/* Summary Box */}
          <div className={`p-4 rounded-2xl text-xs font-semibold ${
            migrationResult.success ? 'bg-emerald-50 text-emerald-950 border border-emerald-200' : 'bg-red-50 text-red-950 border border-red-200'
          }`}>
            <p className="font-bold text-sm">
              {migrationResult.summary || migrationResult.error}
            </p>
            {migrationResult.error && (
              <p className="mt-1 text-red-800 font-mono">
                Error Details: {migrationResult.error}
              </p>
            )}
          </div>

          {/* Stat metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <span className="text-stone-500 block text-[10px] uppercase font-bold">Total Statement</span>
              <span className="font-mono font-bold text-stone-900 text-sm">
                {migrationResult.totalStatements}
              </span>
            </div>
            <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200">
              <span className="text-emerald-700 block text-[10px] uppercase font-bold">Berhasil</span>
              <span className="font-mono font-bold text-emerald-800 text-sm">
                {migrationResult.successCount || 0}
              </span>
            </div>
            <div className="bg-red-50 p-3 rounded-2xl border border-red-200">
              <span className="text-red-700 block text-[10px] uppercase font-bold">Gagal / Error</span>
              <span className="font-mono font-bold text-red-800 text-sm">
                {migrationResult.errorCount || 0}
              </span>
            </div>
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <span className="text-stone-500 block text-[10px] uppercase font-bold">Waktu Eksekusi</span>
              <span className="font-mono font-bold text-stone-900 text-sm">
                {migrationResult.totalDurationMs || 0} ms
              </span>
            </div>
          </div>

          {/* Statement Results Detailed List */}
          {migrationResult.results && migrationResult.results.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs pt-2">
                <span className="font-bold text-stone-800">
                  Rincian Log Per Statement ({migrationResult.results.length}):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setFilterResultStatus('all')}
                    className={`py-0.5 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                      filterResultStatus === 'all' ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    Semua ({migrationResult.results.length})
                  </button>
                  <button
                    onClick={() => setFilterResultStatus('success')}
                    className={`py-0.5 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                      filterResultStatus === 'success' ? 'bg-emerald-700 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    Berhasil ({migrationResult.results.filter(r => r.status === 'success').length})
                  </button>
                  <button
                    onClick={() => setFilterResultStatus('error')}
                    className={`py-0.5 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                      filterResultStatus === 'error' ? 'bg-red-700 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    Error ({migrationResult.results.filter(r => r.status === 'error').length})
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
                {migrationResult.results
                  .filter(r => filterResultStatus === 'all' || r.status === filterResultStatus)
                  .map((res) => (
                    <div
                      key={res.index}
                      className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        res.status === 'success'
                          ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                          : 'bg-red-50 border-red-300 text-red-950'
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                          res.status === 'success' ? 'bg-emerald-200 text-emerald-900' : 'bg-red-200 text-red-900'
                        }`}>
                          {res.index}
                        </span>
                        <span className="bg-stone-800 text-white px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
                          {res.commandType}
                        </span>
                        <span className="truncate text-stone-800 text-[11px]">
                          {res.statementSnippet}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[10px] shrink-0 font-bold self-end sm:self-center">
                        {res.rowCount > 0 && (
                          <span className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            +{res.rowCount} baris
                          </span>
                        )}
                        <span className="text-stone-500">
                          {res.durationMs}ms
                        </span>
                        {res.status === 'success' ? (
                          <span className="text-emerald-700 flex items-center gap-0.5">
                            <Check className="w-3.5 h-3.5" /> OK
                          </span>
                        ) : (
                          <span className="text-red-700 flex items-center gap-0.5">
                            <XCircle className="w-3.5 h-3.5" /> GAGAL
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
