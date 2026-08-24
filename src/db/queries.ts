import { getSupabaseAdmin } from '../lib/supabase.ts';
import {
  INITIAL_CAMPAIGNS,
  INITIAL_DISBURSEMENTS,
  INITIAL_PRAYERS,
  DEFAULT_SETTINGS,
} from '../data/mockData.ts';
import type { Campaign, Donation, Disbursement, DonorPrayer, AppSettings, User } from './schema.ts';

// ----------------------------------------------------
// USERS HELPER
// ----------------------------------------------------
export async function getOrCreateUser(uid: string, email: string, displayName?: string, photoUrl?: string): Promise<User> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('users')
      .select('*')
      .eq('uid', uid)
      .single();

    if (error || !data) {
      const { data: newUser, error: insertError } = await getSupabaseAdmin()
        .from('users')
        .insert({
          uid,
          email,
          display_name: displayName || null,
          photo_url: photoUrl || null,
          role: 'donor',
        })
        .select()
        .single();

      if (insertError || !newUser) {
        throw new Error('Gagal memproses data pengguna.');
      }
      return mapUser(newUser);
    }

    const { data: updatedUser, error: updateError } = await getSupabaseAdmin()
      .from('users')
      .update({
        email,
        display_name: displayName || data.display_name,
        photo_url: photoUrl || data.photo_url,
        updated_at: new Date().toISOString(),
      })
      .eq('uid', uid)
      .select()
      .single();

    if (updateError || !updatedUser) {
      throw new Error('Gagal memproses data pengguna.');
    }
    return mapUser(updatedUser);
  } catch (error) {
    console.error('Error in getOrCreateUser:', error);
    throw new Error('Gagal memproses data pengguna.', { cause: error });
  }
}

function mapUser(row: Record<string, any>): User {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.display_name,
    photoUrl: row.photo_url,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ----------------------------------------------------
// CAMPAIGNS HELPERS
// ----------------------------------------------------
export async function getCampaignsFromDb(): Promise<Campaign[]> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return (data || []).map((r: Record<string, any>) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      category: r.category,
      shortDesc: r.short_desc,
      storyHtml: r.story_html,
      targetAmount: Number(r.target_amount),
      collectedAmount: Number(r.collected_amount),
      donorCount: r.donor_count,
      daysLeft: r.days_left,
      endDate: r.end_date,
      imageUrl: r.image_url,
      galleryImages: r.gallery_images || [],
      organizer: r.organizer,
      isVerified: r.is_verified,
      isFeatured: r.is_featured,
      status: r.status,
      location: r.location,
      updates: r.updates || [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (error) {
    console.error('Database query failed for campaigns:', error);
    throw new Error('Gagal mengambil daftar program donasi.', { cause: error });
  }
}

export async function upsertCampaignInDb(campaign: Campaign) {
  try {
    const payload = {
      id: campaign.id,
      title: campaign.title,
      slug: campaign.slug,
      category: campaign.category,
      short_desc: campaign.shortDesc,
      story_html: campaign.storyHtml,
      target_amount: campaign.targetAmount.toString(),
      collected_amount: campaign.collectedAmount.toString(),
      donor_count: campaign.donorCount,
      days_left: campaign.daysLeft,
      end_date: campaign.endDate,
      image_url: campaign.imageUrl,
      gallery_images: campaign.galleryImages || [],
      organizer: campaign.organizer,
      is_verified: campaign.isVerified,
      is_featured: campaign.isFeatured,
      status: campaign.status,
      location: campaign.location,
      updates: campaign.updates || [],
      updated_at: new Date().toISOString(),
    };

    const { error } = await getSupabaseAdmin()
      .from('campaigns')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database upsert failed for campaign:', error);
    throw new Error('Gagal menyimpan program donasi ke database.', { cause: error });
  }
}

export async function deleteCampaignInDb(id: string) {
  try {
    const { error } = await getSupabaseAdmin().from('campaigns').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database delete failed for campaign:', error);
    throw new Error('Gagal menghapus program donasi dari database.', { cause: error });
  }
}

// ----------------------------------------------------
// DONATIONS HELPERS
// ----------------------------------------------------
export async function getDonationsFromDb(): Promise<Donation[]> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('donations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return (data || []).map((r: Record<string, any>) => ({
      id: r.id,
      invoiceCode: r.invoice_code,
      campaignId: r.campaign_id,
      campaignTitle: r.campaign_title,
      donorName: r.donor_name,
      donorEmail: r.donor_email,
      donorPhone: r.donor_phone || '',
      isAnonymous: r.is_anonymous,
      amount: Number(r.amount),
      uniqueCode: r.unique_code,
      totalAmount: Number(r.total_amount),
      paymentMethod: r.payment_method,
      paymentChannelId: r.payment_channel_id,
      paymentChannelName: r.payment_channel_name,
      paymentStatus: r.payment_status,
      doa: r.doa || undefined,
      paymentDetails: r.payment_details || {},
      createdAt: r.created_at,
      paidAt: r.paid_at || undefined,
    }));
  } catch (error) {
    console.error('Database query failed for donations:', error);
    throw new Error('Gagal mengambil daftar donasi.', { cause: error });
  }
}

