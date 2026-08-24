import express from 'express';
import cors from 'cors';
import { 
  getCampaignsFromDb, 
  upsertCampaignInDb, 
  deleteCampaignInDb,
  getDonationsFromDb,
  createDonationInDb,
  updateDonationStatusInDb,
  getDisbursementsFromDb,
  createDisbursementInDb,
  deleteDisbursementInDb,
  getPrayersFromDb,
  createPrayerInDb,
  toggleLikePrayerInDb,
  getSettingsFromDb,
  saveSettingsInDb,
  getOrCreateUser,
  seedDatabaseIfEmpty
} from '../db/queries.ts';
import { optionalAuth, requireAuth, AuthRequest } from '../middleware/auth.ts';

const apiApp = express();

apiApp.use(cors());
apiApp.use(express.json({ limit: '10mb' }));

// Seed database with initial default data if empty on boot
seedDatabaseIfEmpty().catch((err) => console.error('Seed on boot error:', err));

// ----------------------------------------------------
// HEALTH & DIAGNOSTIC ENDPOINT
// ----------------------------------------------------
apiApp.get('/api/health', async (_req, res) => {
  try {
    const settings = await getSettingsFromDb();
    res.json({
      status: 'ok',
      engine: 'Supabase / PostgreSQL (Relational Database)',
      message: 'Backend Supabase terhubung dengan aman & stabil',
      timestamp: new Date().toISOString(),
      hasSettings: !!settings,
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      engine: 'Supabase / Supabase',
      message: error.message || 'Database query error',
    });
  }
});

// ----------------------------------------------------
// USER AUTH SYNC ROUTE
// ----------------------------------------------------
apiApp.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { uid, email, name, picture } = req.user!;
    const user = await getOrCreateUser(uid, email || '', name, picture);
    res.json({ success: true, user });
  } catch (error: any) {
    console.error('Error syncing user:', error);
    res.status(500).json({ error: error.message || 'Gagal sinkronisasi data user' });
  }
});

// ----------------------------------------------------
// CAMPAIGNS ENDPOINTS
// ----------------------------------------------------
apiApp.get('/api/campaigns', async (_req, res) => {
  try {
    const data = await getCampaignsFromDb();
    res.json(data);
  } catch (error: any) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ error: error.message || 'Gagal mengambil data program donasi' });
  }
});

apiApp.post('/api/campaigns', async (req, res) => {
  try {
    const campaign = req.body;
    if (!campaign || !campaign.id || !campaign.title) {
      return res.status(400).json({ error: 'Data program donasi tidak lengkap' });
    }
    await upsertCampaignInDb(campaign);
    res.json({ success: true, message: 'Program donasi berhasil disimpan ke database Supabase!' });
  } catch (error: any) {
    console.error('Error saving campaign:', error);
    res.status(500).json({ error: error.message || 'Gagal menyimpan program donasi' });
  }
});

apiApp.delete('/api/campaigns/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await deleteCampaignInDb(id);
    res.json({ success: true, message: 'Program donasi berhasil dihapus dari database' });
  } catch (error: any) {
    console.error('Error deleting campaign:', error);
    res.status(500).json({ error: error.message || 'Gagal menghapus program donasi' });
  }
});

// ----------------------------------------------------
// DONATIONS ENDPOINTS
// ----------------------------------------------------
apiApp.get('/api/donations', async (_req, res) => {
  try {
    const data = await getDonationsFromDb();
    res.json(data);
  } catch (error: any) {
    console.error('Error fetching donations:', error);
    res.status(500).json({ error: error.message || 'Gagal mengambil data donasi' });
  }
});

apiApp.post('/api/donations', async (req, res) => {
  try {
    const donation = req.body;
    if (!donation || !donation.id || !donation.invoiceCode || !donation.amount) {
      return res.status(400).json({ error: 'Data donasi tidak valid' });
    }
    await createDonationInDb(donation);

    // If donation includes a prayer, also save to prayers table
    if (donation.doa && donation.doa.trim()) {
      try {
        await createPrayerInDb({
          id: `prayer-${donation.id}`,
          donationId: donation.id,
          donorName: donation.isAnonymous ? 'Hamba Allah' : donation.donorName,
          campaignTitle: donation.campaignTitle,
          amount: donation.amount,
          doa: donation.doa,
          likesCount: 0,
          createdAt: donation.createdAt,
        });
      } catch (prayerErr) {
        console.warn('Non-fatal error creating prayer from donation:', prayerErr);
      }
    }

    res.json({ success: true, message: 'Donasi berhasil dicatat ke database Supabase!' });
  } catch (error: any) {
    console.error('Error creating donation:', error);
    res.status(500).json({ error: error.message || 'Gagal mencatat donasi' });
  }
});

apiApp.patch('/api/donations/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, paidAt } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status pembayaran wajib diisi' });
    }
    await updateDonationStatusInDb(id, status, paidAt);
    res.json({ success: true, message: 'Status donasi berhasil diperbarui di database!' });
  } catch (error: any) {
    console.error('Error updating donation status:', error);
    res.status(500).json({ error: error.message || 'Gagal memperbarui status donasi' });
  }
});

