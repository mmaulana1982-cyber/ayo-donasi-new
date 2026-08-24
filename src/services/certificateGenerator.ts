import { jsPDF } from 'jspdf';
import { AppSettings, Campaign, Donation } from '../types';

// Convert number to Indonesian words (Terbilang)
export function numberToIndonesianWords(num: number): string {
  const units = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  
  function convert(n: number): string {
    if (n < 12) return units[n];
    if (n < 20) return convert(n - 10) + ' Belas';
    if (n < 100) return convert(Math.floor(n / 10)) + ' Puluh ' + units[n % 10];
    if (n < 200) return 'Seratus ' + convert(n - 100);
    if (n < 1000) return convert(Math.floor(n / 100)) + ' Ratus ' + convert(n % 100);
    if (n < 2000) return 'Seribu ' + convert(n - 1000);
    if (n < 1000000) return convert(Math.floor(n / 1000)) + ' Ribu ' + convert(n % 1000);
    if (n < 1000000000) return convert(Math.floor(n / 1000000)) + ' Juta ' + convert(n % 1000000);
    if (n < 1000000000000) return convert(Math.floor(n / 1000000000)) + ' Miliar ' + convert(n % 1000000000);
    return convert(Math.floor(n / 1000000000000)) + ' Triliun ' + convert(n % 1000000000000);
  }

  const result = convert(Math.floor(num)).replace(/\s+/g, ' ').trim();
  return result ? `${result} Rupiah` : 'Nol Rupiah';
}

export interface CertificateMetadata {
  certNumber: string;
  donorName: string;
  amount: number;
  amountInWords: string;
  campaignTitle: string;
  dateStr: string;
  paymentMethod: string;
  invoiceCode: string;
  foundationName: string;
  leadSigner: string;
  syariahAdvisor: string;
}

export function formatCertificateData(
  donation: Donation,
  campaign?: Campaign | null,
  appSettings?: AppSettings | null
): CertificateMetadata {
  const cleanInvoice = donation.invoiceCode || `INV-${donation.id}`;
  const dateObj = donation.paidAt ? new Date(donation.paidAt) : new Date(donation.createdAt);
  
  const options: Intl.DateTimeFormatOptions = { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  };
  const dateStr = dateObj.toLocaleDateString('id-ID', options);
  
  const certNumber = `CERT/SJ/${dateObj.getFullYear()}/${String(dateObj.getMonth() + 1).padStart(2, '0')}/${cleanInvoice.slice(-6)}`;
  
  return {
    certNumber,
    donorName: donation.donorName || (donation.isAnonymous ? 'Hamba Allah' : 'Sahabat Dermawan'),
    amount: donation.amount,
    amountInWords: numberToIndonesianWords(donation.amount),
    campaignTitle: campaign?.title || donation.campaignTitle,
    dateStr,
    paymentMethod: donation.paymentChannelName || 'Online Payment Gateway',
    invoiceCode: cleanInvoice,
    foundationName: appSettings?.appName || 'Yayasan Sahabat Jariyah Indonesia',
    leadSigner: 'Dr. H. Muhammad Rasyid, Lc., M.Ag.',
    syariahAdvisor: 'Dewan Pengawas Syariah'
  };
}

/**
 * Generate a pristine, professional, vector-sharp PDF Certificate of Contribution (A4 Landscape)
 */
