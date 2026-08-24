import { AppSettings, Campaign, Disbursement, Donation, DonorPrayer, Testimonial } from '../types/index.ts';
import { DEFAULT_SETTINGS, INITIAL_CAMPAIGNS, INITIAL_DISBURSEMENTS, INITIAL_PRAYERS, INITIAL_TESTIMONIALS } from '../data/mockData.ts';

const STORAGE_KEYS = {
  SETTINGS: 'sj_settings_v2',
  CAMPAIGNS: 'sj_campaigns_v2',
  DONATIONS: 'sj_donations_v2',
  DISBURSEMENTS: 'sj_disbursements_v2',
  PRAYERS: 'sj_prayers_v2',
  TESTIMONIALS: 'sj_testimonials_v2',
};

// Initial Seed Donations
const INITIAL_DONATIONS: Donation[] = [
  {
    id: 'don-01',
    invoiceCode: 'INV-SJ-20260821-001',
    campaignId: 'cmp-01',
    campaignTitle: 'Wakaf Sumur Bor & Akses Air Bersih Santri Pelosok NTT',
    donorName: 'Hamba Allah',
    donorEmail: 'donatur@gmail.com',
    donorPhone: '081299887766',
    isAnonymous: true,
    amount: 500000,
    uniqueCode: 124,
    totalAmount: 500124,
    paymentMethod: 'qris',
    paymentChannelId: 'qris_all',
    paymentChannelName: 'QRIS Real-Time',
    paymentStatus: 'success',
    doa: 'Bismillah, niat wakaf atas nama almarhum ayahanda H. Soekarno bin Kartodirjo. Semoga menjadi amal jariyah yang mengalirkan kesejukan di alam barzakh.',
    createdAt: '2026-08-21T09:12:00.000Z',
    paidAt: '2026-08-21T09:12:45.000Z',
    paymentDetails: {
      qrisUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=SAHABAT_JARIYAH_DON_01'
    }
  },
  {
    id: 'don-02',
    invoiceCode: 'INV-SJ-20260821-002',
    campaignId: 'cmp-02',
    campaignTitle: 'Sedekah Subuh Pangan & Beasiswa 100 Yatim Penghafal Quran',
    donorName: 'Keluarga Rizky Pratama',
    donorEmail: 'rizky.p@gmail.com',
    donorPhone: '081388776655',
    isAnonymous: false,
    amount: 250000,
    uniqueCode: 489,
    totalAmount: 250489,
    paymentMethod: 'va',
    paymentChannelId: 'va_bsi',
    paymentChannelName: 'BSI Virtual Account',
    paymentStatus: 'success',
    doa: 'Ya Allah, berkahilah rezeki keluarga kami di waktu subuh ini. Lancarkan ikhtiar kami dan mudahkan kelahiran anak pertama kami.',
    createdAt: '2026-08-21T06:45:00.000Z',
    paidAt: '2026-08-21T06:46:12.000Z',
    paymentDetails: {
      vaNumber: '8880-9988-1234-5678'
    }
  },
  {
    id: 'don-03',
    invoiceCode: 'INV-SJ-20260820-003',
    campaignId: 'cmp-04',
    campaignTitle: 'Renovasi Masjid Tua Al-Barakah yang Nyaris Roboh Tergerus Erosi',
    donorName: 'Siti Nurhaliza',
    donorEmail: 'siti.n@yahoo.com',
    donorPhone: '085711223344',
    isAnonymous: false,
    amount: 1000000,
    uniqueCode: 312,
    totalAmount: 1000312,
    paymentMethod: 'transfer',
    paymentChannelId: 'transfer_bsi',
    paymentChannelName: 'Transfer BSI',
    paymentStatus: 'success',
    doa: 'Semoga renovasi rumah Allah ini lekas selesai dan jamaah bisa sholat berjamaah dengan nyaman dan aman tanpa rasa takut.',
    createdAt: '2026-08-20T21:10:00.000Z',
    paidAt: '2026-08-20T21:30:00.000Z',
    paymentDetails: {
      bankName: 'Bank Syariah Indonesia (BSI)',
      accountNumber: '711-2233-445',
      accountHolder: 'Yayasan Sahabat Jariyah Indonesia'
    }
  }
];