// ----------------------------------------------------
// DISBURSEMENTS ENDPOINTS (PENYALURAN)
// ----------------------------------------------------
apiApp.get('/api/disbursements', async (_req, res) => {
  try {
    const data = await getDisbursementsFromDb();
    res.json(data);
  } catch (error: any) {
    console.error('Error fetching disbursements:', error);
    res.status(500).json({ error: error.message || 'Gagal mengambil data penyaluran' });
  }
});

apiApp.post('/api/disbursements', async (req, res) => {
  try {
    const disb = req.body;
    if (!disb || !disb.id || !disb.amount) {
      return res.status(400).json({ error: 'Data penyaluran tidak valid' });
    }
    await createDisbursementInDb(disb);
    res.json({ success: true, message: 'Laporan penyaluran berhasil disimpan ke database Supabase!' });
  } catch (error: any) {
    console.error('Error creating disbursement:', error);
    res.status(500).json({ error: error.message || 'Gagal menyimpan laporan penyaluran' });
  }
});

apiApp.delete('/api/disbursements/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await deleteDisbursementInDb(id);
    res.json({ success: true, message: 'Laporan penyaluran berhasil dihapus dari database' });
  } catch (error: any) {
    console.error('Error deleting disbursement:', error);
    res.status(500).json({ error: error.message || 'Gagal menghapus laporan penyaluran' });
  }
});

// ----------------------------------------------------
// PRAYERS ENDPOINTS (DOA DONATUR)
// ----------------------------------------------------
apiApp.get('/api/prayers', async (_req, res) => {
  try {
    const data = await getPrayersFromDb();
    res.json(data);
  } catch (error: any) {
    console.error('Error fetching prayers:', error);
    res.status(500).json({ error: error.message || 'Gagal mengambil daftar doa' });
  }
});

apiApp.post('/api/prayers', async (req, res) => {
  try {
    const prayer = req.body;
    if (!prayer || !prayer.id || !prayer.doa) {
      return res.status(400).json({ error: 'Data doa tidak valid' });
    }
    await createPrayerInDb(prayer);
    res.json({ success: true, message: 'Doa berhasil disimpan ke database Supabase!' });
  } catch (error: any) {
    console.error('Error creating prayer:', error);
    res.status(500).json({ error: error.message || 'Gagal menyimpan doa donatur' });
  }
});

apiApp.patch('/api/prayers/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const { likesCount } = req.body;
    await toggleLikePrayerInDb(id, Number(likesCount) || 0);
    res.json({ success: true, message: 'Like doa berhasil diperbarui!' });
  } catch (error: any) {
    console.error('Error updating prayer likes:', error);
    res.status(500).json({ error: error.message || 'Gagal memperbarui like doa' });
  }
});

// ----------------------------------------------------
// SETTINGS ENDPOINTS
// ----------------------------------------------------
apiApp.get('/api/settings', async (_req, res) => {
  try {
    const data = await getSettingsFromDb();
    res.json(data);
  } catch (error: any) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: error.message || 'Gagal mengambil pengaturan' });
  }
});

apiApp.post('/api/settings', async (req, res) => {
  try {
    const settings = req.body;
    if (!settings || !settings.appName) {
      return res.status(400).json({ error: 'Pengaturan tidak valid' });
    }
    await saveSettingsInDb(settings);
    res.json({ success: true, message: 'Pengaturan berhasil disimpan ke database Supabase!' });
  } catch (error: any) {
    console.error('Error saving settings:', error);
    res.status(500).json({ error: error.message || 'Gagal menyimpan pengaturan' });
  }
});

import { 
  getDbStatusHandler, 
  executeSqlMigrationHandler, 
  exportSqlDumpHandler 
} from './migrationController.ts';

// ----------------------------------------------------
// FULL DATA SYNC & BACKUP EXPORT
// ----------------------------------------------------
apiApp.get('/api/sync/full', async (_req, res) => {
  try {
    const [settings, campaignsList, donationsList, disbursementsList, prayersList] = await Promise.all([
      getSettingsFromDb(),
      getCampaignsFromDb(),
      getDonationsFromDb(),
      getDisbursementsFromDb(),
      getPrayersFromDb(),
    ]);

    res.json({
      settings,
      campaigns: campaignsList,
      donations: donationsList,
      disbursements: disbursementsList,
      prayers: prayersList,
    });
  } catch (error: any) {
    console.error('Error in full sync export:', error);
    res.status(500).json({ error: error.message || 'Gagal melakukan sinkronisasi penuh' });
  }
});

// ----------------------------------------------------
// DATABASE MIGRATION & SQL DUMP ENDPOINTS
// ----------------------------------------------------
apiApp.get('/api/admin/db-status', getDbStatusHandler);
apiApp.post('/api/admin/migrate-sql', executeSqlMigrationHandler);
apiApp.get('/api/admin/export-sql-dump', exportSqlDumpHandler);

export default apiApp;