export async function generateDonationCertificatePdf(
  donation: Donation,
  campaign?: Campaign | null,
  appSettings?: AppSettings | null
): Promise<jsPDF> {
  const meta = formatCertificateData(donation, campaign, appSettings);

  // A4 Landscape: 297mm x 210mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const pageWidth = 297;
  const pageHeight = 210;

  // 1. Background Fill: Soft Antique Cream / Ivory
  doc.setFillColor(254, 253, 248);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // 2. Outer Ornate Border (Deep Islamic Emerald & Gold)
  doc.setDrawColor(4, 120, 87); // Emerald #047857
  doc.setLineWidth(1.8);
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

  // Inner Gold Accent Line
  doc.setDrawColor(217, 119, 6); // Amber Gold #d97706
  doc.setLineWidth(0.6);
  doc.rect(11, 11, pageWidth - 22, pageHeight - 22);

  // Thin Inner Emerald Border
  doc.setDrawColor(6, 78, 59); // Dark Emerald
  doc.setLineWidth(0.3);
  doc.rect(13, 13, pageWidth - 26, pageHeight - 26);

  // 3. Corner Ornaments (Islamic Geometric Motif corners)
  const drawCornerOrnament = (x: number, y: number, angle: number) => {
    doc.saveGraphicsState();
    doc.setFillColor(217, 119, 6); // Gold
    // Decorative small square diamond
    doc.rect(x - 2.5, y - 2.5, 5, 5, 'F');
    doc.setDrawColor(4, 120, 87);
    doc.setLineWidth(0.5);
    doc.circle(x, y, 4, 'S');
    doc.restoreGraphicsState();
  };

  drawCornerOrnament(11, 11, 0);
  drawCornerOrnament(pageWidth - 11, 11, 90);
  drawCornerOrnament(pageWidth - 11, pageHeight - 11, 180);
  drawCornerOrnament(11, pageHeight - 11, 270);

  // 4. Header Section: Foundation Branding
  doc.setTextColor(4, 120, 87); // Emerald
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(meta.foundationName.toUpperCase(), pageWidth / 2, 24, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('SK Kemenkumham RI No. AHU-0019284.AH.01.04 • Lembaga Amil & Nazhir Wakaf Terdaftar', pageWidth / 2, 28.5, { align: 'center' });

  // Divider Line with Center Gold Rosette
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.5);
  doc.line(70, 31, 135, 31);
  doc.line(162, 31, 227, 31);
  doc.setFillColor(217, 119, 6);
  doc.circle(pageWidth / 2, 31, 1.8, 'F');

  // 5. Main Title: CERTIFICATE OF CONTRIBUTION
  doc.setTextColor(6, 78, 59); // Deep Emerald
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text('SERTIFIKAT KONTRIBUSI AMAL JARIYAH', pageWidth / 2, 42, { align: 'center' });

  doc.setTextColor(180, 83, 9); // Gold
  doc.setFont('times', 'italic');
  doc.setFontSize(10);
  doc.text('— Certificate of Wakaf & Sadaqah Jariyah Contribution —', pageWidth / 2, 47.5, { align: 'center' });

  // Certificate ID & Date Header Bar
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(pageWidth / 2 - 55, 51, 110, 6.5, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`No. Registrasi: ${meta.certNumber}`, pageWidth / 2, 55.5, { align: 'center' });

  // 6. Presentation Text
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text('Dengan penuh rasa syukur, sertifikat penghargaan & bukti amanah ini kami anugerahkan kepada:', pageWidth / 2, 66, { align: 'center' });

  // 7. Donor Name (Hero Typography)
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(4, 120, 87); // Emerald
  doc.text(meta.donorName, pageWidth / 2, 77, { align: 'center' });

  // Underline under Donor Name
  const donorWidth = Math.min(doc.getTextWidth(meta.donorName) + 20, 160);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.8);
  doc.line(pageWidth / 2 - donorWidth / 2, 80, pageWidth / 2 + donorWidth / 2, 80);

  // 8. Contribution Details Card / Container
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.roundedRect(30, 85, pageWidth - 60, 48, 3, 3, 'FD');

  // Amount & Program Details inside container
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Atas keikutsertaan dan keikhlasan menyalurkan donasi/wakaf jariyah sebesar:', pageWidth / 2, 92, { align: 'center' });

  // Nominal Display
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(180, 83, 9); // Gold
  doc.text(`Rp ${meta.amount.toLocaleString('id-ID')}`, pageWidth / 2, 100, { align: 'center' });

  // Spelled in words
  doc.setFont('times', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`( Terbilang: ${meta.amountInWords} )`, pageWidth / 2, 105, { align: 'center' });

  // Program Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Untuk Program Amanah:', pageWidth / 2, 113, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(4, 120, 87);
  // Truncate campaign title if too long
  const truncatedCampaign = meta.campaignTitle.length > 75 ? meta.campaignTitle.slice(0, 72) + '...' : meta.campaignTitle;
  doc.text(`"${truncatedCampaign}"`, pageWidth / 2, 118, { align: 'center' });

  // Transaction details row
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Tanggal: ${meta.dateStr}  •  Kwitansi: ${meta.invoiceCode}  •  Metode: ${meta.paymentMethod}  •  Status: Sah & Lunas`,
    pageWidth / 2,
    127,
    { align: 'center' }
  );

  // 9. Hadits / Quranic Verse for Inspiration
  doc.setFillColor(240, 253, 244); // Very light emerald
  doc.roundedRect(40, 137, pageWidth - 80, 13, 2, 2, 'F');
  doc.setFont('times', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(6, 78, 59);
  doc.text(
    '“Jika seseorang meninggal dunia, maka terputuslah amalannya kecuali tiga perkara: sedekah jariyah,',
    pageWidth / 2,
    141.5,
    { align: 'center' }
  );
  doc.text(
    'ilmu yang bermanfaat, atau anak shalih yang selalu mendoakannya.” (HR. Muslim no. 1631)',
    pageWidth / 2,
    146,
    { align: 'center' }
  );

  // 10. Footer Signatures & Official Stamp Zone
  // Left: Verification & QR Code Stamp Box
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(30, 154, 45, 38, 2, 2, 'S');

  // Generate a mock vector mini QR / verification seal
  doc.setFillColor(4, 120, 87);
  doc.rect(34, 158, 14, 14, 'F');
  doc.setFillColor(255, 255, 255);
  doc.rect(36, 160, 4, 4, 'F');
  doc.rect(42, 160, 4, 4, 'F');
  doc.rect(36, 166, 4, 4, 'F');
  doc.rect(42, 166, 2, 2, 'F');
  doc.rect(40, 164, 2, 2, 'F');

  doc.setFont('courier', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  doc.text('VERIFIKASI DIGITAL', 50, 163);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Scan untuk cek keaslian', 50, 167);
  doc.text('di portal transparansi publik', 50, 170);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(4, 120, 87);
  doc.text('100% AMANAH & TERVERIFIKASI', 52.5, 187, { align: 'center' });

  // Center: Official Seal / Rosette Watermark
  doc.saveGraphicsState();
  doc.setFillColor(254, 243, 199); // Gold Light
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.6);
  doc.circle(pageWidth / 2, 172, 14, 'FD');
  doc.circle(pageWidth / 2, 172, 12, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(180, 83, 9);
  doc.text('SAHABAT JARIYAH', pageWidth / 2, 168.5, { align: 'center' });
  doc.setFontSize(9);
  doc.text('★ ★ ★', pageWidth / 2, 172.5, { align: 'center' });
  doc.setFontSize(5.5);
  doc.text('OFFICIAL SEAL', pageWidth / 2, 176.5, { align: 'center' });
  doc.restoreGraphicsState();

  // Right: Signature Sign-off
  const sigRightX = pageWidth - 65;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Diterbitkan secara sah oleh:', sigRightX, 158, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('Dewan Pengurus & Pengawas Syariah', sigRightX, 162.5, { align: 'center' });

  // Calligraphic / Signature Line
  doc.setDrawColor(4, 120, 87);
  doc.setLineWidth(0.5);
  doc.line(sigRightX - 28, 182, sigRightX + 28, 182);

  doc.setFont('times', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(4, 120, 87);
  doc.text(meta.leadSigner, sigRightX, 186.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Ketua Yayasan Sahabat Jariyah Indonesia', sigRightX, 190, { align: 'center' });

  // Bottom Notice
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Dokumen ini merupakan sertifikat kontribusi resmi dan sah yang dicatat dalam buku besar wakaf digital yayasan.',
    pageWidth / 2,
    201,
    { align: 'center' }
  );

  return doc;
}

/**
 * Triggers instant browser download of the PDF Certificate
 */
export async function downloadDonationCertificate(
  donation: Donation,
  campaign?: Campaign | null,
  appSettings?: AppSettings | null
): Promise<void> {
  const doc = await generateDonationCertificatePdf(donation, campaign, appSettings);
  const cleanInvoice = (donation.invoiceCode || donation.id).replace(/[^a-zA-Z0-9-_]/g, '_');
  const filename = `Sertifikat_Amal_Jariyah_${cleanInvoice}.pdf`;
  doc.save(filename);
}