function sanitizeSettings(raw: any): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }

  const bankAccounts = Array.isArray(raw.bankAccounts) && raw.bankAccounts.length > 0
    ? raw.bankAccounts
    : DEFAULT_SETTINGS.bankAccounts;

  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    appName: raw.appName || DEFAULT_SETTINGS.appName,
    appTagline: raw.appTagline || DEFAULT_SETTINGS.appTagline,
    heroTitle: raw.heroTitle || DEFAULT_SETTINGS.heroTitle,
    heroSubtitle: raw.heroSubtitle || DEFAULT_SETTINGS.heroSubtitle,
    heroBannerUrl: raw.heroBannerUrl || DEFAULT_SETTINGS.heroBannerUrl,
    contactEmail: raw.contactEmail || DEFAULT_SETTINGS.contactEmail,
    contactPhone: raw.contactPhone || DEFAULT_SETTINGS.contactPhone,
    contactAddress: raw.contactAddress || DEFAULT_SETTINGS.contactAddress,
    qrisStaticUrl: raw.qrisStaticUrl || DEFAULT_SETTINGS.qrisStaticUrl,
    qrisMerchantName: raw.qrisMerchantName || DEFAULT_SETTINGS.qrisMerchantName,
    aboutText: raw.aboutText || DEFAULT_SETTINGS.aboutText,
    whatsappNumber: raw.whatsappNumber || DEFAULT_SETTINGS.whatsappNumber,
    whatsappGreeting: raw.whatsappGreeting || DEFAULT_SETTINGS.whatsappGreeting,
    bankAccounts: bankAccounts,
    isGasSyncEnabled: typeof raw.isGasSyncEnabled === 'boolean' ? raw.isGasSyncEnabled : false,
    gasWebhookUrl: typeof raw.gasWebhookUrl === 'string' ? raw.gasWebhookUrl : '',
    adminPin: raw.adminPin || DEFAULT_SETTINGS.adminPin,
    operationalDeductionPercent: typeof raw.operationalDeductionPercent === 'number' ? raw.operationalDeductionPercent : 0
  };
}