export async function createDonationInDb(donation: Donation) {
  try {
    const { error } = await getSupabaseAdmin().from('donations').insert({
      id: donation.id,
      invoice_code: donation.invoiceCode,
      campaign_id: donation.campaignId,
      campaign_title: donation.campaignTitle,
      donor_name: donation.donorName,
      donor_email: donation.donorEmail,
      donor_phone: donation.donorPhone || '',
      is_anonymous: donation.isAnonymous,
      amount: donation.amount.toString(),
      unique_code: donation.uniqueCode,
      total_amount: donation.totalAmount.toString(),
      payment_method: donation.paymentMethod,
      payment_channel_id: donation.paymentChannelId,
      payment_channel_name: donation.paymentChannelName,
      payment_status: donation.paymentStatus,
      doa: donation.doa || null,
      payment_details: donation.paymentDetails || {},
      created_at: donation.createdAt,
      paid_at: donation.paidAt || null,
    });

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database insert failed for donation:', error);
    throw new Error('Gagal mencatat donasi ke database.', { cause: error });
  }
}

export async function updateDonationStatusInDb(
  donationId: string,
  newStatus: 'pending' | 'success' | 'expired' | 'failed',
  paidAt?: string
) {
  try {
    const { data: existing, error: fetchError } = await getSupabaseAdmin()
      .from('donations')
      .select('*')
      .eq('id', donationId)
      .single();

    if (fetchError || !existing) {
      throw new Error('Donasi tidak ditemukan.');
    }

    const prevStatus = existing.payment_status;
    const updatePayload: Record<string, any> = {
      payment_status: newStatus,
      paid_at: paidAt ? paidAt : newStatus === 'success' ? new Date().toISOString() : null,
    };

    const { error: updateError } = await getSupabaseAdmin()
      .from('donations')
      .update(updatePayload)
      .eq('id', donationId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    if (prevStatus !== 'success' && newStatus === 'success') {
      const donationAmount = Number(existing.amount);
      const { data: camp, error: campError } = await getSupabaseAdmin()
        .from('campaigns')
        .select('*')
        .eq('id', existing.campaign_id)
        .single();

      if (campError || !camp) {
        return;
      }

      const newCollected = Number(camp.collected_amount) + donationAmount;
      const newDonorCount = camp.donor_count + 1;
      const newStatus = newCollected >= Number(camp.target_amount) ? 'completed' : camp.status;

      const { error: campUpdateError } = await getSupabaseAdmin()
        .from('campaigns')
        .update({
          collected_amount: newCollected.toString(),
          donor_count: newDonorCount,
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.campaign_id);

      if (campUpdateError) {
        console.error('Error updating campaign after donation success:', campUpdateError);
      }
    }
  } catch (error) {
    console.error('Database update failed for donation status:', error);
    throw new Error('Gagal memperbarui status donasi di database.', { cause: error });
  }
}

// ----------------------------------------------------
// DISBURSEMENTS HELPERS
// ----------------------------------------------------
export async function getDisbursementsFromDb(): Promise<Disbursement[]> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('disbursements')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return (data || []).map((r: Record<string, any>) => ({
      id: r.id,
      receiptNumber: r.receipt_number,
      campaignId: r.campaign_id,
      campaignTitle: r.campaign_title,
      category: r.category,
      title: r.title,
      amount: Number(r.amount),
      date: r.date,
      recipient: r.recipient,
      location: r.location,
      description: r.description,
      proofImages: r.proof_images || [],
      status: r.status,
      verifiedBy: r.verified_by,
      auditNotes: r.audit_notes || undefined,
      createdAt: r.created_at,
    }));
  } catch (error) {
    console.error('Database query failed for disbursements:', error);
    throw new Error('Gagal mengambil daftar penyaluran donasi.', { cause: error });
  }
}

