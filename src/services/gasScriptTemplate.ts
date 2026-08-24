/**
 * Google Apps Script Full Backend & Database Script for Sahabat Jariyah
 * Automatically sets up sheets, headers, columns, number formats, and live syncing.
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * ============================================================================
 * SAHABAT JARIYAH - BACKEND & DATABASE GOOGLE APPS SCRIPT (LIVE DATABASE)
 * ============================================================================
 * 
 * CARA PEMASANGAN:
 * 1. Buka https://sheets.new di browser Anda (Google Sheets baru).
 * 2. Klik menu 'Extensions' (Ekstensi) > 'Apps Script'.
 * 3. Hapus semua kode yang ada di 'Code.gs', lalu tempelkan seluruh kode ini.
 * 4. Klik tombol 'Save' (ikon disket) atau Ctrl + S.
 * 5. Klik tombol biru 'Deploy' (Terapkan) di kanan atas > 'New deployment' (Penerapan baru).
 * 6. Klik ikon gerigi (Select type) > Pilih 'Web app'.
 * 7. Konfigurasi:
 *    - Description: Backend Sahabat Jariyah
 *    - Execute as: Me (email Anda)
 *    - Who has access: Anyone (Siapa saja)  <-- PENTING!
 * 8. Klik 'Deploy', berikan izin akses (Review Permissions > Advanced > Go to Untitled project).
 * 9. Salin 'Web app URL' (akhiran /exec) dan tempel ke Pengaturan Admin Sahabat Jariyah.
 * ============================================================================
 */

// Handle GET Requests (Health Check, Ping, Live Data Fetching)
function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    initDatabaseSheets(ss);

    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';

    if (action === 'ping') {
      return createJsonResponse({
        status: 'success',
        message: 'Koneksi ke Google Apps Script & Google Sheets Berhasil & Aktif!',
        timestamp: new Date().toISOString(),
        spreadsheetName: ss.getName()
      });
    }

    if (action === 'fetchLiveFullData') {
      var liveData = getFullDataFromSheets(ss);
      return createJsonResponse({
        status: 'success',
        message: 'Data live database berhasil diambil dari Google Sheets',
        isInitialized: true,
        isEmpty: liveData.isEmpty,
        data: liveData.data
      });
    }

    if (action === 'initSheets') {
      return createJsonResponse({
        status: 'success',
        message: 'Struktur sheet dan kolom database berhasil diinisialisasi otomatis!'
      });
    }

    return createJsonResponse({
      status: 'success',
      message: 'Backend Google Apps Script Sahabat Jariyah Aktif!',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return createJsonResponse({
      status: 'error',
      message: 'Terjadi kendala pada doGet: ' + err.toString()
    });
  }
}

