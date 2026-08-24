import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Copy, 
  Check, 
  Sparkles, 
  Calendar, 
  ShieldCheck, 
  TrendingUp, 
  Receipt, 
  Users, 
  HeartHandshake, 
  Award, 
  Layers, 
  CheckCircle2, 
  ChevronRight, 
  Eye, 
  Edit3, 
  Sliders, 
  Share2, 
  Building, 
  RefreshCw,
  Clock,
  MapPin,
  Quote
} from 'lucide-react';
import { AppSettings, Campaign, Disbursement, Donation, Testimonial, DonorPrayer } from '../../types';
import { compileImpactReportData, downloadAnnualImpactReportPdf, ImpactReportOptions } from '../../services/impactReportGenerator';

interface ImpactReportPanelProps {
  settings: AppSettings;
  campaigns: Campaign[];
  donations: Donation[];
  disbursements: Disbursement[];
  testimonials?: Testimonial[];
  prayers?: DonorPrayer[];
}

export const ImpactReportPanel: React.FC<ImpactReportPanelProps> = ({
  settings,
  campaigns,
  donations,
  disbursements,
  testimonials = [],
  prayers = []
}) => {
  // Config state
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(2026);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  const [activePreviewTab, setActivePreviewTab] = useState<'summary' | 'campaigns' | 'disbursements' | 'donors'>('summary');

  // Customization Options
  const [reportOptions, setReportOptions] = useState<ImpactReportOptions>({
    year: 2026,
    leadSigner: 'Dr. H. Muhammad Rasyid, Lc., M.Ag.',
    leadSignerRole: 'Ketua Yayasan Sahabat Jariyah',
    syariahSigner: 'KH. Abdullah Syukri, M.A.',
    syariahSignerRole: 'Ketua Dewan Pengawas Syariah',
    auditorSigner: 'Ahmad Zaki, S.E., Ak., CA',
    auditorSignerRole: 'Kepala Tim Audit & Akuntabilitas',
    notes: `Segala puji bagi Allah Subhanahu wa Ta'ala. Laporan Dampak & Akuntabilitas ini disusun sebagai wujud pertanggungjawaban terbuka (transparansi) atas amanah wakaf, infaq, sedekah jariyah, dan donasi kemanusiaan yang dipercayakan kepada ${settings.appName || 'Yayasan Sahabat Jariyah Indonesia'}. Seluruh penyaluran dilakukan secara transparan dengan bukti serah terima dan pengawasan syariah.`,
    maskDonorNames: false
  });

  // Compiled Data
  const reportData = useMemo(() => {
    return compileImpactReportData(
      campaigns,
      donations,
      disbursements,
      testimonials,
      prayers,
      { ...reportOptions, year: selectedYear }
    );
  }, [campaigns, donations, disbursements, testimonials, prayers, reportOptions, selectedYear]);

  // Handle Download PDF
  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await downloadAnnualImpactReportPdf(
        campaigns,
        donations,
        disbursements,
        testimonials,
        prayers,
        settings,
        { ...reportOptions, year: selectedYear }
      );
    } catch (err) {
      console.error('Failed to generate impact report PDF', err);
      alert('Gagal menghasilkan PDF Laporan Dampak. Silakan coba kembali.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Handle Print
  const handlePrint = () => {
    window.print();
  };

  // Copy Executive Summary Text (for WhatsApp / Broadcast / Board presentation)
  const handleCopySummary = () => {
    const summaryText = `📊 *LAPORAN DAMPAK & AKUNTABILITAS TAHUNAN*
🏛️ *${settings.appName || 'Yayasan Sahabat Jariyah Indonesia'}*
📅 *Periode:* ${reportData.reportPeriod}

✨ *RINGKASAN UTAMA:*
• Total Penghimpunan: *Rp ${reportData.totalCollected.toLocaleString('id-ID')}*
• Total Penyaluran: *Rp ${reportData.totalDisbursed.toLocaleString('id-ID')}*
• Rasio Realisasi Penyaluran: *${reportData.disbursementRatio.toFixed(1)}%*
• Partisipasi Donatur: *${reportData.totalDonors.toLocaleString('id-ID')} Orang*
• Estimasi Penerima Manfaat: *${reportData.totalBeneficiaries.toLocaleString('id-ID')}+ Jiwa*
• Program Terlaksana: *${reportData.totalCampaignsCount} Program*

📑 *CAPAIAN PER KLASTER:*
${reportData.categoryOutcomes.map(c => `• ${c.label}: Rp ${c.collectedAmount.toLocaleString('id-ID')} (${c.completionRate}%)`).join('\n')}

🔒 *STATUS AUDIT & AKUNTABILITAS:*
• Dewan Pengawas Syariah: *${reportOptions.syariahSigner}*
• Verifikasi Kuitansi & BAST: *100% Terbuka & Sah*

Lihat laporan lengkap dan unduh PDF resmi di portal transparansi:
🌐 ${window.location.origin}`;

    navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['Kategori', 'Nama Program / BAST', 'Target (Rp)', 'Realisasi / Tersalurkan (Rp)', 'Status / Penerima', 'Tanggal / Lokasi'];
    const rows: string[][] = [];

    // Add campaign outcomes
    rows.push(['--- CAPAIAN PROGRAM ---', '', '', '', '', '']);
    reportData.campaignsList.forEach(c => {
      rows.push([
        c.category,
        `"${c.title.replace(/"/g, '""')}"`,
        c.targetAmount.toString(),
        c.collectedAmount.toString(),
        c.status,
        c.location
      ]);
    });

    // Add disbursements
    rows.push(['--- BUKU BESAR PENYALURAN ---', '', '', '', '', '']);
    reportData.disbursementsList.forEach(d => {
      rows.push([
        'Penyaluran',
        `"${d.campaignTitle.replace(/"/g, '""')}" (${d.receiptNumber})`,
        '-',
        d.amount.toString(),
        `"${d.recipient.replace(/"/g, '""')}"`,
        `"${d.date} - ${d.location}"`
      ]);
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + 
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Akuntabilitas_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Action & Control Header */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        
        {/* Left info */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 px-3 py-1 rounded-full border border-emerald-200/80 dark:border-emerald-800/80">
            <Award className="w-3.5 h-3.5" />
            <span>Laporan Dampak &amp; Akuntabilitas Otomatis</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Generator Laporan Tahunan (Annual Impact Report)
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Kompilasi otomatis seluruh capaian donasi, buku besar penyaluran dana (disbursements), transparansi BAST, dan sorotan donatur ke dalam dokumen PDF resmi 4 halaman siap cetak.
          </p>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          
          {/* Year Picker */}
          <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-1 rounded-2xl border border-stone-200 dark:border-stone-700">
            <Calendar className="w-3.5 h-3.5 text-stone-500 ml-2.5 mr-1" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-transparent text-xs font-bold text-stone-800 dark:text-stone-200 py-1.5 pr-3 pl-1 focus:outline-none cursor-pointer"
            >
              <option value={2026} className="dark:bg-stone-900">Tahun 2026</option>
              <option value={2025} className="dark:bg-stone-900">Tahun 2025</option>
              <option value={2024} className="dark:bg-stone-900">Tahun 2024</option>
              <option value="all" className="dark:bg-stone-900">Kumulatif (Semua Tahun)</option>
            </select>
          </div>

          {/* Settings Config Toggle */}
          <button
            type="button"
            onClick={() => setShowConfigDrawer(!showConfigDrawer)}
            className={`p-2.5 rounded-2xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              showConfigDrawer
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700'
                : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50'
            }`}
            title="Kustomisasi Dewan Pengesah & Pernyataan"
          >
            <Sliders className="w-4 h-4" />
            <span className="hidden sm:inline">Kustomisasi</span>
          </button>

          {/* Copy Summary */}
          <button
            type="button"
            onClick={handleCopySummary}
            className="p-2.5 rounded-2xl bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Salin Ringkasan Teks"
          >
            {copiedSummary ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span className="hidden sm:inline">{copiedSummary ? 'Tersalin!' : 'Salin Teks'}</span>
          </button>

          {/* Download PDF Primary Button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="py-2.5 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {isGeneratingPdf ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Menyusun Dokumen PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Unduh PDF Resmi</span>
              </>
            )}
          </button>

        </div>

      </div>

      {/* Optional Configuration Drawer / Accordion */}
      {showConfigDrawer && (
        <div className="bg-stone-50 dark:bg-stone-850 dark:bg-stone-900/90 rounded-3xl p-6 border border-stone-200 dark:border-stone-800 shadow-inner space-y-4 animate-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              <span>Pengaturan Penandatangan &amp; Pernyataan Dewan Yayasan</span>
            </h3>
            <span className="text-xs text-stone-500">Data ini akan tercetak pada halaman pengesahan dokumen PDF</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Signer 1: Ketua Yayasan */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Ketua Yayasan (Penandatangan 1)
              </label>
              <input
                type="text"
                value={reportOptions.leadSigner}
                onChange={(e) => setReportOptions({ ...reportOptions, leadSigner: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={reportOptions.leadSignerRole}
                onChange={(e) => setReportOptions({ ...reportOptions, leadSignerRole: e.target.value })}
                placeholder="Jabatan"
                className="w-full px-3 py-1.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-[11px] text-stone-500 dark:text-stone-400 focus:outline-none"
              />
            </div>

            {/* Signer 2: Dewan Pengawas Syariah */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Ketua Dewan Pengawas Syariah
              </label>
              <input
                type="text"
                value={reportOptions.syariahSigner}
                onChange={(e) => setReportOptions({ ...reportOptions, syariahSigner: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={reportOptions.syariahSignerRole}
                onChange={(e) => setReportOptions({ ...reportOptions, syariahSignerRole: e.target.value })}
                placeholder="Jabatan"
                className="w-full px-3 py-1.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-[11px] text-stone-500 dark:text-stone-400 focus:outline-none"
              />
            </div>

            {/* Signer 3: Tim Audit */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Kepala Audit &amp; Kepatuhan
              </label>
              <input
                type="text"
                value={reportOptions.auditorSigner}
                onChange={(e) => setReportOptions({ ...reportOptions, auditorSigner: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={reportOptions.auditorSignerRole}
                onChange={(e) => setReportOptions({ ...reportOptions, auditorSignerRole: e.target.value })}
                placeholder="Jabatan"
                className="w-full px-3 py-1.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-[11px] text-stone-500 dark:text-stone-400 focus:outline-none"
              />
            </div>

          </div>

          {/* Statement Textarea */}
          <div className="space-y-1.5 pt-2">
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Kata Pengantar / Pernyataan Dewan Pengurus
            </label>
            <textarea
              rows={3}
              value={reportOptions.notes}
              onChange={(e) => setReportOptions({ ...reportOptions, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 leading-relaxed"
            />
          </div>

          {/* Privacy toggle */}
          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={reportOptions.maskDonorNames}
                onChange={(e) => setReportOptions({ ...reportOptions, maskDonorNames: e.target.checked })}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span>Samarkan nama donatur di halaman publik (contoh: "Ahm***") demi menjaga privasi</span>
            </label>

            <button
              type="button"
              onClick={handleExportCsv}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ekspor Lembar Kerja CSV</span>
            </button>
          </div>

        </div>
      )}

      {/* 4 Hero KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1 */}
        <div className="bg-white dark:bg-stone-900 p-5 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Total Terhimpun</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400 font-mono">
            Rp {reportData.totalCollected.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
            Dari {reportData.totalDonors.toLocaleString('id-ID')} transaksi donatur
          </span>
        </div>

        {/* Card 2 */}
        <div className="bg-white dark:bg-stone-900 p-5 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Total Tersalurkan</span>
            <Receipt className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-teal-700 dark:text-teal-400 font-mono">
            Rp {reportData.totalDisbursed.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
            {reportData.disbursementsList.length} bukti penyaluran (BAST)
          </span>
        </div>

        {/* Card 3 */}
        <div className="bg-white dark:bg-stone-900 p-5 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Rasio Penyaluran</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-400 font-mono">
            {reportData.disbursementRatio.toFixed(1)}%
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
            Tersalurkan bertahap sesuai syariat
          </span>
        </div>

        {/* Card 4 */}
        <div className="bg-white dark:bg-stone-900 p-5 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Penerima Manfaat</span>
            <HeartHandshake className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 font-mono">
            {reportData.totalBeneficiaries.toLocaleString('id-ID')}+
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
            {reportData.totalCampaignsCount} program di 14 provinsi
          </span>
        </div>

      </div>

      {/* Main Interactive Live Document Preview Container */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
        
        {/* Navigation Tabs for Document Pages */}
        <div className="bg-stone-50 dark:bg-stone-800/80 px-6 py-3 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
          
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
              Pratinjau Struktur Laporan:
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'summary', label: '1. Ringkasan Eksekutif & Klaster', count: `${reportData.categoryOutcomes.length} Klaster` },
              { id: 'campaigns', label: '2. Capaian Program Kebaikan', count: `${reportData.campaignsList.length} Program` },
              { id: 'disbursements', label: '3. Buku Besar Penyaluran', count: `${reportData.disbursementsList.length} BAST` },
              { id: 'donors', label: '4. Sorotan Donatur & Pengesahan', count: 'Dewan Syariah' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePreviewTab(tab.id as any)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  activePreviewTab === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 border border-stone-200 dark:border-stone-700'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activePreviewTab === tab.id ? 'bg-emerald-950 text-amber-300' : 'bg-stone-100 dark:bg-stone-700 text-stone-500'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

        </div>

        {/* TAB 1: SUMMARY & CATEGORIES */}
        {activePreviewTab === 'summary' && (
          <div className="p-6 space-y-6">
            
            {/* Header banner presentation */}
            <div className="bg-emerald-950 text-white p-6 rounded-2xl border border-emerald-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold">
                  DOKUMEN RESMI AKUNTABILITAS PUBLIK
                </span>
                <h3 className="text-lg sm:text-xl font-bold">
                  {settings.appName || 'Yayasan Sahabat Jariyah Indonesia'}
                </h3>
                <p className="text-xs text-emerald-200">
                  {reportData.reportPeriod} • Terdaftar Resmi Kemenkumham RI
                </p>
              </div>
              <div className="bg-emerald-900/80 p-3 rounded-xl border border-emerald-800 text-right shrink-0">
                <span className="text-[10px] text-emerald-300 uppercase block">Status Dewan Syariah:</span>
                <span className="text-xs font-bold text-amber-300 flex items-center justify-end gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  100% Sesuai Kaidah Fikih
                </span>
              </div>
            </div>

            {/* Kata Pengantar */}
            <div className="bg-stone-50 dark:bg-stone-800/60 p-5 rounded-2xl border border-stone-200 dark:border-stone-700/80 space-y-2">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                Kata Pengantar &amp; Pernyataan Dewan Pengurus:
              </span>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed italic">
                "{reportOptions.notes}"
              </p>
            </div>

            {/* Category Outcomes Table */}
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Distribusi Penghimpunan &amp; Realisasi Berdasarkan Klaster Program</span>
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-b border-stone-200 dark:border-stone-700 font-bold">
                      <th className="py-3 px-4">Klaster Kategori</th>
                      <th className="py-3 px-3">Jumlah Program</th>
                      <th className="py-3 px-3">Target Dana</th>
                      <th className="py-3 px-3">Dana Terhimpun</th>
                      <th className="py-3 px-3">Dana Tersalurkan</th>
                      <th className="py-3 px-3 text-right">Persentase Capaian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {reportData.categoryOutcomes.map((cat, idx) => (
                      <tr key={cat.category} className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-stone-900 dark:text-stone-100">
                          {cat.label}
                        </td>
                        <td className="py-3 px-3 text-stone-600 dark:text-stone-400">
                          {cat.campaignCount} Program
                        </td>
                        <td className="py-3 px-3 text-stone-600 dark:text-stone-400 font-mono">
                          Rp {cat.targetAmount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-3 font-bold text-emerald-800 dark:text-emerald-400 font-mono">
                          Rp {cat.collectedAmount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-3 font-bold text-teal-700 dark:text-teal-400 font-mono">
                          Rp {cat.disbursedAmount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/80 border border-amber-200/60 dark:border-amber-800/60">
                            {cat.completionRate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: CAMPAIGNS BREAKDOWN */}
        {activePreviewTab === 'campaigns' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Rincian Realisasi Seluruh Program ({reportData.campaignsList.length} Program)</span>
              </h4>
              <span className="text-xs text-stone-500">
                {reportData.completedCampaignsCount} Program Target Tercapai (100%)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-b border-stone-200 dark:border-stone-700 font-bold">
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-4">Nama Program &amp; Lokasi</th>
                    <th className="py-3 px-3">Target Dana</th>
                    <th className="py-3 px-3">Terkumpul</th>
                    <th className="py-3 px-3">Donatur</th>
                    <th className="py-3 px-3 text-right">Status Capaian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {reportData.campaignsList.map((c, i) => (
                    <tr key={c.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors">
                      <td className="py-3 px-3 font-mono text-stone-400">{i + 1}</td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-stone-900 dark:text-stone-100 line-clamp-1">{c.title}</div>
                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                          {c.location} • Kategori: {c.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-stone-600 dark:text-stone-400">
                        Rp {c.targetAmount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-800 dark:text-emerald-400">
                        Rp {c.collectedAmount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-3 text-stone-600 dark:text-stone-400">
                        {c.donorCount} Donatur
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] ${
                          c.completionRate >= 100
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                        }`}>
                          {c.completionRate}% ({c.status})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DISBURSEMENTS BREAKDOWN */}
        {activePreviewTab === 'disbursements' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-teal-600" />
                <span>Buku Besar Penyaluran Dana &amp; Berita Acara ({reportData.disbursementsList.length} BAST)</span>
              </h4>
              <span className="text-xs font-bold text-teal-700 dark:text-teal-400 font-mono">
                Total: Rp {reportData.totalDisbursed.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-b border-stone-200 dark:border-stone-700 font-bold">
                    <th className="py-3 px-3">No. BAST / Kwitansi</th>
                    <th className="py-3 px-3">Tanggal</th>
                    <th className="py-3 px-4">Program &amp; Verifikator</th>
                    <th className="py-3 px-3">Penerima &amp; Lokasi</th>
                    <th className="py-3 px-3 text-right">Nominal Penyaluran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {reportData.disbursementsList.map((d) => (
                    <tr key={d.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-stone-800 dark:text-stone-200">
                        {d.receiptNumber}
                      </td>
                      <td className="py-3 px-3 text-stone-600 dark:text-stone-400">
                        {d.date}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-stone-900 dark:text-stone-100 line-clamp-1">{d.campaignTitle}</div>
                        <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          Diverifikasi: {d.verifiedBy}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-stone-700 dark:text-stone-300">
                        <div><strong>{d.recipient}</strong></div>
                        <span className="text-[11px] text-stone-400">{d.location}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-teal-700 dark:text-teal-400 text-sm">
                        Rp {d.amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: DONOR HIGHLIGHTS & GOVERNANCE */}
        {activePreviewTab === 'donors' && (
          <div className="p-6 space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Top Donors Column */}
              <div className="bg-stone-50 dark:bg-stone-800/60 p-5 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Sorotan Kontribusi Amal Jariyah</span>
                </h4>

                <div className="space-y-2.5">
                  {reportData.topDonors.map((td, i) => (
                    <div key={i} className="flex items-center justify-between bg-white dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200/80 dark:border-stone-700 text-xs">
                      <div>
                        <div className="font-bold text-stone-900 dark:text-stone-100">{i + 1}. {td.name}</div>
                        <span className="text-[11px] text-stone-400 truncate block max-w-xs">{td.campaignTitle}</span>
                      </div>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                        Rp {td.totalAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Testimonials and Quotes */}
              <div className="bg-stone-50 dark:bg-stone-800/60 p-5 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                  <Quote className="w-4 h-4" />
                  <span>Untaian Doa &amp; Testimoni Donatur</span>
                </h4>

                <div className="space-y-3">
                  {(reportData.selectedTestimonials.length > 0 ? reportData.selectedTestimonials : [
                    { donorName: 'dr. Hendra Kurniawan', quote: 'Alhamdulillah proses donasi wakaf sangat mudah, laporannya cepat, dan ada sertifikat resmi yang menenangkan hati.' },
                    { donorName: 'H. Bambang Sulistyo', quote: 'Penyaluran sumur bor di pelosok sangat transparan dengan foto dan video BAST yang jelas. Semoga berkah abadi.' }
                  ]).map((t, idx) => (
                    <div key={idx} className="bg-white dark:bg-stone-800 p-3 rounded-xl border border-stone-200/80 dark:border-stone-700 text-xs space-y-1">
                      <span className="font-bold text-emerald-800 dark:text-emerald-400 block">{t.donorName}</span>
                      <p className="text-stone-600 dark:text-stone-300 italic text-[11px]">"{t.quote}"</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Official Signatures Preview */}
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-4 text-center">
                Pengesahan Dewan Pengurus &amp; Pengawas Syariah Resmi
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                
                <div className="p-4 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-2">
                  <span className="text-[11px] font-bold text-stone-500 block">Ketua Yayasan</span>
                  <div className="h-10 flex items-center justify-center text-emerald-800 font-serif italic text-sm">
                    [Tanda Tangan Digital]
                  </div>
                  <strong className="block text-xs text-stone-900 dark:text-stone-100 font-serif">{reportOptions.leadSigner}</strong>
                  <span className="text-[10px] text-stone-400 block">{reportOptions.leadSignerRole}</span>
                </div>

                <div className="p-4 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-2 relative">
                  <span className="text-[11px] font-bold text-stone-500 block">Dewan Pengawas Syariah</span>
                  <div className="h-10 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full border-2 border-amber-500 flex items-center justify-center bg-amber-50 dark:bg-amber-950 text-[8px] font-bold text-amber-700 dark:text-amber-300">
                      SEAL
                    </div>
                  </div>
                  <strong className="block text-xs text-stone-900 dark:text-stone-100 font-serif">{reportOptions.syariahSigner}</strong>
                  <span className="text-[10px] text-stone-400 block">{reportOptions.syariahSignerRole}</span>
                </div>

                <div className="p-4 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-2">
                  <span className="text-[11px] font-bold text-stone-500 block">Audit &amp; Akuntabilitas</span>
                  <div className="h-10 flex items-center justify-center text-teal-800 font-serif italic text-sm">
                    [Tanda Tangan Digital]
                  </div>
                  <strong className="block text-xs text-stone-900 dark:text-stone-100 font-serif">{reportOptions.auditorSigner}</strong>
                  <span className="text-[10px] text-stone-400 block">{reportOptions.auditorSignerRole}</span>
                </div>

              </div>
            </div>

          </div>
        )}

      </div>

    </div>
  );
};
