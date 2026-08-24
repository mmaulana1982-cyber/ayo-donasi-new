import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Printer,
  Share2,
  CheckCircle2,
  Award,
  ShieldCheck,
  Calendar,
  Sparkles,
  FileCheck,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { AppSettings, Campaign, Donation } from '../types';
import {
  downloadDonationCertificate,
  formatCertificateData,
  numberToIndonesianWords
} from '../services/certificateGenerator';
import { storageService } from '../services/storageService';

interface DonationCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  donation: Donation | null;
  campaign?: Campaign | null;
}

export const DonationCertificateModal: React.FC<DonationCertificateModalProps> = ({
  isOpen,
  onClose,
  donation,
  campaign
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(() => storageService.getSettings());

  useEffect(() => {
    if (isOpen) {
      setAppSettings(storageService.getSettings());
    }
  }, [isOpen]);

  if (!isOpen || !donation) return null;

  const cert = formatCertificateData(donation, campaign, appSettings);

  const handleDownloadPdf = async () => {
    try {
      setIsGenerating(true);
      await downloadDonationCertificate(donation, campaign, appSettings);
    } catch (err) {
      console.error('Failed to generate PDF Certificate:', err);
      alert('Gagal mengunduh PDF Sertifikat. Silakan coba kembali.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `Alhamdulillah, saya telah menerima *Sertifikat Kontribusi Amal Jariyah* resmi (${cert.certNumber}) atas donasi sebesar *Rp ${donation.amount.toLocaleString('id-ID')}* untuk program "${cert.campaignTitle}" melalui Sahabat Jariyah. Semoga menjadi amal jariyah yang terus mengalir pahalanya. Aamiin.`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleCopyVerification = () => {
    const verificationUrl = `${window.location.origin}/transparansi?invoice=${donation.invoiceCode}`;
    navigator.clipboard.writeText(verificationUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-stone-200 flex flex-col max-h-[94vh]">
        
        {/* Top Header Bar */}
        <div className="bg-stone-900 text-white p-4 sm:px-6 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 block font-bold">
                E-Certificate of Contribution
              </span>
              <h3 className="font-bold text-sm sm:text-base text-stone-100 line-clamp-1">
                Sertifikat Amal Jariyah &bull; {donation.donorName}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGenerating ? 'Menyiapkan PDF...' : 'Unduh PDF'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate View Canvas / Preview Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-stone-100 flex flex-col items-center">
          
          {/* Action Ribbon on Mobile */}
          <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-2 mb-4 bg-white p-3 rounded-2xl border border-stone-200 shadow-xs text-xs">
            <div className="flex items-center gap-2 text-stone-700 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Sertifikat Digital Sah &bull; Terdaftar di Buku Kas</span>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={handleCopyVerification}
                className="py-1.5 px-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                title="Salin Tautan Verifikasi Sertifikat"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Tersalin' : 'Link Validasi'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="py-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="hidden sm:flex py-1.5 px-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold rounded-lg items-center gap-1 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
            </div>
          </div>

          {/* THE CERTIFICATE DOCUMENT PAPER (A4 Landscape Visual Style) */}
          <div className="w-full max-w-3xl bg-[#fdfcf7] text-stone-900 p-6 sm:p-10 rounded-2xl border-4 border-emerald-800 shadow-xl relative overflow-hidden font-serif select-text">
            
            {/* Ornate Gold Inner Border */}
            <div className="absolute inset-2 border-2 border-amber-600/60 rounded-xl pointer-events-none" />
            <div className="absolute inset-3 border border-emerald-900/40 rounded-lg pointer-events-none" />

            {/* Corner Badges */}
            <div className="absolute top-4 left-4 w-3 h-3 bg-amber-600 rotate-45" />
            <div className="absolute top-4 right-4 w-3 h-3 bg-amber-600 rotate-45" />
            <div className="absolute bottom-4 left-4 w-3 h-3 bg-amber-600 rotate-45" />
            <div className="absolute bottom-4 right-4 w-3 h-3 bg-amber-600 rotate-45" />

            {/* Background Watermark Rosette */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.035] pointer-events-none">
              <div className="w-96 h-96 rounded-full border-[20px] border-emerald-950 flex items-center justify-center">
                <Award className="w-64 h-64 text-emerald-950" />
              </div>
            </div>

            {/* Certificate Header */}
            <div className="text-center space-y-1.5 relative z-10">
              <h4 className="font-sans font-extrabold text-xs sm:text-sm tracking-widest text-emerald-800 uppercase">
                {cert.foundationName}
              </h4>
              <p className="font-sans text-[10px] text-stone-500 max-w-md mx-auto">
                SK Kemenkumham RI No. AHU-0019284.AH.01.04 &bull; Lembaga Nazhir Wakaf &amp; Donasi Terdaftar
              </p>
              
              {/* Decorative Divider */}
              <div className="flex items-center justify-center gap-3 my-2">
                <div className="w-24 h-0.5 bg-gradient-to-r from-transparent to-amber-600" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-600 rotate-45" />
                <div className="w-24 h-0.5 bg-gradient-to-l from-transparent to-amber-600" />
              </div>

              <h2 className="font-serif font-black text-xl sm:text-3xl text-emerald-950 tracking-tight pt-1">
                SERTIFIKAT KONTRIBUSI AMAL JARIYAH
              </h2>
              <p className="italic text-xs sm:text-sm text-amber-800 font-medium">
                — Certificate of Wakaf &amp; Sadaqah Jariyah Contribution —
              </p>

              <div className="inline-block mt-2 font-mono text-[11px] bg-stone-200/80 px-3 py-1 rounded-md text-stone-800 font-bold border border-stone-300">
                No. Registrasi: {cert.certNumber}
              </div>
            </div>

            {/* Certificate Body Presentation */}
            <div className="text-center my-6 space-y-4 relative z-10">
              <p className="text-xs sm:text-sm text-stone-600">
                Dengan penuh rasa syukur dan amanah, sertifikat penghargaan ini kami anugerahkan kepada:
              </p>

              {/* Donor Hero Name */}
              <div className="py-1">
                <h3 className="font-serif font-black text-2xl sm:text-3xl text-emerald-900 tracking-wide">
                  {cert.donorName}
                </h3>
                <div className="w-48 sm:w-64 h-0.5 bg-amber-600 mx-auto mt-2" />
              </div>

              {/* Contribution Details Box */}
              <div className="bg-white/90 p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs max-w-xl mx-auto space-y-2.5 text-left font-sans">
                <p className="text-center text-xs text-stone-600">
                  Atas keikutsertaan dan keikhlasan menyalurkan donasi/wakaf jariyah sebesar:
                </p>

                <div className="text-center">
                  <span className="font-sans font-black text-xl sm:text-2xl text-amber-700">
                    Rp {cert.amount.toLocaleString('id-ID')}
                  </span>
                  <span className="block italic font-serif text-xs text-stone-500 mt-0.5">
                    ( Terbilang: {cert.amountInWords} )
                  </span>
                </div>

                <div className="pt-2 border-t border-stone-100 text-center">
                  <span className="text-[11px] text-stone-500 block uppercase font-bold tracking-wider">
                    Untuk Program Kebaikan:
                  </span>
                  <span className="font-bold text-xs sm:text-sm text-emerald-900 block mt-0.5">
                    "{cert.campaignTitle}"
                  </span>
                </div>

                <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between text-[10px] text-stone-500 font-mono">
                  <span>Tanggal: {cert.dateStr}</span>
                  <span>Invoice: {cert.invoiceCode}</span>
                  <span>Metode: {cert.paymentMethod}</span>
                  <span className="text-emerald-700 font-bold">Status: Sah &amp; Lunas</span>
                </div>
              </div>

              {/* Inspiring Verse Quote */}
              <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/60 max-w-lg mx-auto text-center font-serif italic text-xs text-emerald-900">
                &ldquo;Jika seseorang meninggal dunia, maka terputuslah amalannya kecuali tiga perkara: sedekah jariyah, ilmu yang bermanfaat, atau anak shalih yang mendoakannya.&rdquo;
                <span className="block font-sans not-italic text-[10px] text-emerald-700 font-bold mt-1">
                  (HR. Muslim no. 1631)
                </span>
              </div>
            </div>

            {/* Certificate Footer / Signatures */}
            <div className="grid grid-cols-3 gap-2 items-end pt-4 border-t border-stone-200/80 relative z-10 font-sans text-xs">
              
              {/* Left: Live Verification Stamp */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Verifikasi Digital</span>
                </div>
                <p className="text-[10px] text-stone-500 leading-tight">
                  Tercatat permanen dalam sistem transparansi publik Sahabat Jariyah.
                </p>
                <div className="font-mono text-[9px] text-stone-400">
                  ID: {cert.invoiceCode}
                </div>
              </div>

              {/* Center: Official Seal Badge */}
              <div className="flex flex-col items-center justify-center text-center">
                <div className="w-14 h-14 rounded-full bg-amber-500/20 border-2 border-amber-600 flex flex-col items-center justify-center text-amber-700 p-1 shadow-inner">
                  <Award className="w-5 h-5 stroke-[2.5]" />
                  <span className="text-[7px] font-black uppercase tracking-tighter">OFFICIAL SEAL</span>
                </div>
              </div>

              {/* Right: Signature */}
              <div className="text-right space-y-1">
                <span className="text-[10px] text-stone-500 block">Diterbitkan oleh:</span>
                <div className="font-serif font-black text-xs sm:text-sm text-emerald-900">
                  {cert.leadSigner}
                </div>
                <div className="text-[10px] text-stone-500">
                  Ketua Yayasan Sahabat Jariyah
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="bg-stone-50 p-4 sm:px-6 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-stone-500 text-center sm:text-left">
            Sertifikat PDF dapat dicetak atau disimpan sebagai dokumen bukti kontribusi resmi.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none py-2.5 px-4 bg-white hover:bg-stone-100 text-stone-700 font-bold text-xs rounded-xl border border-stone-300 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="flex-1 sm:flex-none py-2.5 px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'Membuat PDF...' : 'Unduh PDF Sertifikat'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