// Handle POST Requests (Sync, Create Donation, Update Status, Save Campaign, etc.)
function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    initDatabaseSheets(ss);

    if (!e || !e.postData || !e.postData.contents) {
      return createJsonResponse({ status: 'error', message: 'Payload data kosong.' });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return createJsonResponse({ status: 'error', message: 'Gagal parse JSON payload: ' + parseErr.toString() });
    }

    var action = payload.action;
    var data = payload.data;

    logSystemActivity(ss, action, 'PROCESSING', 'Menerima permintaan aksi ' + action);

    if (action === 'syncFullData') {
      saveFullDataToSheets(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Sinkronisasi database penuh berhasil');
      return createJsonResponse({
        status: 'success',
        message: 'Seluruh database berhasil disinkronkan dan disimpan rapi ke Google Sheets!'
      });
    }

    if (action === 'fetchLiveFullData') {
      var fullData = getFullDataFromSheets(ss);
      return createJsonResponse({
        status: 'success',
        message: 'Data live database berhasil diambil',
        isEmpty: fullData.isEmpty,
        data: fullData.data
      });
    }

    if (action === 'createDonation') {
      appendDonationRow(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Donasi baru tercatat: ' + (data.invoiceCode || data.id));
      return createJsonResponse({ status: 'success', message: 'Transaksi donasi berhasil dicatat ke Google Sheets!' });
    }

    if (action === 'updateDonationStatus') {
      updateDonationStatusInSheet(ss, data.donationId, data.newStatus, data.paidAt);
      logSystemActivity(ss, action, 'SUCCESS', 'Status donasi ' + data.donationId + ' diubah ke ' + data.newStatus);
      return createJsonResponse({ status: 'success', message: 'Status donasi berhasil diperbarui di Google Sheets!' });
    }

    if (action === 'saveCampaign') {
      upsertCampaignInSheet(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Program donasi disimpan: ' + (data.title || data.id));
      return createJsonResponse({ status: 'success', message: 'Program donasi berhasil disimpan ke Google Sheets!' });
    }

    if (action === 'deleteCampaign') {
      deleteItemFromSheet(ss, 'Campaigns', 'ID Program', data.id);
      logSystemActivity(ss, action, 'SUCCESS', 'Program donasi dihapus: ' + data.id);
      return createJsonResponse({ status: 'success', message: 'Program donasi berhasil dihapus dari Google Sheets!' });
    }

    if (action === 'createDisbursement') {
      appendDisbursementRow(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Laporan penyaluran dicatat: ' + (data.title || data.id));
      return createJsonResponse({ status: 'success', message: 'Laporan penyaluran dana berhasil dicatat ke Google Sheets!' });
    }

    if (action === 'deleteDisbursement') {
      deleteItemFromSheet(ss, 'Disbursements', 'ID Penyaluran', data.id);
      logSystemActivity(ss, action, 'SUCCESS', 'Laporan penyaluran dihapus: ' + data.id);
      return createJsonResponse({ status: 'success', message: 'Laporan penyaluran berhasil dihapus dari Google Sheets!' });
    }

    if (action === 'saveSettings') {
      saveSettingsInSheet(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Pengaturan sistem diperbarui');
      return createJsonResponse({ status: 'success', message: 'Pengaturan berhasil diperbarui di Google Sheets!' });
    }

    if (action === 'addPrayer') {
      appendPrayerRow(ss, data);
      logSystemActivity(ss, action, 'SUCCESS', 'Doa donatur ditambahkan: ' + (data.donorName || data.id));
      return createJsonResponse({ status: 'success', message: 'Doa donatur berhasil disimpan di Google Sheets!' });
    }

    if (action === 'toggleLikePrayer') {
      updatePrayerLikesInSheet(ss, data.prayerId, data.likesCount);
      return createJsonResponse({ status: 'success', message: 'Jumlah suka doa berhasil diperbarui!' });
    }

    return createJsonResponse({
      status: 'success',
      message: 'Aksi ' + action + ' selesai diproses.'
    });
  } catch (err) {
    return createJsonResponse({
      status: 'error',
      message: 'Terjadi kesalahan sistem di doPost: ' + err.toString()
    });
  }
}

// Format Output to Clean JSON with Proper MIME type
function createJsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ----------------------------------------------------------------------------
// AUTOMATIC DATABASE SCHEMA & TABLE INITIALIZATION
// ----------------------------------------------------------------------------
function initDatabaseSheets(ss) {
  var sheetsConfig = [
    {
      name: 'Settings',
      headers: ['Kunci Pengaturan', 'Nilai Pengaturan (Value)', 'Keterangan', 'Terakhir Diperbarui']
    },
    {
      name: 'Campaigns',
      headers: ['ID Program', 'Judul Program', 'Kategori', 'Target Dana (Rp)', 'Terkumpul (Rp)', 'Jumlah Donatur', 'Status', 'Batas Waktu', 'Lokasi', 'Foto URL', 'Deskripsi Singkat', 'Data JSON Lengkap', 'Terakhir Diperbarui']
    },
    {
      name: 'Donations',
      headers: ['ID Transaksi', 'No Invoice', 'Waktu Donasi', 'Waktu Pembayaran', 'Nama Donatur', 'Email', 'No WhatsApp', 'Anonim', 'Program Donasi', 'Nominal (Rp)', 'Kode Unik', 'Total Bayar (Rp)', 'Metode', 'Kanal Pembayaran', 'Status Pembayaran', 'Doa Donatur', 'Data JSON Lengkap']
    },
    {
      name: 'Disbursements',
      headers: ['ID Penyaluran', 'Tanggal Penyaluran', 'Judul Penyaluran', 'Program Donasi', 'Nominal Tersalurkan (Rp)', 'Penerima Manfaat', 'Lokasi Penyaluran', 'Penanggung Jawab / Auditor', 'Deskripsi Lengkap', 'Foto Dokumentasi URL', 'Data JSON Lengkap']
    },
    {
      name: 'Prayers',
      headers: ['ID Doa', 'Waktu Doa', 'Nama Donatur', 'Program Donasi', 'Nominal (Rp)', 'Isi Doa & Harapan', 'Jumlah Aamiin / Suka', 'Data JSON Lengkap']
    },
    {
      name: 'SystemLogs',
      headers: ['Waktu Log', 'Aksi API', 'Status', 'Keterangan Log']
    }
  ];

  sheetsConfig.forEach(function(config) {
    var sheet = ss.getSheetByName(config.name);
    if (!sheet) {
      sheet = ss.insertSheet(config.name);
    }
    
    // Check if headers need setup
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(config.headers);
      formatHeaderRow(sheet, config.headers.length);
    }
  });

  // Remove default blank 'Sheet1' if customized sheets exist
  var defaultSheet1 = ss.getSheetByName('Sheet1');
  if (defaultSheet1 && ss.getSheets().length > 1 && defaultSheet1.getLastRow() === 0) {
    try { ss.deleteSheet(defaultSheet1); } catch(e) {}
  }
}

function formatHeaderRow(sheet, numCols) {
  var headerRange = sheet.getRange(1, 1, 1, numCols);
  headerRange.setBackground('#047857'); // Emerald Green
  headerRange.setFontColor('#FFFFFF');  // White Text
  headerRange.setFontWeight('bold');
  headerRange.setHorizontalAlignment('center');
  headerRange.setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);
  sheet.setFrozenRows(1);

  // Auto resize columns where possible
  for (var c = 1; c <= numCols; c++) {
    sheet.setColumnWidth(c, 160);
  }
}

// ----------------------------------------------------------------------------
// FULL DATA RETRIEVAL (GET)
// ----------------------------------------------------------------------------
function getFullDataFromSheets(ss) {
  var settings = getSettingsFromSheet(ss);
  var campaigns = getArrayFromSheet(ss, 'Campaigns');
  var donations = getArrayFromSheet(ss, 'Donations');
  var disbursements = getArrayFromSheet(ss, 'Disbursements');
  var prayers = getArrayFromSheet(ss, 'Prayers');

  var isEmpty = (!settings || Object.keys(settings).length === 0) &&
                campaigns.length === 0 &&
                donations.length === 0 &&
                disbursements.length === 0 &&
                prayers.length === 0;

  return {
    isEmpty: isEmpty,
    data: {
      settings: settings,
      campaigns: campaigns,
      donations: donations,
      disbursements: disbursements,
      prayers: prayers
    }
  };
}

// ----------------------------------------------------------------------------
// SETTINGS HELPERS
// ----------------------------------------------------------------------------
function saveSettingsInSheet(ss, settings) {
  if (!settings || typeof settings !== 'object') return;
  var sheet = ss.getSheetByName('Settings');
  if (!sheet) {
    sheet = ss.insertSheet('Settings');
  }
  sheet.clear();
  sheet.appendRow(['Kunci Pengaturan', 'Nilai Pengaturan (Value)', 'Keterangan', 'Terakhir Diperbarui']);
  formatHeaderRow(sheet, 4);

  var now = new Date().toISOString();
  for (var key in settings) {
    var val = settings[key];
    var strVal = (typeof val === 'object') ? JSON.stringify(val) : String(val);
    sheet.appendRow([key, strVal, 'Konfigurasi Sistem', now]);
  }
}

function getSettingsFromSheet(ss) {
  var sheet = ss.getSheetByName('Settings');
  if (!sheet) return null;
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return null;

  var settings = {};
  for (var i = 1; i < rows.length; i++) {
    var key = rows[i][0];
    var val = rows[i][1];
    if (!key) continue;

    if (val && typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
      try { val = JSON.parse(val); } catch(e) {}
    }
    settings[key] = val;
  }
  return settings;
}

// ----------------------------------------------------------------------------
// DATA ARRAY HELPERS (CAMPAIGNS, DONATIONS, DISBURSEMENTS, PRAYERS)
// ----------------------------------------------------------------------------
function saveFullDataToSheets(ss, data) {
  if (!data) return;
  if (data.settings) saveSettingsInSheet(ss, data.settings);
  if (data.campaigns && Array.isArray(data.campaigns)) saveCampaignsTable(ss, data.campaigns);
  if (data.donations && Array.isArray(data.donations)) saveDonationsTable(ss, data.donations);
  if (data.disbursements && Array.isArray(data.disbursements)) saveDisbursementsTable(ss, data.disbursements);
  if (data.prayers && Array.isArray(data.prayers)) savePrayersTable(ss, data.prayers);
}

function saveCampaignsTable(ss, items) {
  var sheet = ss.getSheetByName('Campaigns');
  if (!sheet) sheet = ss.insertSheet('Campaigns');
  sheet.clear();
  var headers = ['ID Program', 'Judul Program', 'Kategori', 'Target Dana (Rp)', 'Terkumpul (Rp)', 'Jumlah Donatur', 'Status', 'Batas Waktu', 'Lokasi', 'Foto URL', 'Deskripsi Singkat', 'Data JSON Lengkap', 'Terakhir Diperbarui'];
  sheet.appendRow(headers);
  formatHeaderRow(sheet, headers.length);

  var now = new Date().toISOString();
  for (var i = 0; i < items.length; i++) {
    var c = items[i];
    sheet.appendRow([
      c.id || '',
      c.title || '',
      c.category || '',
      c.targetAmount || 0,
      c.collectedAmount || 0,
      c.donorCount || 0,
      c.status || '',
      c.daysLeft ? (c.daysLeft + ' hari') : '-',
      c.location || '',
      c.imageUrl || '',
      c.shortDesc || '',
      JSON.stringify(c),
      now
    ]);
  }
  sheet.getRange(2, 4, Math.max(1, items.length), 2).setNumberFormat('Rp #,##0');
}

function saveDonationsTable(ss, items) {
  var sheet = ss.getSheetByName('Donations');
  if (!sheet) sheet = ss.insertSheet('Donations');
  sheet.clear();
  var headers = ['ID Transaksi', 'No Invoice', 'Waktu Donasi', 'Waktu Pembayaran', 'Nama Donatur', 'Email', 'No WhatsApp', 'Anonim', 'Program Donasi', 'Nominal (Rp)', 'Kode Unik', 'Total Bayar (Rp)', 'Metode', 'Kanal Pembayaran', 'Status Pembayaran', 'Doa Donatur', 'Data JSON Lengkap'];
  sheet.appendRow(headers);
  formatHeaderRow(sheet, headers.length);

  for (var i = 0; i < items.length; i++) {
    var d = items[i];
    sheet.appendRow([
      d.id || '',
      d.invoiceCode || '',
      d.createdAt || '',
      d.paidAt || '-',
      d.isAnonymous ? 'Hamba Allah' : (d.donorName || 'Hamba Allah'),
      d.donorEmail || '-',
      d.donorPhone || '-',
      d.isAnonymous ? 'Ya' : 'Tidak',
      d.campaignTitle || '',
      d.amount || 0,
      d.uniqueCode || 0,
      d.totalAmount || d.amount || 0,
      d.paymentMethod || '',
      d.paymentChannelName || '',
      d.paymentStatus || 'pending',
      d.doa || '-',
      JSON.stringify(d)
    ]);
  }
  sheet.getRange(2, 10, Math.max(1, items.length), 3).setNumberFormat('Rp #,##0');
}

function saveDisbursementsTable(ss, items) {
  var sheet = ss.getSheetByName('Disbursements');
  if (!sheet) sheet = ss.insertSheet('Disbursements');
  sheet.clear();
  var headers = ['ID Penyaluran', 'Tanggal Penyaluran', 'Judul Penyaluran', 'Program Donasi', 'Nominal Tersalurkan (Rp)', 'Penerima Manfaat', 'Lokasi Penyaluran', 'Penanggung Jawab / Auditor', 'Deskripsi Lengkap', 'Foto Dokumentasi URL', 'Data JSON Lengkap'];
  sheet.appendRow(headers);
  formatHeaderRow(sheet, headers.length);

  for (var i = 0; i < items.length; i++) {
    var d = items[i];
    sheet.appendRow([
      d.id || '',
      d.date || '',
      d.title || '',
      d.campaignTitle || '',
      d.amount || 0,
      d.recipient || '',
      d.location || '',
      d.verifiedBy || '',
      d.description || '',
      (d.proofImages && d.proofImages[0]) ? d.proofImages[0] : '',
      JSON.stringify(d)
    ]);
  }
  sheet.getRange(2, 5, Math.max(1, items.length), 1).setNumberFormat('Rp #,##0');
}

function savePrayersTable(ss, items) {
  var sheet = ss.getSheetByName('Prayers');
  if (!sheet) sheet = ss.insertSheet('Prayers');
  sheet.clear();
  var headers = ['ID Doa', 'Waktu Doa', 'Nama Donatur', 'Program Donasi', 'Nominal (Rp)', 'Isi Doa & Harapan', 'Jumlah Aamiin / Suka', 'Data JSON Lengkap'];
  sheet.appendRow(headers);
  formatHeaderRow(sheet, headers.length);

  for (var i = 0; i < items.length; i++) {
    var p = items[i];
    sheet.appendRow([
      p.id || '',
      p.createdAt || '',
      p.donorName || 'Hamba Allah',
      p.campaignTitle || '',
      p.amount || 0,
      p.doa || '',
      p.likesCount || 0,
      JSON.stringify(p)
    ]);
  }
  sheet.getRange(2, 5, Math.max(1, items.length), 1).setNumberFormat('Rp #,##0');
}

function getArrayFromSheet(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  // Locate the JSON column (last or designated column)
  var headers = rows[0];
  var jsonColIndex = -1;
  for (var h = 0; h < headers.length; h++) {
    if (String(headers[h]).indexOf('JSON') >= 0) {
      jsonColIndex = h;
      break;
    }
  }

  var results = [];
  for (var i = 1; i < rows.length; i++) {
    var rawJson = jsonColIndex >= 0 ? rows[i][jsonColIndex] : rows[i][rows[i].length - 1];
    if (rawJson && typeof rawJson === 'string' && (rawJson.startsWith('{') || rawJson.startsWith('['))) {
      try {
        results.push(JSON.parse(rawJson));
      } catch(e) {}
    }
  }
  return results;
}

// ----------------------------------------------------------------------------
// SINGLE RECORD ACTION HELPERS
// ----------------------------------------------------------------------------
function appendDonationRow(ss, d) {
  var sheet = ss.getSheetByName('Donations');
  if (!sheet) {
    initDatabaseSheets(ss);
    sheet = ss.getSheetByName('Donations');
  }
  sheet.appendRow([
    d.id || ('don-' + Date.now()),
    d.invoiceCode || '',
    d.createdAt || new Date().toISOString(),
    d.paidAt || '-',
    d.isAnonymous ? 'Hamba Allah' : (d.donorName || 'Hamba Allah'),
    d.donorEmail || '-',
    d.donorPhone || '-',
    d.isAnonymous ? 'Ya' : 'Tidak',
    d.campaignTitle || '',
    d.amount || 0,
    d.uniqueCode || 0,
    d.totalAmount || d.amount || 0,
    d.paymentMethod || '',
    d.paymentChannelName || '',
    d.paymentStatus || 'pending',
    d.doa || '-',
    JSON.stringify(d)
  ]);
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 10, 1, 3).setNumberFormat('Rp #,##0');
}

