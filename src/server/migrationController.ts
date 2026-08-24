import { Request, Response } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.ts';
import {
  getCampaignsFromDb,
  getDonationsFromDb,
  getDisbursementsFromDb,
  getPrayersFromDb,
  getSettingsFromDb,
} from '../db/queries.ts';

interface StatementResult {
  index: number;
  statementSnippet: string;
  commandType: string;
  durationMs: number;
  rowCount: number;
  status: 'success' | 'error';
  errorMessage?: string;
}

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inLineComment = false;
  let inBlockComment = false;
  let inDollarQuote: string | null = null;

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const nextChar = sql[i + 1] || '';

    if (!inSingleQuote && !inDoubleQuote && !inDollarQuote && !inBlockComment && char === '-' && nextChar === '-') {
      inLineComment = true;
      i++;
      continue;
    }
    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
      }
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && !inDollarQuote && !inLineComment && char === '/' && nextChar === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (inBlockComment) {
      if (char === '*' && nextChar === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }

    if (char === "'" && !inDoubleQuote && !inDollarQuote) {
      if (inSingleQuote && nextChar === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      current += char;
      continue;
    }

    if (char === '"' && !inSingleQuote && !inDollarQuote) {
      inDoubleQuote = !inDoubleQuote;
      current += char;
      continue;
    }

    if (char === '$' && !inSingleQuote && !inDoubleQuote) {
      const match = sql.slice(i).match(/^\$([a-zA-Z0-9_]*)\$/);
      if (match) {
        const tag = match[0];
        if (!inDollarQuote) {
          inDollarQuote = tag;
          current += tag;
          i += tag.length - 1;
          continue;
        } else if (inDollarQuote === tag) {
          inDollarQuote = null;
          current += tag;
          i += tag.length - 1;
          continue;
        }
      }
    }

    if (char === ';' && !inSingleQuote && !inDoubleQuote && !inDollarQuote) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
      continue;
    }

    current += char;
  }

  const finalTrimmed = current.trim();
  if (finalTrimmed.length > 0) {
    statements.push(finalTrimmed);
  }

  return statements;
}

function getCommandType(statement: string): string {
  const firstWord = statement.trim().split(/\s+/)[0]?.toUpperCase() || 'UNKNOWN';
  if (['CREATE', 'ALTER', 'DROP', 'INSERT', 'UPDATE', 'DELETE', 'SELECT', 'TRUNCATE', 'GRANT', 'REVOKE', 'DO', 'BEGIN', 'COMMIT', 'ROLLBACK', 'SET'].includes(firstWord)) {
    return firstWord;
  }
  return 'QUERY';
}