export const storageService = {
  // Sync full database state from PostgreSQL
  async fetchLiveFullData(): Promise<{
    settings?: AppSettings;
    campaigns?: Campaign[];
    donations?: Donation[];
    disbursements?: Disbursement[];
    prayers?: DonorPrayer[];
  }> {
    const settings = this.getSettings();

    if (settings.gasWebhookUrl && settings.isGasSyncEnabled) {
      try {
        const gasResult = await this.fetchLiveFromGas();
        if (gasResult.success && gasResult.data) {
          const gasData = gasResult.data.data || gasResult.data;
          if (gasData.settings) {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(gasData.settings));
          }
          if (Array.isArray(gasData.campaigns) && gasData.campaigns.length > 0) {
            localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(gasData.campaigns));
          }
          if (Array.isArray(gasData.donations)) {
            localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(gasData.donations));
          }
          if (Array.isArray(gasData.disbursements)) {
            localStorage.setItem(STORAGE_KEYS.DISBURSEMENTS, JSON.stringify(gasData.disbursements));
          }
          if (Array.isArray(gasData.prayers)) {
            localStorage.setItem(STORAGE_KEYS.PRAYERS, JSON.stringify(gasData.prayers));
          }
          return gasData;
        }
      } catch (err) {
        console.warn('GAS fetch failed, falling back to Supabase:', err);
      }
    }

    try {
      const res = await fetch('/api/sync/full');
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
        }
        if (Array.isArray(data.campaigns) && data.campaigns.length > 0) {
          localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(data.campaigns));
        }
        if (Array.isArray(data.donations)) {
          localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(data.donations));
        }
        if (Array.isArray(data.disbursements)) {
          localStorage.setItem(STORAGE_KEYS.DISBURSEMENTS, JSON.stringify(data.disbursements));
        }
        if (Array.isArray(data.prayers)) {
          localStorage.setItem(STORAGE_KEYS.PRAYERS, JSON.stringify(data.prayers));
        }
        return data;
      }
    } catch (err) {
      console.warn('Live database fetch fallback to cache:', err);
    }
    return {
      settings: this.getSettings(),
      campaigns: this.getCampaigns(),
      donations: this.getDonations(),
      disbursements: this.getDisbursements(),
      prayers: this.getPrayers(),
    };
  },

  // Settings
  getSettings(): AppSettings {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        return sanitizeSettings(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
    return { ...DEFAULT_SETTINGS };
  },

  async saveSettings(settings: AppSettings): Promise<{ success: boolean; message: string }> {
    try {
      const sanitized = sanitizeSettings(settings);
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(sanitized));
      
      let supabaseOk = false;
      let gasOk = false;
      const errors: string[] = [];

      try {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sanitized),
        });
        if (res.ok) {
          supabaseOk = true;
        } else {
          errors.push('Supabase: HTTP ' + res.status);
        }
      } catch (e: any) {
        errors.push('Supabase: ' + (e.message || 'koneksi gagal'));
      }

      try {
        await this.syncSettingsToGas(sanitized);
        gasOk = true;
      } catch (e: any) {
        errors.push('GAS: ' + (e.message || 'sinkronisasi gagal'));
      }

      if (supabaseOk || gasOk) {
        return { success: true, message: 'Pengaturan berhasil disimpan.' + (errors.length > 0 ? ' (Catatan: ' + errors.join('; ') + ')' : '') };
      }
      return { success: false, message: 'Gagal menyimpan ke semua backend: ' + errors.join('; ') };
    } catch (e) {
      console.error('Failed to save settings:', e);
      return { success: false, message: 'Gagal menyimpan pengaturan lokal.' };
    }
  },

  async syncSettingsToGas(settings: AppSettings): Promise<void> {
    const currentSettings = this.getSettings();
    if (!currentSettings.gasWebhookUrl || !currentSettings.isGasSyncEnabled) {
      return;
    }
    try {
      await fetch(currentSettings.gasWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveSettings',
          data: settings,
          timestamp: new Date().toISOString()
        }),
        mode: 'no-cors',
      });
    } catch (e) {
      console.warn('Background GAS settings sync failed:', e);
    }
  },

  // Campaigns
  getCampaigns(): Campaign[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CAMPAIGNS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load campaigns:', e);
    }
    this.saveCampaigns(INITIAL_CAMPAIGNS);
    return INITIAL_CAMPAIGNS;
  },

  saveCampaigns(campaigns: Campaign[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(campaigns));
    } catch (e) {
      console.error('Failed to save campaigns:', e);
    }
  },

  getCampaignById(id: string): Campaign | undefined {
    const campaigns = this.getCampaigns();
    return campaigns.find(c => c.id === id || c.slug === id);
  },

  upsertCampaign(campaign: Campaign): void {
    const campaigns = this.getCampaigns();
    const index = campaigns.findIndex(c => c.id === campaign.id);
    let updated: Campaign[];
    if (index >= 0) {
      updated = [...campaigns];
      updated[index] = campaign;
    } else {
      updated = [campaign, ...campaigns];
    }
    this.saveCampaigns(updated);

    fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(campaign),
    }).catch((e) => console.warn('Background campaign upsert to DB failed:', e));

    this.syncToGasIfEnabled('saveCampaign', campaign);
  },

  deleteCampaign(id: string): void {
    const campaigns = this.getCampaigns().filter(c => c.id !== id);
    this.saveCampaigns(campaigns);

    fetch(`/api/campaigns/${id}`, {
      method: 'DELETE',
    }).catch((e) => console.warn('Background campaign delete in DB failed:', e));

    this.syncToGasIfEnabled('deleteCampaign', { id });
  },

  // Donations
  getDonations(): Donation[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DONATIONS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load donations:', e);
    }
    this.saveDonations(INITIAL_DONATIONS);
    return INITIAL_DONATIONS;
  },

  saveDonations(donations: Donation[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(donations));
    } catch (e) {
      console.error('Failed to save donations:', e);
    }
  },

  createDonation(donation: Donation): Donation {
    const donations = this.getDonations();
    const updatedDonations = [donation, ...donations];
    this.saveDonations(updatedDonations);

    // If success, increment campaign collected amount
    if (donation.paymentStatus === 'success') {
      this.applyDonationToCampaign(donation.campaignId, donation.amount);
    }

    // If prayer attached, save to prayers
    if (donation.doa && donation.doa.trim()) {
      this.addPrayer({
        id: 'pry-' + Date.now(),
        donationId: donation.id,
        donorName: donation.isAnonymous ? 'Hamba Allah' : donation.donorName,
        campaignTitle: donation.campaignTitle,
        amount: donation.amount,
        doa: donation.doa,
        createdAt: new Date().toISOString(),
        likesCount: 0,
        isLiked: false
      });
    }

    // Persist to PostgreSQL
    fetch('/api/donations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(donation),
    }).catch((e) => console.warn('Background donation create in DB failed:', e));

    this.syncToGasIfEnabled('createDonation', donation);

    return donation;
  },

  updateDonationStatus(donationId: string, status: 'pending' | 'success' | 'expired' | 'failed', paidAt?: string): void {
    const donations = this.getDonations();
    const donation = donations.find(d => d.id === donationId);
    if (!donation) return;

    const previousStatus = donation.paymentStatus;
    donation.paymentStatus = status;
    if (status === 'success') {
      donation.paidAt = paidAt || new Date().toISOString();
      if (previousStatus !== 'success') {
        this.applyDonationToCampaign(donation.campaignId, donation.amount);
      }
    }
    this.saveDonations([...donations]);

    // Persist status to PostgreSQL
    fetch(`/api/donations/${donationId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, paidAt: donation.paidAt }),
    }).catch((e) => console.warn('Background donation status update in DB failed:', e));

    this.syncToGasIfEnabled('updateDonationStatus', { donationId, status, paidAt: donation.paidAt });
  },

  applyDonationToCampaign(campaignId: string, amount: number): void {
    const campaigns = this.getCampaigns();
    const campaign = campaigns.find(c => c.id === campaignId);
    if (campaign) {
      campaign.collectedAmount += amount;
      campaign.donorCount += 1;
      this.saveCampaigns([...campaigns]);
    }
  },

  // Disbursements
  getDisbursements(): Disbursement[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DISBURSEMENTS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load disbursements:', e);
    }
    this.saveDisbursements(INITIAL_DISBURSEMENTS);
    return INITIAL_DISBURSEMENTS;
  },

  saveDisbursements(disbursements: Disbursement[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DISBURSEMENTS, JSON.stringify(disbursements));
    } catch (e) {
      console.error('Failed to save disbursements:', e);
    }
  },

  createDisbursement(disbursement: Disbursement): void {
    const disbursements = this.getDisbursements();
    this.saveDisbursements([disbursement, ...disbursements]);

    fetch('/api/disbursements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(disbursement),
    }).catch((e) => console.warn('Background disbursement create in DB failed:', e));

    this.syncToGasIfEnabled('createDisbursement', disbursement);
  },

  deleteDisbursement(id: string): void {
    const disbursements = this.getDisbursements().filter(d => d.id !== id);
    this.saveDisbursements(disbursements);

    fetch(`/api/disbursements/${id}`, {
      method: 'DELETE',
    }).catch((e) => console.warn('Background disbursement delete in DB failed:', e));

    this.syncToGasIfEnabled('deleteDisbursement', { id });
  },

  // Prayers
  getPrayers(): DonorPrayer[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PRAYERS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load prayers:', e);
    }
    this.savePrayers(INITIAL_PRAYERS);
    return INITIAL_PRAYERS;
  },

  savePrayers(prayers: DonorPrayer[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PRAYERS, JSON.stringify(prayers));
    } catch (e) {
      console.error('Failed to save prayers:', e);
    }
  },

  addPrayer(prayer: DonorPrayer): void {
    const prayers = this.getPrayers();
    this.savePrayers([prayer, ...prayers]);

    fetch('/api/prayers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prayer),
    }).catch((e) => console.warn('Background prayer create in DB failed:', e));

    this.syncToGasIfEnabled('createPrayer', prayer);
  },

  toggleLikePrayer(prayerId: string): void {
    const prayers = this.getPrayers();
    const prayer = prayers.find(p => p.id === prayerId);
    if (prayer) {
      prayer.isLiked = !prayer.isLiked;
      prayer.likesCount = prayer.isLiked ? prayer.likesCount + 1 : Math.max(0, prayer.likesCount - 1);
      this.savePrayers([...prayers]);

      fetch(`/api/prayers/${prayerId}/like`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ likesCount: prayer.likesCount }),
      }).catch((e) => console.warn('Background prayer like update in DB failed:', e));

      this.syncToGasIfEnabled('updatePrayerLike', { prayerId, likesCount: prayer.likesCount });
    }
  },

  // Testimonials
  getTestimonials(): Testimonial[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TESTIMONIALS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load testimonials:', e);
    }
    this.saveTestimonials(INITIAL_TESTIMONIALS);
    return INITIAL_TESTIMONIALS;
  },

  saveTestimonials(testimonials: Testimonial[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(testimonials));
    } catch (e) {
      console.error('Failed to save testimonials:', e);
    }
  },

  createTestimonial(testimonial: Testimonial): Testimonial {
    const testimonials = this.getTestimonials();
    const updated = [testimonial, ...testimonials];
    this.saveTestimonials(updated);
    return testimonial;
  },

  updateTestimonial(id: string, updates: Partial<Testimonial>): void {
    const testimonials = this.getTestimonials();
    const index = testimonials.findIndex(t => t.id === id);
    if (index !== -1) {
      testimonials[index] = { ...testimonials[index], ...updates };
      this.saveTestimonials([...testimonials]);
    }
  },

  deleteTestimonial(id: string): void {
    const testimonials = this.getTestimonials().filter(t => t.id !== id);
    this.saveTestimonials(testimonials);
  },

  toggleFeatureTestimonial(id: string): void {
    const testimonials = this.getTestimonials();
    const item = testimonials.find(t => t.id === id);
    if (item) {
      item.isFeatured = !item.isFeatured;
      this.saveTestimonials([...testimonials]);
    }
  },

  // Diagnostic health check
  async checkDatabaseHealth(): Promise<{ status: string; engine: string; message: string; timestamp?: string }> {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        return await res.json();
      }
      return {
        status: 'warning',
        engine: 'PostgreSQL Relational DB',
        message: 'Respon server HTTP ' + res.status,
      };
    } catch (err: any) {
      return {
        status: 'error',
        engine: 'PostgreSQL Relational DB',
        message: err.message || 'Koneksi lokal aktif',
      };
    }
  },

  // Sync to GAS legacy support
  async syncToGas(action: string, data: any): Promise<boolean> {
    const settings = this.getSettings();
    if (!settings.isGasSyncEnabled || !settings.gasWebhookUrl) return false;
    try {
      await fetch(settings.gasWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, data, timestamp: new Date().toISOString() }),
        mode: 'no-cors',
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  syncToGasIfEnabled(action: string, data: any): void {
    const settings = this.getSettings();
    if (!settings.gasWebhookUrl || !settings.isGasSyncEnabled) {
      return;
    }
    fetch(settings.gasWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data, timestamp: new Date().toISOString() }),
      mode: 'no-cors',
    }).catch((e) => console.warn(`Background GAS sync failed for ${action}:`, e));
  },

  // Reset database with default values
  resetToDefaults(): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
    localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(INITIAL_DONATIONS));
    localStorage.setItem(STORAGE_KEYS.DISBURSEMENTS, JSON.stringify(INITIAL_DISBURSEMENTS));
    localStorage.setItem(STORAGE_KEYS.PRAYERS, JSON.stringify(INITIAL_PRAYERS));
    localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(INITIAL_TESTIMONIALS));
  },

  resetToInitial(): void {
    this.resetToDefaults();
  },

  // Financial summary calculations
  getFinancialSummary() {
    const allDonations = this.getDonations();
    const successDonations = allDonations.filter(d => d.paymentStatus === 'success');
    const pendingDonations = allDonations.filter(d => d.paymentStatus === 'pending');
    const disbursements = this.getDisbursements().filter(d => d.status === 'verified');
    const settings = this.getSettings();

    const grossDonations = successDonations.reduce((acc, curr) => acc + curr.amount, 0);
    const totalDisbursed = disbursements.reduce((acc, curr) => acc + curr.amount, 0);
    const deductionRate = (settings.operationalDeductionPercent || 0) / 100;
    const operationalCost = Math.round(grossDonations * deductionRate);
    const netAllocated = grossDonations - operationalCost;
    const availableBalance = netAllocated - totalDisbursed;

    return {
      totalCollected: grossDonations,
      totalDonors: successDonations.length,
      totalDisbursed,
      remainingBalance: availableBalance,
      pendingDonationsCount: pendingDonations.length,
      grossDonations,
      operationalCost,
      netAllocated,
      availableBalance,
      verifiedCount: disbursements.length,
      donorsCount: successDonations.length,
    };
  },

  // Sync Queue Helpers (for offline resilience and queue monitoring)
  getSyncQueue(): any[] {
    try {
      const saved = localStorage.getItem('sj_sync_queue_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  },

  clearSyncQueue(): void {
    localStorage.removeItem('sj_sync_queue_v2');
  },

  async processSyncQueue(): Promise<{ succeeded: number; failed: number }> {
    const queue = this.getSyncQueue();
    if (queue.length === 0) return { succeeded: 0, failed: 0 };
    
    let succeeded = 0;
    let failed = 0;
    for (const item of queue) {
      try {
        await this.syncToGas(item.action, item.data);
        succeeded++;
      } catch {
        failed++;
      }
    }
    this.clearSyncQueue();
    return { succeeded, failed };
  },

  async pingGasWebhook(customUrl?: string): Promise<{ success: boolean; message: string }> {
    const targetUrl = customUrl || this.getSettings().gasWebhookUrl;
    if (!targetUrl) {
      return { success: false, message: 'URL Webhook Google Apps Script belum diisi.' };
    }
    try {
      await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'ping', timestamp: new Date().toISOString() }),
        mode: 'no-cors',
      });
      return { success: true, message: 'Ping terkirim ke Webhook GAS.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal mengirim ping.' };
    }
  },

  async fullSyncToGas(): Promise<{ success: boolean; message: string }> {
    const settings = this.getSettings();
    if (!settings.gasWebhookUrl) {
      return { success: false, message: 'URL Webhook Google Apps Script belum diatur.' };
    }
    try {
      const fullData = {
        settings: this.getSettings(),
        campaigns: this.getCampaigns(),
        donations: this.getDonations(),
        disbursements: this.getDisbursements(),
        prayers: this.getPrayers(),
      };
      await fetch(settings.gasWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'fullSync', data: fullData, timestamp: new Date().toISOString() }),
        mode: 'no-cors',
      });
      return { success: true, message: 'Data berhasil disinkronkan ke Google Sheets via GAS.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal sinkronisasi ke GAS.' };
    }
  },

  async fetchLiveFromGas(customUrl?: string): Promise<{ success: boolean; data?: any; message?: string }> {
    const targetUrl = customUrl || this.getSettings().gasWebhookUrl;
    if (!targetUrl) {
      return { success: false, message: 'URL Webhook GAS belum diisi.' };
    }
    try {
      const url = new URL(targetUrl);
      url.searchParams.set('action', 'fetchLatest');
      url.searchParams.set('t', Date.now().toString());

      const res = await fetch(url.toString(), { method: 'GET' });
      if (res.ok) {
        const json = await res.json();
        return { success: true, data: json };
      }
      return { success: false, message: 'Respon GAS status: ' + res.status };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal fetch live data dari GAS.' };
    }
  }
};