function updateDonationStatusInSheet(ss, donationId, status, paidAt) {
  var sheet = ss.getSheetByName('Donations');
  if (!sheet) return;
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(donationId) || String(rows[i][1]) === String(donationId)) {
      var rowNum = i + 1;
      // Col 4 = paidAt, Col 15 = status, Col 17 = JSON
      if (paidAt) sheet.getRange(rowNum, 4).setValue(paidAt);
      sheet.getRange(rowNum, 15).setValue(status);

      try {
        var rawJson = rows[i][16];
        if (rawJson) {
          var obj = JSON.parse(rawJson);
          obj.paymentStatus = status;
          if (paidAt) obj.paidAt = paidAt;
          sheet.getRange(rowNum, 17).setValue(JSON.stringify(obj));
        }
      } catch(e) {}
      return;
    }
  }
}

function upsertCampaignInSheet(ss, c) {
  var sheet = ss.getSheetByName('Campaigns');
  if (!sheet) {
    initDatabaseSheets(ss);
    sheet = ss.getSheetByName('Campaigns');
  }
  var rows = sheet.getDataRange().getValues();
  var now = new Date().toISOString();
  var rowData = [
    c.id || '',
    c.title || '',
    c.category || '',
    c.targetAmount || 0,
    c.collectedAmount || 0,
    c.donorCount || 0,
    c.status || '',
    c.daysLeft ? (c.daysLeft + ' hari') : '-',
    c.location || '',
    c.imageUrl || '',
    c.shortDesc || '',
    JSON.stringify(c),
    now
  ];

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(c.id)) {
      var rowNum = i + 1;
      sheet.getRange(rowNum, 1, 1, rowData.length).setValues([rowData]);
      sheet.getRange(rowNum, 4, 1, 2).setNumberFormat('Rp #,##0');
      return;
    }
  }
  sheet.appendRow(rowData);
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 4, 1, 2).setNumberFormat('Rp #,##0');
}