export async function createDisbursementInDb(disb: Disbursement) {
  try {
    const { error } = await getSupabaseAdmin().from('disbursements').insert({
      id: disb.id,
      receipt_number: disb.receiptNumber,
      campaign_id: disb.campaignId,
      campaign_title: disb.campaignTitle,
      category: disb.category,
      title: disb.title,
      amount: disb.amount.toString(),
      date: disb.date,
      recipient: disb.recipient,
      location: disb.location,
      description: disb.description,
      proof_images: disb.proofImages || [],
      status: disb.status,
      verified_by: disb.verifiedBy,
      audit_notes: disb.auditNotes || null,
    });

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database insert failed for disbursement:', error);
    throw new Error('Gagal mencatat penyaluran ke database.', { cause: error });
  }
}

export async function deleteDisbursementInDb(id: string) {
  try {
    const { error } = await getSupabaseAdmin().from('disbursements').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database delete failed for disbursement:', error);
    throw new Error('Gagal menghapus penyaluran dari database.', { cause: error });
  }
}

// ----------------------------------------------------
// PRAYERS HELPERS
// ----------------------------------------------------
export async function getPrayersFromDb(): Promise<DonorPrayer[]> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('prayers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return (data || []).map((r: Record<string, any>) => ({
      id: r.id,
      donationId: r.donation_id,
      donorName: r.donor_name,
      campaignTitle: r.campaign_title,
      amount: Number(r.amount),
      doa: r.doa,
      likesCount: r.likes_count,
      createdAt: r.created_at,
    }));
  } catch (error) {
    console.error('Database query failed for prayers:', error);
    throw new Error('Gagal mengambil daftar doa donatur.', { cause: error });
  }
}

export async function createPrayerInDb(prayer: DonorPrayer) {
  try {
    const { error } = await getSupabaseAdmin().from('prayers').insert({
      id: prayer.id,
      donation_id: prayer.donationId,
      donor_name: prayer.donorName,
      campaign_title: prayer.campaignTitle,
      amount: prayer.amount.toString(),
      doa: prayer.doa,
      likes_count: prayer.likesCount || 0,
      created_at: prayer.createdAt,
    });

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database insert failed for prayer:', error);
    throw new Error('Gagal menyimpan doa donatur ke database.', { cause: error });
  }
}

export async function toggleLikePrayerInDb(prayerId: string, newCount: number) {
  try {
    const { error } = await getSupabaseAdmin()
      .from('prayers')
      .update({ likes_count: newCount })
      .eq('id', prayerId);

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database update failed for prayer like:', error);
    throw new Error('Gagal memperbarui like doa di database.', { cause: error });
  }
}

// ----------------------------------------------------
// SETTINGS HELPERS
// ----------------------------------------------------
export async function getSettingsFromDb(): Promise<AppSettings> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('app_settings')
      .select('value')
      .eq('key', 'global_settings')
      .single();

    if (error || !data) {
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...(data.value as any) };
  } catch (error) {
    console.error('Database query failed for settings:', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettingsInDb(settings: AppSettings) {
  try {
    const { error } = await getSupabaseAdmin()
      .from('app_settings')
      .upsert({
        key: 'global_settings',
        value: settings as any,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });

    if (error) {
      throw new Error(error.message);
    }
  } catch (error) {
    console.error('Database save failed for settings:', error);
    throw new Error('Gagal menyimpan pengaturan ke database.', { cause: error });
  }
}

// ----------------------------------------------------
// AUTOMATIC DATABASE SEEDING
// ----------------------------------------------------
export async function seedDatabaseIfEmpty() {
  try {
    const { count, error } = await getSupabaseAdmin()
      .from('campaigns')
      .select('*', { count: 'exact', head: true });

    const campaignCount = count || 0;
    if (campaignCount === 0) {
      console.log('Database empty: Seeding default campaigns, disbursements, prayers, and settings...');

      await saveSettingsInDb(DEFAULT_SETTINGS);

      for (const camp of INITIAL_CAMPAIGNS) {
        await upsertCampaignInDb(camp);
      }

      for (const disb of INITIAL_DISBURSEMENTS) {
        await createDisbursementInDb(disb);
      }

      for (const prayer of INITIAL_PRAYERS) {
        await createPrayerInDb(prayer);
      }

      console.log('Database initial seeding completed successfully!');
    }
  } catch (err) {
    console.error('Automatic seed error (non-fatal):', err);
  }
}