export async function getDbStatusHandler(_req: Request, res: Response) {
  try {
    const { data: tablesData, error: tablesError } = await getSupabaseAdmin()
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .eq('table_type', 'BASE TABLE')
      .order('table_name');

    if (tablesError) {
      throw new Error(tablesError.message);
    }

    const tables = [];
    for (const row of tablesData || []) {
      const tableName = row.table_name;
      const { count, error: countError } = await getSupabaseAdmin()
        .from(tableName)
        .select('*', { count: 'exact', head: true });

      const { data: columnsData, error: columnsError } = await getSupabaseAdmin()
        .from('information_schema.columns')
        .select('column_name, data_type, is_nullable')
        .eq('table_schema', 'public')
        .eq('table_name', tableName)
        .order('ordinal_position');

      tables.push({
        name: tableName,
        rowCount: count || 0,
        columns: (columnsData || []).map((c: Record<string, any>) => ({
          name: c.column_name,
          type: c.data_type,
          nullable: c.is_nullable === 'YES',
        })),
      });
    }

    res.json({
      engine: 'Supabase / PostgreSQL',
      database: 'Supabase PostgreSQL',
      version: 'Supabase PostgreSQL',
      size: 'N/A (managed)',
      tablesCount: tables.length,
      tables,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error fetching db status:', error);
    res.status(500).json({ error: error.message || 'Gagal memeriksa status database' });
  }
}

export async function executeSqlMigrationHandler(req: Request, res: Response) {
  const { sql: sqlContent, mode = 'execute', rollbackOnError = true } = req.body;

  if (!sqlContent || typeof sqlContent !== 'string' || sqlContent.trim().length === 0) {
    return res.status(400).json({ error: 'File SQL atau isi skrip SQL tidak boleh kosong.' });
  }

  const isDryRun = mode === 'dry_run';
  const statements = splitSqlStatements(sqlContent);

  if (statements.length === 0) {
    return res.status(400).json({ error: 'Tidak ditemukan statement SQL yang valid dalam file.' });
  }

  const results: StatementResult[] = [];
  let totalDurationMs = 0;
  let hasError = false;
  let firstErrorMessage = '';
  const affectedTablesSet = new Set<string>();

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    const cmdType = getCommandType(stmt);
    const startTime = performance.now();

    const tableMatch = stmt.match(/(?:FROM|INTO|UPDATE|TABLE|EXISTS)\s+"?([a-zA-Z0-9_]+)"?/i);
    if (tableMatch && tableMatch[1]) {
      affectedTablesSet.add(tableMatch[1].toLowerCase());
    }

    try {
      const { data, error } = await getSupabaseAdmin().rpc('exec_sql', { sql: stmt });
      const duration = Math.round(performance.now() - startTime);
      totalDurationMs += duration;

      const snippet = stmt.length > 100 ? stmt.substring(0, 100) + '...' : stmt;

      if (error) {
        hasError = true;
        firstErrorMessage = error.message || 'SQL execution error';
        if (error.message?.includes('function') && error.message?.includes('does not exist')) {
          firstErrorMessage = 'Fungsi exec_sql belum dibuat di database Supabase. Buat fungsi PostgreSQL exec_sql(text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER terlebih dahulu.';
        }
        results.push({
          index: i + 1,
          statementSnippet: snippet,
          commandType: cmdType,
          durationMs: duration,
          rowCount: 0,
          status: 'error',
          errorMessage: firstErrorMessage,
        });
      } else {
        results.push({
          index: i + 1,
          statementSnippet: snippet,
          commandType: cmdType,
          durationMs: duration,
          rowCount: 0,
          status: 'success',
        });
      }
    } catch (err: any) {
      const duration = Math.round(performance.now() - startTime);
      totalDurationMs += duration;
      hasError = true;
      firstErrorMessage = err.message || 'SQL execution error';

      const snippet = stmt.length > 100 ? stmt.substring(0, 100) + '...' : stmt;
      results.push({
        index: i + 1,
        statementSnippet: snippet,
        commandType: cmdType,
        durationMs: duration,
        rowCount: 0,
        status: 'error',
        errorMessage: err.message,
      });

      if (rollbackOnError) {
        break;
      }
    }
  }

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  if (hasError) {
    return res.status(422).json({
      success: false,
      isDryRun,
      error: `Gagal pada statement: ${firstErrorMessage}`,
      totalStatements: statements.length,
      executedCount: results.length,
      successCount,
      errorCount,
      totalDurationMs,
      results,
      affectedTables: Array.from(affectedTablesSet),
    });
  }

  return res.json({
    success: true,
    isDryRun,
    summary: isDryRun
      ? `Validasi Dry-Run Berhasil! ${successCount} statement valid dan siap dieksekusi.`
      : `Migrasi Berhasil! ${successCount} statement sukses dieksekusi dalam ${totalDurationMs} ms.`,
    totalStatements: statements.length,
    executedCount: results.length,
    successCount,
    errorCount,
    totalDurationMs,
    affectedTables: Array.from(affectedTablesSet),
    results,
  });
}

export async function exportSqlDumpHandler(_req: Request, res: Response) {
  try {
    const [settings, campaignsList, donationsList, disbursementsList, prayersList] = await Promise.all([
      getSettingsFromDb(),
      getCampaignsFromDb(),
      getDonationsFromDb(),
      getDisbursementsFromDb(),
      getPrayersFromDb(),
    ]);

    const timestamp = new Date().toISOString();
    let sql = `-- ==========================================================\n`;
    sql += `-- Sahabat Jariyah - Supabase PostgreSQL Database Dump\n`;
    sql += `-- Generated At: ${timestamp}\n`;
    sql += `-- Engine: Supabase / PostgreSQL\n`;
    sql += `-- ==========================================================\n\n`;

    sql += `-- Schema & Tables Creation\n`;
    sql += `CREATE TABLE IF NOT EXISTS "app_settings" (\n`;
    sql += `  "key" text PRIMARY KEY NOT NULL,\n`;
    sql += `  "value" jsonb NOT NULL,\n`;
    sql += `  "updated_at" timestamp DEFAULT now() NOT NULL\n`;
    sql += `);\n\n`;

    sql += `CREATE TABLE IF NOT EXISTS "campaigns" (\n`;
    sql += `  "id" text PRIMARY KEY NOT NULL,\n`;
    sql += `  "title" text NOT NULL,\n`;
    sql += `  "slug" text NOT NULL UNIQUE,\n`;
    sql += `  "category" text NOT NULL,\n`;
    sql += `  "short_desc" text NOT NULL,\n`;
    sql += `  "story_html" text NOT NULL,\n`;
    sql += `  "target_amount" numeric(15, 2) NOT NULL,\n`;
    sql += `  "collected_amount" numeric(15, 2) DEFAULT '0' NOT NULL,\n`;
    sql += `  "donor_count" integer DEFAULT 0 NOT NULL,\n`;
    sql += `  "days_left" integer DEFAULT 30 NOT NULL,\n`;
    sql += `  "end_date" text NOT NULL,\n`;
    sql += `  "image_url" text NOT NULL,\n`;
    sql += `  "gallery_images" jsonb DEFAULT '[]'::jsonb NOT NULL,\n`;
    sql += `  "organizer" jsonb NOT NULL,\n`;
    sql += `  "is_verified" boolean DEFAULT true NOT NULL,\n`;
    sql += `  "is_featured" boolean DEFAULT false NOT NULL,\n`;
    sql += `  "status" text DEFAULT 'active' NOT NULL,\n`;
    sql += `  "location" text DEFAULT 'Indonesia' NOT NULL,\n`;
    sql += `  "updates" jsonb DEFAULT '[]'::jsonb NOT NULL,\n`;
    sql += `  "created_at" timestamp DEFAULT now() NOT NULL,\n`;
    sql += `  "updated_at" timestamp DEFAULT now() NOT NULL\n`;
    sql += `);\n\n`;

    sql += `CREATE TABLE IF NOT EXISTS "donations" (\n`;
    sql += `  "id" text PRIMARY KEY NOT NULL,\n`;
    sql += `  "invoice_code" text NOT NULL UNIQUE,\n`;
    sql += `  "campaign_id" text NOT NULL,\n`;
    sql += `  "campaign_title" text NOT NULL,\n`;
    sql += `  "donor_name" text NOT NULL,\n`;
    sql += `  "donor_email" text NOT NULL,\n`;
    sql += `  "donor_phone" text DEFAULT '' NOT NULL,\n`;
    sql += `  "is_anonymous" boolean DEFAULT false NOT NULL,\n`;
    sql += `  "amount" numeric(15, 2) NOT NULL,\n`;
    sql += `  "unique_code" integer DEFAULT 0 NOT NULL,\n`;
    sql += `  "total_amount" numeric(15, 2) NOT NULL,\n`;
    sql += `  "payment_method" text NOT NULL,\n`;
    sql += `  "payment_channel_id" text NOT NULL,\n`;
    sql += `  "payment_channel_name" text NOT NULL,\n`;
    sql += `  "payment_status" text DEFAULT 'pending' NOT NULL,\n`;
    sql += `  "doa" text,\n`;
    sql += `  "payment_details" jsonb DEFAULT '{}'::jsonb NOT NULL,\n`;
    sql += `  "created_at" timestamp DEFAULT now() NOT NULL,\n`;
    sql += `  "paid_at" timestamp\n`;
    sql += `);\n\n`;

    sql += `CREATE TABLE IF NOT EXISTS "disbursements" (\n`;
    sql += `  "id" text PRIMARY KEY NOT NULL,\n`;
    sql += `  "receipt_number" text NOT NULL,\n`;
    sql += `  "campaign_id" text NOT NULL,\n`;
    sql += `  "campaign_title" text NOT NULL,\n`;
    sql += `  "category" text NOT NULL,\n`;
    sql += `  "title" text NOT NULL,\n`;
    sql += `  "amount" numeric(15, 2) NOT NULL,\n`;
    sql += `  "date" text NOT NULL,\n`;
    sql += `  "recipient" text NOT NULL,\n`;
    sql += `  "location" text NOT NULL,\n`;
    sql += `  "description" text NOT NULL,\n`;
    sql += `  "proof_images" jsonb DEFAULT '[]'::jsonb NOT NULL,\n`;
    sql += `  "status" text DEFAULT 'verified' NOT NULL,\n`;
    sql += `  "verified_by" text DEFAULT 'Admin Yayasan' NOT NULL,\n`;
    sql += `  "audit_notes" text,\n`;
    sql += `  "created_at" timestamp DEFAULT now() NOT NULL\n`;
    sql += `);\n\n`;

    sql += `CREATE TABLE IF NOT EXISTS "prayers" (\n`;
    sql += `  "id" text PRIMARY KEY NOT NULL,\n`;
    sql += `  "donation_id" text NOT NULL,\n`;
    sql += `  "donor_name" text NOT NULL,\n`;
    sql += `  "campaign_title" text NOT NULL,\n`;
    sql += `  "amount" numeric(15, 2) NOT NULL,\n`;
    sql += `  "doa" text NOT NULL,\n`;
    sql += `  "likes_count" integer DEFAULT 0 NOT NULL,\n`;
    sql += `  "created_at" timestamp DEFAULT now() NOT NULL\n`;
    sql += `);\n\n`;

    sql += `-- Data: Settings\n`;
    const settingsJsonEscaped = JSON.stringify(settings).replace(/'/g, "''");
    sql += `INSERT INTO "app_settings" ("key", "value", "updated_at") VALUES ('global_settings', '${settingsJsonEscaped}'::jsonb, now())\n`;
    sql += `ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updated_at" = now();\n\n`;

    sql += `-- Data: Campaigns (${campaignsList.length} rows)\n`;
    for (const c of campaignsList) {
      const titleEsc = c.title.replace(/'/g, "''");
      const slugEsc = c.slug.replace(/'/g, "''");
      const shortDescEsc = c.shortDesc.replace(/'/g, "''");
      const storyEsc = c.storyHtml.replace(/'/g, "''");
      const imgEsc = c.imageUrl.replace(/'/g, "''");
      const locEsc = (c.location || 'Indonesia').replace(/'/g, "''");
      const organizerJson = JSON.stringify(c.organizer || {}).replace(/'/g, "''");
      const galleryJson = JSON.stringify(c.galleryImages || []).replace(/'/g, "''");
      const updatesJson = JSON.stringify(c.updates || []).replace(/'/g, "''");

      sql += `INSERT INTO "campaigns" ("id", "title", "slug", "category", "short_desc", "story_html", "target_amount", "collected_amount", "donor_count", "days_left", "end_date", "image_url", "gallery_images", "organizer", "is_verified", "is_featured", "status", "location", "updates")\n`;
      sql += `VALUES ('${c.id}', '${titleEsc}', '${slugEsc}', '${c.category}', '${shortDescEsc}', '${storyEsc}', ${c.targetAmount}, ${c.collectedAmount}, ${c.donorCount}, ${c.daysLeft}, '${c.endDate}', '${imgEsc}', '${galleryJson}'::jsonb, '${organizerJson}'::jsonb, ${c.isVerified}, ${c.isFeatured}, '${c.status}', '${locEsc}', '${updatesJson}'::jsonb)\n`;
      sql += `ON CONFLICT ("id") DO UPDATE SET "title" = EXCLUDED."title", "collected_amount" = EXCLUDED."collected_amount", "donor_count" = EXCLUDED."donor_count", "status" = EXCLUDED."status", "updated_at" = now();\n`;
    }
    sql += `\n`;

    sql += `-- Data: Donations (${donationsList.length} rows)\n`;
    for (const d of donationsList) {
      const invEsc = d.invoiceCode.replace(/'/g, "''");
      const titleEsc = d.campaignTitle.replace(/'/g, "''");
      const nameEsc = d.donorName.replace(/'/g, "''");
      const emailEsc = d.donorEmail.replace(/'/g, "''");
      const phoneEsc = (d.donorPhone || '').replace(/'/g, "''");
      const doaEsc = d.doa ? `'${d.doa.replace(/'/g, "''")}'` : 'NULL';
      const channelNameEsc = d.paymentChannelName.replace(/'/g, "''");
      const detailsJson = JSON.stringify(d.paymentDetails || {}).replace(/'/g, "''");
      const paidAtSql = d.paidAt ? `'${d.paidAt}'::timestamp` : 'NULL';

      sql += `INSERT INTO "donations" ("id", "invoice_code", "campaign_id", "campaign_title", "donor_name", "donor_email", "donor_phone", "is_anonymous", "amount", "unique_code", "total_amount", "payment_method", "payment_channel_id", "payment_channel_name", "payment_status", "doa", "payment_details", "created_at", "paid_at")\n`;
      sql += `VALUES ('${d.id}', '${invEsc}', '${d.campaignId}', '${titleEsc}', '${nameEsc}', '${emailEsc}', '${phoneEsc}', ${d.isAnonymous}, ${d.amount}, ${d.uniqueCode}, ${d.totalAmount}, '${d.paymentMethod}', '${d.paymentChannelId}', '${channelNameEsc}', '${d.paymentStatus}', ${doaEsc}, '${detailsJson}'::jsonb, '${d.createdAt}'::timestamp, ${paidAtSql})\n`;
      sql += `ON CONFLICT ("id") DO NOTHING;\n`;
    }
    sql += `\n`;

    sql += `-- Data: Disbursements (${disbursementsList.length} rows)\n`;
    for (const disb of disbursementsList) {
      const recEsc = disb.receiptNumber.replace(/'/g, "''");
      const titleEsc = disb.title.replace(/'/g, "''");
      const campTitleEsc = disb.campaignTitle.replace(/'/g, "''");
      const recipientEsc = disb.recipient.replace(/'/g, "''");
      const locEsc = disb.location.replace(/'/g, "''");
      const descEsc = disb.description.replace(/'/g, "''");
      const verByEsc = disb.verifiedBy.replace(/'/g, "''");
      const auditNotesEsc = disb.auditNotes ? `'${disb.auditNotes.replace(/'/g, "''")}'` : 'NULL';
      const proofsJson = JSON.stringify(disb.proofImages || []).replace(/'/g, "''");

      sql += `INSERT INTO "disbursements" ("id", "receipt_number", "campaign_id", "campaign_title", "category", "title", "amount", "date", "recipient", "location", "description", "proof_images", "status", "verified_by", "audit_notes")\n`;
      sql += `VALUES ('${disb.id}', '${recEsc}', '${disb.campaignId}', '${campTitleEsc}', '${disb.category}', '${titleEsc}', ${disb.amount}, '${disb.date}', '${recipientEsc}', '${locEsc}', '${descEsc}', '${proofsJson}'::jsonb, '${disb.status}', '${verByEsc}', ${auditNotesEsc})\n`;
      sql += `ON CONFLICT ("id") DO NOTHING;\n`;
    }
    sql += `\n`;

    sql += `-- Data: Prayers (${prayersList.length} rows)\n`;
    for (const p of prayersList) {
      const nameEsc = p.donorName.replace(/'/g, "''");
      const campEsc = p.campaignTitle.replace(/'/g, "''");
      const doaEsc = p.doa.replace(/'/g, "''");

      sql += `INSERT INTO "prayers" ("id", "donation_id", "donor_name", "campaign_title", "amount", "doa", "likes_count", "created_at")\n`;
      sql += `VALUES ('${p.id}', '${p.donationId}', '${nameEsc}', '${campEsc}', ${p.amount}, '${doaEsc}', ${p.likesCount || 0}, '${p.createdAt}'::timestamp)\n`;
      sql += `ON CONFLICT ("id") DO NOTHING;\n`;
    }

    const filename = `sahabat_jariyah_supabase_dump_${new Date().toISOString().replace(/[:.]/g, '-')}.sql`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(sql);
  } catch (error: any) {
    console.error('Error generating SQL dump:', error);
    res.status(500).json({ error: error.message || 'Gagal membuat file export SQL dump' });
  }
}