function appendDisbursementRow(ss, d) {
  var sheet = ss.getSheetByName('Disbursements');
  if (!sheet) {
    initDatabaseSheets(ss);
    sheet = ss.getSheetByName('Disbursements');
  }
  sheet.appendRow([
    d.id || ('disb-' + Date.now()),
    d.date || new Date().toISOString().split('T')[0],
    d.title || '',
    d.campaignTitle || '',
    d.amount || 0,
    d.recipient || '',
    d.location || '',
    d.verifiedBy || '',
    d.description || '',
    (d.proofImages && d.proofImages[0]) ? d.proofImages[0] : '',
    JSON.stringify(d)
  ]);
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 5, 1, 1).setNumberFormat('Rp #,##0');
}

function appendPrayerRow(ss, p) {
  var sheet = ss.getSheetByName('Prayers');
  if (!sheet) {
    initDatabaseSheets(ss);
    sheet = ss.getSheetByName('Prayers');
  }
  sheet.appendRow([
    p.id || ('pry-' + Date.now()),
    p.createdAt || new Date().toISOString(),
    p.donorName || 'Hamba Allah',
    p.campaignTitle || '',
    p.amount || 0,
    p.doa || '',
    p.likesCount || 0,
    JSON.stringify(p)
  ]);
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 5, 1, 1).setNumberFormat('Rp #,##0');
}

function updatePrayerLikesInSheet(ss, prayerId, likesCount) {
  var sheet = ss.getSheetByName('Prayers');
  if (!sheet) return;
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(prayerId)) {
      var rowNum = i + 1;
      sheet.getRange(rowNum, 7).setValue(likesCount);
      try {
        var rawJson = rows[i][7];
        if (rawJson) {
          var obj = JSON.parse(rawJson);
          obj.likesCount = likesCount;
          sheet.getRange(rowNum, 8).setValue(JSON.stringify(obj));
        }
      } catch(e) {}
      return;
    }
  }
}

function deleteItemFromSheet(ss, sheetName, idHeaderName, idValue) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(idValue)) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

function logSystemActivity(ss, action, status, message) {
  try {
    var sheet = ss.getSheetByName('SystemLogs');
    if (!sheet) return;
    sheet.appendRow([
      new Date().toISOString(),
      action,
      status,
      message
    ]);
    if (sheet.getLastRow() > 500) {
      sheet.deleteRow(2); // Keep last 500 logs
    }
  } catch(e) {}
}
`;
