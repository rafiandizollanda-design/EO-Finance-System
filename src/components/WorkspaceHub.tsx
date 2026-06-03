import React, { useState, useEffect } from "react";
import { 
  HardDrive, FileSpreadsheet, FileText, Mail, Users, 
  RefreshCcw, LogOut, ArrowRight, CheckSquare, Search, Send, 
  ExternalLink, Plus, BookOpen, AlertCircle, FileJson, CheckCircle2, CircleDot
} from "lucide-react";
import { googleSignIn, googleSignOut, initAuth, getAccessToken } from "../utils/workspaceAuth";
import { Event, Expense, Income, UserRole } from "../types";
import { formatCurrency } from "../utils/format";

interface WorkspaceHubProps {
  events: Event[];
  expenses: Expense[];
  incomes: Income[];
  actingRole: UserRole;
  userName: string;
  onAddEvent: (newEvent: Event) => void;
  onTriggerLog: (text: string, type: 'info' | 'warning' | 'success' | 'danger') => void;
  showToast: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

type SubTabType = "drive" | "sheets" | "docs" | "contacts" | "gmail";

export default function WorkspaceHub({
  events,
  expenses,
  incomes,
  actingRole,
  userName,
  onAddEvent,
  onTriggerLog,
  showToast
}: WorkspaceHubProps) {
  // Authentication states
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<SubTabType>("drive");

  // Google Drive state
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [isDriveLoading, setIsDriveLoading] = useState(false);
  const [driveSearch, setDriveSearch] = useState("");
  const [isBackingUp, setIsBackingUp] = useState(false);

  // Google Sheets state
  const [sheetLoading, setSheetLoading] = useState(false);
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);
  const [exportedSheetTitle, setExportedSheetTitle] = useState("");
  // Sheets Import state
  const [importSheetId, setImportSheetId] = useState("");
  const [importRange, setImportRange] = useState("Sheet1!A1:B10");
  const [dryRunData, setDryRunData] = useState<any[]>([]);
  const [importingSheet, setImportingSheet] = useState(false);

  // Google Docs state
  const [docsLoading, setDocsLoading] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [exportedDocUrl, setExportedDocUrl] = useState<string | null>(null);
  const [exportedDocTitle, setExportedDocTitle] = useState("");

  // Google Contacts state
  const [contacts, setContacts] = useState<any[]>([]);
  const [isContactsLoading, setIsContactsLoading] = useState(false);
  const [contactsSearch, setContactsSearch] = useState("");

  // Gmail state
  const [gmailLoading, setGmailLoading] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [selectedGmailEventId, setSelectedGmailEventId] = useState("");

  // Monitor auth connection through standard listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        // Pre-fetch some data
        fetchDriveFiles(token);
        fetchContacts(token);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        showToast(`Terkoneksi ke Google Account: ${result.user.displayName}`, "success");
        onTriggerLog(`Menghubungkan akun Google Workspace (${result.user.email})`, "success");
        fetchDriveFiles(result.accessToken);
        fetchContacts(result.accessToken);
      }
    } catch (e: any) {
      console.error(e);
      showToast("Gagal masuk dengan Akun Google.", "error");
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await googleSignOut();
      setGoogleUser(null);
      setAccessToken(null);
      setDriveFiles([]);
      setContacts([]);
      setExportedSheetUrl(null);
      setExportedDocUrl(null);
      showToast("Berhasil memutuskan koneksi Google Workspace.", "info");
      onTriggerLog("Memutus tautan akun Google Workspace", "info");
    } catch (e) {
      showToast("Gagal memutuskan tautan akun.", "error");
    }
  };

  const tokenToUse = accessToken || getAccessToken();

  // DRIVE API IMPLEMENTATION
  const fetchDriveFiles = async (tok?: string) => {
    const activeToken = tok || tokenToUse;
    if (!activeToken) return;

    setIsDriveLoading(true);
    try {
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=15&fields=files(id,name,mimeType,webViewLink,iconLink)&q=trashed=false",
        {
          headers: {
            Authorization: `Bearer ${activeToken}`
          }
        }
      );
      if (response.ok) {
        const data = await response.json();
        setDriveFiles(data.files || []);
      } else {
        console.error("Fail Fetch Drive files:", await response.text());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleBackupToDrive = async () => {
    if (!tokenToUse) {
      showToast("OAuth Token tidak tersedia. Silakan hubungkan ulang Google Workspace.", "error");
      return;
    }

    const confirmBackup = window.confirm("Apakah Anda yakin ingin mem-backup seluruh snapshot data EO Finance ke Google Drive?");
    if (!confirmBackup) return;

    setIsBackingUp(true);
    try {
      const backupFilename = `EO_Finance_Database_Backup_${new Date().toISOString().split('T')[0]}_${Date.now()}.json`;
      const backupPayload = {
        exportedBy: userName,
        exportedAt: new Date().toISOString(),
        role: actingRole,
        financialSnapshot: {
          events,
          expenses,
          incomes
        }
      };

      // 1. Create file metadata
      const metaResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: backupFilename,
          mimeType: "application/json"
        })
      });

      if (!metaResponse.ok) {
        throw new Error("Gagal membuat metadata file backup di Drive.");
      }

      const fileData = await metaResponse.json();
      const fileId = fileData.id;

      // 2. Upload file media content
      const contentResponse = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(backupPayload, null, 2)
      });

      if (contentResponse.ok) {
        showToast("Backup snapshot berhasil disimpan ke Google Drive Anda!", "success");
        onTriggerLog(`Melakukan backup snapshot database keuangan ke Google Drive [${backupFilename}]`, "success");
        fetchDriveFiles(tokenToUse);
      } else {
        throw new Error("Gagal mengupload isi data backup JSON.");
      }
    } catch (err: any) {
      showToast(err.message || "Gagal menyimpan backup ke Drive.", "error");
    } finally {
      setIsBackingUp(false);
    }
  };

  // CONTACTS (PEOPLE API) IMPLEMENTATION
  const fetchContacts = async (tok?: string) => {
    const activeToken = tok || tokenToUse;
    if (!activeToken) return;

    setIsContactsLoading(true);
    try {
      const response = await fetch(
        "https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=50",
        {
          headers: {
            Authorization: `Bearer ${activeToken}`
          }
        }
      );
      if (response.ok) {
        const data = await response.json();
        const connections = data.connections || [];
        const parsedContacts = connections.map((c: any) => {
          const nameObj = c.names?.[0] || {};
          const emailObj = c.emailAddresses?.[0] || {};
          const phoneObj = c.phoneNumbers?.[0] || {};
          return {
            resourceName: c.resourceName,
            name: nameObj.displayName || "Kontak Tanpa Nama",
            email: emailObj.value || "Tidak ada email",
            phone: phoneObj.value || "Tidak ada nomor"
          };
        });
        setContacts(parsedContacts);
      } else {
        console.error("Gagal meload Contacts:", await response.text());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsContactsLoading(false);
    }
  };

  // SHEETS API IMPLEMENTATION - EXPORT
  const handleExportExpensesToSheets = async () => {
    if (!tokenToUse) return;
    setSheetLoading(true);
    setExportedSheetUrl(null);

    try {
      const title = `EO Finance - Rincian Pengeluaran Operasional (${new Date().toLocaleDateString()})`;
      
      // 1. Create a spreadsheet
      const createRes = await fetch("https://www.googleapis.com/sheets/v4/spreadsheets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          properties: { title }
        })
      });

      if (!createRes.ok) throw new Error("Gagal membuat Google Spreadsheet baru.");
      const spreadsheet = await createRes.json();
      const spreadsheetId = spreadsheet.spreadsheetId;
      const spreadsheetUrl = spreadsheet.spreadsheetUrl;

      // 2. Prepare tabular data
      const headers = [
        "Nomor ID/Ref", "Nama Event", "Keterangan Belanja", 
        "Kategori", "Sub-Kategori", "Divisi", "Metode Pembayaran", 
        "Jumlah Anggaran (IDR)", "Status", "Pengunggah", "Tanggal Pengajuan"
      ];

      const rows = expenses.map(e => [
        e.id,
        e.eventName,
        e.name,
        e.category,
        e.subcategory || "-",
        e.division || "-",
        e.paymentMethod,
        e.amount,
        e.status,
        `${e.uploaderName} (${e.uploaderRole})`,
        new Date(e.date).toLocaleDateString()
      ]);

      const sheetValues = [headers, ...rows];

      // 3. Write data to Sheet
      const writeRes = await fetch(
        `https://www.googleapis.com/sheets/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1?valueInputOption=USER_ENTERED`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${tokenToUse}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            values: sheetValues
          })
        }
      );

      if (writeRes.ok) {
        setExportedSheetUrl(spreadsheetUrl);
        setExportedSheetTitle(title);
        showToast("Laporan Pengeluaran berhasil diexport ke Google Sheets!", "success");
        onTriggerLog(`Mengekspor data Pengeluaran ke spreadsheet baru [${title}]`, "success");
        fetchDriveFiles(tokenToUse);
      } else {
        throw new Error("Gagal mengisikan data ke Spreadsheet.");
      }
    } catch (err: any) {
      showToast(err.message || "Gagal melakukan ekspor sheets.", "error");
    } finally {
      setSheetLoading(false);
    }
  };

  const handleExportIncomesToSheets = async () => {
    if (!tokenToUse) return;
    setSheetLoading(true);
    setExportedSheetUrl(null);

    try {
      const title = `EO Finance - Catatan Pendapatan Vendor & Sponsor (${new Date().toLocaleDateString()})`;
      
      const createRes = await fetch("https://www.googleapis.com/sheets/v4/spreadsheets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          properties: { title }
        })
      });

      if (!createRes.ok) throw new Error("Gagal membuat Google Spreadsheet baru.");
      const spreadsheet = await createRes.json();
      const spreadsheetId = spreadsheet.spreadsheetId;
      const spreadsheetUrl = spreadsheet.spreadsheetUrl;

      const headers = [
        "ID Transaksi", "Nama Event", "Keterangan Pendapatan", 
        "Kategori Sumber", "Jumlah Pendapatan (IDR)", "Pengunggah", "Tanggal"
      ];

      const rows = incomes.map(i => [
        i.id,
        i.eventName,
        i.name,
        i.category,
        i.amount,
        `${i.uploaderName} (${i.uploaderRole})`,
        new Date(i.date).toLocaleDateString()
      ]);

      const sheetValues = [headers, ...rows];

      const writeRes = await fetch(
        `https://www.googleapis.com/sheets/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1?valueInputOption=USER_ENTERED`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${tokenToUse}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            values: sheetValues
          })
        }
      );

      if (writeRes.ok) {
        setExportedSheetUrl(spreadsheetUrl);
        setExportedSheetTitle(title);
        showToast("Laporan Pendapatan berhasil diexport ke Google Sheets!", "success");
        onTriggerLog(`Mengekspor data Pendapatan ke spreadsheet baru [${title}]`, "success");
        fetchDriveFiles(tokenToUse);
      } else {
        throw new Error("Gagal mengisikan data ke Spreadsheet.");
      }
    } catch (err: any) {
      showToast(err.message || "Gagal melakukan ekspor sheets.", "error");
    } finally {
      setSheetLoading(false);
    }
  };

  // SHEETS IMPORT CODES
  const handleFetchImportDryRun = async () => {
    if (!tokenToUse) return;
    if (!importSheetId.trim()) {
      showToast("Gagal: Link atau ID Spreadsheet Google kosong!", "warning");
      return;
    }

    // Extract ID if a full URL was provided
    let extractedId = importSheetId;
    if (importSheetId.includes("docs.google.com/spreadsheets")) {
      const match = importSheetId.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match) {
        extractedId = match[1];
      }
    }

    setSheetLoading(true);
    setDryRunData([]);
    try {
      const resp = await fetch(
        `https://www.googleapis.com/sheets/v4/spreadsheets/${extractedId}/values/${encodeURIComponent(importRange)}`,
        {
          headers: {
            Authorization: `Bearer ${tokenToUse}`
          }
        }
      );

      if (resp.ok) {
        const data = await resp.json();
        const rows = data.values || [];
        if (rows.length < 2) {
          showToast("Spreadsheet ditemukan, namun tidak memiliki baris data yang cukup (Baris 1 harus Header, Baris 2+ Data)", "warning");
          return;
        }

        // Map Sheet format dry-run
        // Format: [Nama Anggaran/Rancangan, Nominal Pagu Anggaran, Lokasi, PIC, Deskripsi]
        const header = rows[0];
        const items = rows.slice(1).map((r: any, idx: number) => {
          return {
            rowIdx: idx + 2,
            name: r[0] || `Event Import #${idx+1}`,
            budget: Number(r[1]) || 50000000,
            location: r[2] || "Jakarta",
            pic: r[3] || userName,
            description: r[4] || "Diimpor dari data Google Sheets"
          };
        });

        setDryRunData(items);
        showToast(`Berhasil membaca ${items.length} rancangan anggaran dari Google Sheet!`, "success");
      } else {
        showToast("Gagal mengakses Spreadsheet. Pastikan ID benar dan Google Account Anda memiliki akses baca.", "error");
      }
    } catch (e) {
      showToast("Nama/ID Sheet atau Range tidak valid.", "error");
    } finally {
      setSheetLoading(false);
    }
  };

  const executeImportFromSheets = () => {
    if (dryRunData.length === 0) return;
    
    const confirmImport = window.confirm(`Import ini akan menambahkan ${dryRunData.length} event/RAB baru ke dalam EO Finance System Anda. Lanjutkan?`);
    if (!confirmImport) return;

    setImportingSheet(true);
    let count = 0;
    try {
      dryRunData.forEach(item => {
        const newEvent: Event = {
          id: `ev_${Math.random().toString(36).substr(2, 9)}`,
          name: item.name,
          location: item.location,
          date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // default 30 days ahead
          PIC: item.pic,
          description: item.description,
          budgetLimit: item.budget,
          targetRevenue: Math.ceil(item.budget * 1.4), // estimate 40% margin target ratio
          marginTargetPercent: 30,
          status: "Planning"
        };
        onAddEvent(newEvent);
        count++;
      });

      showToast(`Sukses mengimpor ${count} rancangan agenda baru dari Google Sheets!`, "success");
      onTriggerLog(`Mengimpor ${count} rancangan anggaran secara massal melalui integrasi Google Sheets`, "success");
      // reset
      setDryRunData([]);
      setImportSheetId("");
    } catch (e) {
      showToast("Kesalahan saat menulis representasi database lokal.", "error");
    } finally {
      setImportingSheet(false);
    }
  };


  // DOCS API IMPLEMENTATION
  const handleGenerateDocReport = async () => {
    if (!tokenToUse) return;
    if (!selectedEventId) {
      showToast("Pilih event terlebih dahulu!", "warning");
      return;
    }

    const clickedEvent = events.find(e => e.id === selectedEventId);
    if (!clickedEvent) return;

    setDocsLoading(true);
    setExportedDocUrl(null);

    try {
      const docTitle = `LAPORAN PERTANGGUNGJAWABAN FINANCE - ${clickedEvent.name.toUpperCase()}`;

      // 1. Create a Document
      const createRes = await fetch("https://www.googleapis.com/docs/v1/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: docTitle
        })
      });

      if (!createRes.ok) throw new Error("Gagal membuat Google Dokumen kosong.");
      const document = await createRes.json();
      const documentId = document.documentId;
      const documentUrl = `https://docs.google.com/document/d/${documentId}/edit`;

      // 2. Fetch specific statistics
      const relatedExpenses = expenses.filter(e => e.eventId === selectedEventId);
      const approvedExpenses = relatedExpenses.filter(e => e.status === "Approved" || e.status === "Reimbursed");
      const totalSpend = approvedExpenses.reduce((sum, e) => sum + e.amount, 0);

      const relatedIncomes = incomes.filter(i => i.eventId === selectedEventId);
      const totalIncome = relatedIncomes.reduce((sum, i) => sum + i.amount, 0);

      // 3. Compose text structures
      const pText = `LAPORAN PERTANGGUNGJAWABAN KEUANGAN PROYEK\n` +
                    `Generasi Laporan Otomatis oleh EO Finance System & Workspace Integration\n\n` +
                    `===================================================================\n` +
                    `INFORMASI EVENT / PROYEK\n` +
                    `-------------------------------------------------------------------\n` +
                    `Nama Agenda        : ${clickedEvent.name}\n` +
                    `Manajer PIC        : ${clickedEvent.PIC}\n` +
                    `Lokasi Event       : ${clickedEvent.location}\n` +
                    `Tanggal Proyek     : ${clickedEvent.date}\n` +
                    `Status Proyek      : ${clickedEvent.status}\n\n` +
                    `===================================================================\n` +
                    `RINGKASAN REALISASI RATIO ANGGARAN (RAB)\n` +
                    `-------------------------------------------------------------------\n` +
                    `Pagu Limit Anggaran : ${formatCurrency(clickedEvent.budgetLimit)}\n` +
                    `Total Pengeluaran Real  : ${formatCurrency(totalSpend)}\n` +
                    `Sisa Margin Anggaran   : ${formatCurrency(clickedEvent.budgetLimit - totalSpend)}\n` +
                    `Rasio Efisiensi        : ${clickedEvent.budgetLimit > 0 ? ((totalSpend / clickedEvent.budgetLimit) * 100).toFixed(1) : 0}%\n` +
                    `Target Pendapatan      : ${formatCurrency(clickedEvent.targetRevenue)}\n` +
                    `Pendapatan Vendor/Tiket: ${formatCurrency(totalIncome)}\n` +
                    `Proyeksi Laba Bersih   : ${formatCurrency(totalIncome - totalSpend)}\n\n` +
                    `===================================================================\n` +
                    `RINCIAN BELANJA PENGELUARAN PENGAJUAN (APPROVED)\n` +
                    `-------------------------------------------------------------------\n` +
                    approvedExpenses.map((e, idx) => `${idx+1}. [${e.category}] ${e.name} - Rp ${e.amount.toLocaleString()} (${e.uploaderName})`).join("\n") +
                    `\n\n` +
                    `===================================================================\n` +
                    `RINCIAN PENDAPATAN MASUK (TERVERIFIKASI)\n` +
                    `-------------------------------------------------------------------\n` +
                    relatedIncomes.map((i, idx) => `${idx+1}. [${i.category}] ${i.name} - Rp ${i.amount.toLocaleString()} (${i.uploaderName})`).join("\n") +
                    `\n\n` +
                    `-------------------------------------------------------------------\n` +
                    `Laporan ini digenerate secara legal atas otorisasi dari user: ${userName} (${actingRole}). ` +
                    `Tanda tangan dan stempel digital dilampirkan otomatis pada server cloud database.\n` +
                    `Tanggal Ekspor: ${new Date().toLocaleString()}`;

      // 4. Batch update text insert to Document
      const writeRes = await fetch(`https://www.googleapis.com/docs/v1/documents/${documentId}:batchUpdate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: pText
              }
            }
          ]
        })
      });

      if (writeRes.ok) {
        setExportedDocUrl(documentUrl);
        setExportedDocTitle(clickedEvent.name);
        showToast("Laporan Pertanggungjawaban berhasil ditulis ke Google Docs!", "success");
        onTriggerLog(`Menuliskan Laporan Pertanggungjawaban Event "${clickedEvent.name}" langsung di dokumen Google Docs baru`, "success");
        fetchDriveFiles(tokenToUse);
      } else {
        throw new Error("Gagal mengisikan teks laporan ke Google Docs.");
      }
    } catch (err: any) {
      showToast(err.message || "Gagal membuat dokumen Google Docs.", "error");
    } finally {
      setDocsLoading(false);
    }
  };


  // GMAIL API IMPLEMENTATION - SEND EMAIL
  const handleTemplateSelection = (templ: string) => {
    setSelectedTemplate(templ);
    if (templ === "custom") {
      setEmailSubject("Laporan Keuangan EO Project");
      setEmailBody("<p>Tulis pesan kustom di sini...</p>");
      return;
    }

    if (!selectedGmailEventId) {
      showToast("Silakan pilih event terlebih dahulu untuk mengisi template data otomatis!", "warning");
      return;
    }

    const linkedEvent = events.find(ev => ev.id === selectedGmailEventId);
    if (!linkedEvent) return;

    // Fetch values
    const eventExpenses = expenses.filter(e => e.eventId === linkedEvent.id && (e.status === "Approved" || e.status === "Reimbursed"));
    const totalOut = eventExpenses.reduce((p, c) => p + c.amount, 0);
    const eventIncomes = incomes.filter(i => i.eventId === linkedEvent.id);
    const totalIn = eventIncomes.reduce((p, c) => p + c.amount, 0);

    if (templ === "status_approval") {
      setEmailSubject(`[UPDATE PERSETUJUAN KEUANGAN] Event: ${linkedEvent.name}`);
      setEmailBody(
        `<h2>Yth. Tim Event Organizer ${linkedEvent.name}</h2>` +
        `<p>Berikut disampaikan notifikasi digital ringkasan persetujuan anggaran belanja yang telah diproses oleh Finance General System:</p>` +
        `<ul>` +
        `<li><strong>Nama Kegiatan:</strong> ${linkedEvent.name}</li>` +
        `<li><strong>Limit Plafon RAB:</strong> Rp ${linkedEvent.budgetLimit.toLocaleString()}</li>` +
        `<li><strong>Anggaran yang Disetujui/Cair:</strong> Rp ${totalOut.toLocaleString()}</li>` +
        `<li><strong>Sisa Saku Limit Anggaran:</strong> Rp ${(linkedEvent.budgetLimit - totalOut).toLocaleString()}</li>` +
        `</ul>` +
        `<p>Pencairan dana operational reimburse yang berstatus <strong>Approved</strong> akan diproses transfer dalam 1x24 jam ke masing-masing divisi terkait.</p>` +
        `<p>Uploader Laporan: <strong>${userName} (${actingRole})</strong></p>` +
        `<p>Salam hangat,<br/><strong>EO Finance Automated Dispatcher</strong></p>`
      );
    } else if (templ === "profitability_brief") {
      const netProfit = totalIn - totalOut;
      const profitClass = netProfit >= 0 ? "color: green;" : "color: red;";
      setEmailSubject(`[PEMBERITAHUAN LABA BEBAN SPONSOR] Proyeksi Investasi - ${linkedEvent.name}`);
      setEmailBody(
        `<h2>Laporan Tingkat Keuntungan Utama untuk Investor & Sponsor</h2>` +
        `<p>Terima kasih atas kerja samanya dalam mensukseskan festival musik / event <strong>${linkedEvent.name}</strong>.</p>` +
        `<p>Berikut rincian realisasi pendapatan sponsorship/tiket terhadap beban produksi real lapangan:</p>` +
        `<table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; border-color: #ddd;">` +
        `<tr style="background-color: #f5f5f5;">` +
        `<th>Indikator Keuangan</th>` +
        `<th>Rencana Target</th>` +
        `<th>Realisasi Real</th>` +
        `</tr>` +
        `<tr>` +
        `<td><strong>Beban Operasional Belanja</strong></td>` +
        `<td>Rp ${linkedEvent.budgetLimit.toLocaleString()}</td>` +
        `<td>Rp ${totalOut.toLocaleString()}</td>` +
        `</tr>` +
        `<tr>` +
        `<td><strong>Pendapatan Sponsorship & Tiket</strong></td>` +
        `<td>Rp ${linkedEvent.targetRevenue.toLocaleString()}</td>` +
        `<td>Rp ${totalIn.toLocaleString()}</td>` +
        `</tr>` +
        `<tr>` +
        `<td><strong>Keuntungan / Margin Bersih</strong></td>` +
        `<td>Rp ${(linkedEvent.targetRevenue - linkedEvent.budgetLimit).toLocaleString()}</td>` +
        `<td style="${profitClass}"><strong>Rp ${netProfit.toLocaleString()}</strong></td>` +
        `</tr>` +
        `</table>` +
        `<p>Demikian briefing hasil evaluasi project, berkas penunjang kuitansi (receipts) telah terlampir secara cloud.</p>` +
        `<p>Hormat Kami,<br/>Finance Director & Admin - ${userName}</p>`
      );
    }
  };

  // Re-generate if selected gmail event index updates
  useEffect(() => {
    if (selectedGmailEventId) {
      handleTemplateSelection(selectedTemplate);
    }
  }, [selectedGmailEventId, selectedTemplate]);

  const handleSendGmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenToUse) return;
    if (!emailTo.trim() || !emailSubject.trim() || !emailBody.trim()) {
      showToast("Tujuan, Subjek, dan Isi email wajib diisi!", "warning");
      return;
    }

    const confirmSend = window.confirm(`Kirim email ini kepada "${emailTo}" menggunakan integrasi Gmail Akun Anda?`);
    if (!confirmSend) return;

    setGmailLoading(true);

    try {
      // Build RFC 822 format email raw string
      const emailLines = [
        `To: ${emailTo.trim()}`,
        `Subject: ${emailSubject.trim()}`,
        "Content-Type: text/html; charset=utf-8",
        "MIME-Version: 1.0",
        "",
        emailBody
      ];

      const emailStr = emailLines.join("\r\n");
      const base64Safe = btoa(unescape(encodeURIComponent(emailStr)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const reqBody = {
        raw: base64Safe
      };

      const resp = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(reqBody)
      });

      if (resp.ok) {
        showToast("Email berhasil dikirimkan via Gmail API!", "success");
        onTriggerLog(`Mengirim surel update keuangan ke [${emailTo}] perihal: "${emailSubject}"`, "success");
        
        // Reset email dispatch forms
        setEmailTo("");
        setEmailSubject("");
        setEmailBody("");
        setSelectedTemplate("custom");
      } else {
        const errorText = await resp.text();
        throw new Error(`Gmail API Error: ${errorText}`);
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Gagal mengirimkan email.", "error");
    } finally {
      setGmailLoading(false);
    }
  };


  // RENDER INTERACTION AREA
  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 md:p-6 space-y-6">
      
      {/* Workspace Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <HardDrive className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-display font-bold text-stone-100">
              Workspace Hub <span className="text-emerald-400">Integrations</span>
            </h2>
          </div>
          <p className="text-xs text-stone-400 mt-1">
            Manfaatkan integrasi Google Workspace (Drive, Sheets, Docs, Contacts, & Gmail) langsung dari cloud API terverifikasi.
          </p>
        </div>

        {/* Auth Button Controller panel */}
        {googleUser ? (
          <div className="flex items-center gap-3 bg-stone-950/60 p-2 rounded-lg border border-stone-800">
            <div className="text-right">
              <span className="text-xs font-semibold block text-stone-200">{googleUser.displayName}</span>
              <span className="text-[10px] text-emerald-400 block font-mono">Terkoneksi</span>
            </div>
            {googleUser.photoURL ? (
              <img 
                src={googleUser.photoURL} 
                alt="Avatar" 
                className="w-8 h-8 rounded-full border border-emerald-500/30" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs border border-emerald-500/20">
                {googleUser.displayName?.charAt(0) || "G"}
              </div>
            )}
            <button
              onClick={handleSignOut}
              className="p-1 px-2 border border-stone-700 bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-stone-200 text-[11px] rounded transition-colors font-medium flex items-center gap-1 cursor-pointer"
              title="Putuskan Hubungan Google"
            >
              <LogOut className="w-3 h-3" /> Putus
            </button>
          </div>
        ) : (
          <button
            onClick={handleSignIn}
            disabled={isAuthenticating}
            className="gsi-material-button hover:opacity-90 max-w-xs transition-opacity cursor-pointer flex items-center"
            id="gsi-signin-btn-main"
          >
            <div className="gsi-material-button-state"></div>
            <div className="gsi-material-button-content-wrapper flex items-center bg-white text-stone-800 rounded px-3 py-2 font-semibold text-xs gap-3 font-sans shadow shadow-black/80">
              <div className="gsi-material-button-icon w-4 h-4">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block" }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
              </div>
              <span className="gsi-material-button-contents tracking-wide">
                {isAuthenticating ? "Menghubungkan..." : "Hubungkan Google Workspace"}
              </span>
            </div>
          </button>
        )}
      </div>

      {/* If oauth token is missing, show a beautiful blank state explaining what they can do */}
      {!googleUser ? (
        <div className="bg-stone-950/40 p-8 rounded-xl border border-stone-850 text-center space-y-4 max-w-xl mx-auto py-12">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto ring-4 ring-emerald-500/5">
            <HardDrive className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h4 className="font-display font-bold text-stone-200">Koneksi Cloud Workspace Belum Aktif</h4>
            <p className="text-xs text-stone-400 leading-relaxed">
              Hubungkan akun Google Anda untuk mengaktifkan sinkronisasi dokumen realtime. Berkas backup keuangan di Drive, ekspor laporan ke Sheets & Docs, integrasi Google Contacts, serta notifikasi otomatis Gmail akan terbuka secara penuh.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap gap-2 justify-center">
            <span className="text-[10px] bg-stone-900 text-stone-400 border border-stone-800 px-2 py-1 rounded-full flex items-center gap-1">
              <FileSpreadsheet className="w-3 h-3 text-green-500" /> Sheets Export & Import
            </span>
            <span className="text-[10px] bg-stone-900 text-stone-400 border border-stone-800 px-2 py-1 rounded-full flex items-center gap-1">
              <FileText className="w-3 h-3 text-blue-500" /> Auto-Docs Briefing
            </span>
            <span className="text-[10px] bg-stone-900 text-stone-400 border border-stone-800 px-2 py-1 rounded-full flex items-center gap-1">
              <Mail className="w-3 h-3 text-red-500" /> Gmail automated reporting
            </span>
            <span className="text-[10px] bg-stone-900 text-stone-400 border border-stone-800 px-2 py-1 rounded-full flex items-center gap-1">
              <Users className="w-3 h-3 text-cyan-400" /> Contacts Synchronizer
            </span>
          </div>
          <button
            onClick={handleSignIn}
            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-stone-100 text-xs font-bold px-5 py-2.5 rounded-lg transition-colors shadow-lg cursor-pointer mt-2"
          >
            Aktifkan Integrasi Sekarang <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Sub-Tabs Sidebar Navigation */}
          <div className="lg:col-span-3 flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible gap-1.5 p-1 bg-stone-950/45 border border-stone-850 rounded-lg">
            {[
              { id: "drive", label: "Google Drive", icon: HardDrive, count: driveFiles.length, hint: "Storage & Backups", color: "text-blue-400" },
              { id: "sheets", label: "Google Sheets", icon: FileSpreadsheet, hint: "Export Logs & Import RAP", color: "text-green-400" },
              { id: "docs", label: "Google Docs", icon: FileText, hint: "Auto-Generate LPJ", color: "text-indigo-400" },
              { id: "contacts", label: "Google Contacts", icon: Users, count: contacts.length, hint: "Vendor Directories", color: "text-cyan-400" },
              { id: "gmail", label: "Gmail Dispatcher", icon: Mail, hint: "Send Live Estimates", color: "text-rose-400" },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as SubTabType)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded text-left whitespace-nowrap lg:whitespace-nowrap flex-1 lg:flex-none transition-all duration-150 border cursor-pointer ${
                    isActive 
                      ? "bg-stone-800/80 border-stone-700 text-stone-100 shadow-sm" 
                      : "bg-transparent border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-900/40"
                  }`}
                >
                  <TabIcon className={`w-4 h-4 shrink-0 ${tab.color}`} />
                  <div className="hidden sm:block text-left">
                    <span className="text-xs font-bold block leading-none">{tab.label}</span>
                    <span className="text-[9px] text-stone-500 font-mono mt-0.5 block leading-none">{tab.hint}</span>
                  </div>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="ml-auto hidden lg:inline-block bg-stone-900 border border-stone-800 text-[9px] text-stone-400 font-bold px-1.5 py-0.5 rounded-full">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Integration Panel Workspaces */}
          <div className="lg:col-span-9 bg-stone-950/40 border border-stone-850 rounded-xl p-5 min-h-[400px]">
            
            {/* SUB-TAB 1: GOOGLE DRIVE BACKUPS */}
            {activeSubTab === "drive" && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-blue-400" /> Google Drive Cloud Storage
                    </h3>
                    <p className="text-[11px] text-stone-400">Arsip, backup snapshot database keuangan, dan dokumen ekspor EO Finance.</p>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => fetchDriveFiles()}
                      className="p-1 px-2.5 border border-stone-800 bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs rounded transition-colors flex items-center gap-1 cursor-pointer font-semibold"
                      disabled={isDriveLoading}
                    >
                      <RefreshCcw className={`w-3 h-3 ${isDriveLoading ? "animate-spin" : ""}`} /> Segarkan
                    </button>
                    <button
                      onClick={handleBackupToDrive}
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1 shadow-md shadow-blue-900/10 cursor-pointer w-full sm:w-auto justify-center"
                      disabled={isBackingUp}
                    >
                      {isBackingUp ? (
                        <>Sedang Backup...</>
                      ) : (
                        <>
                          <FileJson className="w-3.5 h-3.5" /> Backup DB Baru
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Filter and Search */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-stone-500" />
                  <input
                    type="text"
                    placeholder="Cari file Anda di Google Drive..."
                    value={driveSearch}
                    onChange={(e) => setDriveSearch(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-850 rounded p-2 pl-8.5 text-stone-300 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Display Drive files list */}
                {isDriveLoading ? (
                  <div className="py-20 text-center space-y-2">
                    <RefreshCcw className="w-6 h-6 text-blue-500 animate-spin mx-auto" />
                    <span className="text-xs text-stone-400 block font-mono">Menghubungi Drive API...</span>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {driveFiles.filter(f => f.name.toLowerCase().includes(driveSearch.toLowerCase())).length === 0 ? (
                      <div className="text-center py-10 bg-stone-900/20 border border-dashed border-stone-850 rounded text-stone-500 text-xs">
                        {driveSearch ? "Tidak ada file cocok dengan pencarian Anda." : "Tidak ditemukan file backup keuangan di Drive."}
                      </div>
                    ) : (
                      driveFiles
                        .filter(f => f.name.toLowerCase().includes(driveSearch.toLowerCase()))
                        .map((file) => {
                          const isJson = file.mimeType === "application/json" || file.name.endsWith(".json");
                          const isSpreadsheet = file.mimeType.includes("spreadsheet") || file.name.includes("Expenses") || file.name.includes("Incomes");
                          const isDoc = file.mimeType.includes("document") || file.name.includes("REPORT");
                          return (
                            <div 
                              key={file.id}
                              className="flex items-center justify-between p-2.5 bg-stone-900/50 hover:bg-stone-900 border border-stone-850 rounded transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {isJson ? (
                                  <FileJson className="w-4 h-4 text-orange-400 shrink-0" />
                                ) : isSpreadsheet ? (
                                  <FileSpreadsheet className="w-4 h-4 text-green-500 shrink-0" />
                                ) : isDoc ? (
                                  <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                                ) : (
                                  <FileText className="w-4 h-4 text-stone-400 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold block text-stone-200 truncate pr-1" title={file.name}>
                                    {file.name}
                                  </span>
                                  <span className="text-[9px] text-stone-500 block font-mono">
                                    ID: {file.id.substring(0, 16)}... • {file.mimeType.split(".").pop()}
                                  </span>
                                </div>
                              </div>

                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 bg-stone-950 text-stone-400 hover:text-stone-200 hover:bg-stone-850 rounded border border-stone-800 transition-colors flex items-center gap-1 text-[10px] whitespace-nowrap cursor-pointer"
                              >
                                Buka <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          );
                        })
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 2: GOOGLE SHEETS */}
            {activeSubTab === "sheets" && (
              <div className="space-y-6">
                
                {/* 1. SECTION EXPORTS */}
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-green-400" /> Ekspor Realtime ke Google Sheets
                    </h3>
                    <p className="text-[11px] text-stone-400">Ubah seluruh baris ledger data pengeluaran operasional atau pendapatan menjadi lembar kerja kolaboratif live.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {/* Export Expenses Box */}
                    <div className="bg-stone-900/60 p-4 border border-stone-850 rounded-lg space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-xs font-bold text-stone-200 block">Ledger Operational Expenses</span>
                          <span className="text-[10px] text-stone-400 block mt-0.5">{expenses.length} baris riwayat belanja terdaftar</span>
                        </div>
                        <FileSpreadsheet className="w-5 h-5 text-green-500/80" />
                      </div>
                      <button
                        onClick={handleExportExpensesToSheets}
                        disabled={sheetLoading}
                        className="w-full py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 font-bold rounded text-xs transition-colors flex items-center justify-center gap-1 border border-stone-750 cursor-pointer"
                      >
                        {sheetLoading ? "Sedang Mengekspor..." : "Buat & Ekspor Expenses"}
                      </button>
                    </div>

                    {/* Export Incomes Box */}
                    <div className="bg-stone-900/60 p-4 border border-stone-850 rounded-lg space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-xs font-bold text-stone-200 block">Ledger Sponsor & Incomes</span>
                          <span className="text-[10px] text-stone-400 block mt-0.5">{incomes.length} baris riwayat pendapatan terdaftar</span>
                        </div>
                        <FileSpreadsheet className="w-5 h-5 text-green-500/80" />
                      </div>
                      <button
                        onClick={handleExportIncomesToSheets}
                        disabled={sheetLoading}
                        className="w-full py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 font-bold rounded text-xs transition-colors flex items-center justify-center gap-1 border border-stone-750 cursor-pointer"
                      >
                        {sheetLoading ? "Sedang Mengekspor..." : "Buat & Ekspor Incomes"}
                      </button>
                    </div>
                  </div>

                  {/* Export Output Banner block */}
                  {exportedSheetUrl && (
                    <div className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold block text-green-300 truncate pr-1">Ekspor Sukses! Sheet Baru Terbuat</span>
                          <span className="text-[10px] text-stone-400 block truncate">{exportedSheetTitle}</span>
                        </div>
                      </div>
                      <a
                        href={exportedSheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-md text-xs transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer shadow"
                      >
                        Buka Spreadsheet <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                {/* 2. SECTION IMPORTS FROM GOOGLE SHEET */}
                <div className="border-t border-stone-850 pt-5 space-y-4">
                  <div>
                    <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-400" /> Impor Rancangan Anggaran (RAP) Baru
                    </h3>
                    <p className="text-[11px] text-stone-400">
                      Ambil nominal pagu anggaran event baru secara realtime dari Google Sheets milik Anda.
                    </p>
                  </div>

                  <div className="bg-stone-900/30 p-4 border border-stone-850 rounded-lg space-y-3.5">
                    <p className="text-[10.5px] text-stone-400">
                      <strong>Format Kolom Google Sheets Pengimpor:</strong> Kolom A: <code className="text-emerald-400">Nama Anggaran</code> • Kolom B: <code className="text-emerald-400">Nominal Budget (angka)</code> • Kolom C: <code className="text-emerald-400">Lokasi</code> • Kolom D: <code className="text-emerald-400">PIC Name</code> • Kolom E: <code className="text-emerald-400">Deskripsi</code>. Baris 1 merupakan kepala tabel (Header).
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                      <div className="md:col-span-7">
                        <label className="text-[10px] font-mono block text-stone-500 mb-1">SPREADSHEET LINK ATAU ID</label>
                        <input
                          type="text"
                          placeholder="Nilai ID: 1aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                          value={importSheetId}
                          onChange={(e) => setImportSheetId(e.target.value)}
                          className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-emerald-500 font-sans text-xs"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="text-[10px] font-mono block text-stone-500 mb-1">RANGE RANGE (ID EX: Sheet1!A1:E20)</label>
                        <input
                          type="text"
                          placeholder="Sheet1!A1:E10"
                          value={importRange}
                          onChange={(e) => setImportRange(e.target.value)}
                          className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-emerald-500 font-sans text-xs text-center"
                        />
                      </div>
                      <div className="md:col-span-2 flex items-end">
                        <button
                          onClick={handleFetchImportDryRun}
                          disabled={sheetLoading}
                          className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-600 text-stone-100 font-semibold rounded text-xs transition-colors cursor-pointer"
                        >
                          Tarik Data
                        </button>
                      </div>
                    </div>

                    {/* Dry Run Data preview box list if loaded */}
                    {dryRunData.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t border-stone-850">
                        <div className="flex justify-between items-center bg-stone-900/60 p-2 rounded">
                          <span className="text-xs font-bold text-stone-300">Preview Hub Data ({dryRunData.length} Rancangan Anggaran):</span>
                          <button
                            onClick={executeImportFromSheets}
                            disabled={importingSheet}
                            className="px-3.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-stone-100 font-bold rounded text-[11px] transition-colors cursor-pointer shadow"
                          >
                            Setujui & Import Sekarang
                          </button>
                        </div>
                        <div className="max-h-[140px] overflow-y-auto space-y-1 bg-stone-950/70 p-2 rounded border border-stone-850">
                          {dryRunData.map((item, id) => (
                            <div key={id} className="flex justify-between text-[11px] border-b border-stone-900/60 pb-1.5 last:border-0 last:pb-0">
                              <span className="text-stone-300 font-medium truncate max-w-sm">{item.name}</span>
                              <div className="text-right">
                                <span className="text-emerald-400 font-mono font-semibold block">Rp {item.budget.toLocaleString()}</span>
                                <span className="text-[9px] text-stone-500">{item.location} • PIC: {item.pic}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: GOOGLE DOCS */}
            {activeSubTab === "docs" && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-400" /> Google Docs LPJ Report Generator
                  </h3>
                  <p className="text-[11px] text-stone-400">Kemasi data pengajuan biaya dan monitoring profit suatu event dalam format Google Document rancangan rapi siap cetak.</p>
                </div>

                <div className="bg-stone-900/30 p-5 border border-stone-850 rounded-lg space-y-4 max-w-xl">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-stone-300 block">Pilih Event Terdaftar</label>
                    <select
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2.5 text-stone-200 focus:outline-none focus:border-indigo-500 text-xs"
                    >
                      <option value="">-- Silakan Pilih Event Project --</option>
                      {events.map(ev => {
                        const relSp = expenses.filter(e => e.eventId === ev.id && (e.status === "Approved" || e.status === "Reimbursed"));
                        const totalSpend = relSp.reduce((p, c) => p + c.amount, 0);
                        return (
                          <option key={ev.id} value={ev.id}>
                            {ev.name} ({ev.status}) - Budget: Rp {ev.budgetLimit.toLocaleString()} (Terpakai: Rp {totalSpend.toLocaleString()})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <p className="text-[10px] text-stone-500 leading-relaxed">
                    Dokumen Google Docs yang dihasilkan akan berisi kop laporan formal, status agenda/proyek, detail target keuangan/beban realisasi, sisa saldo cadangan, persentase efisiensi realisasi belanja, serta rincian data transaksi cash-out/in secara terlampir.
                  </p>

                  <button
                    onClick={handleGenerateDocReport}
                    disabled={docsLoading || !selectedEventId}
                    className="w-full font-bold text-xs bg-indigo-600 hover:bg-indigo-500 disabled:bg-stone-800 disabled:text-stone-500 text-white rounded p-2.5 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {docsLoading ? (
                      <>Sedang Menghasilkan Dokumen...</>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" /> Generate Laporan Pertanggungjawaban (LPJ) Docs
                      </>
                    )}
                  </button>

                  {/* Output Result Docs Box */}
                  {exportedDocUrl && (
                    <div className="flex items-center justify-between p-3.5 bg-indigo-500/10 border border-indigo-500/30 rounded-lg mt-4 animate-fadeIn">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold block text-indigo-300 truncate pr-1">Google Doc Selesai Digenerate!</span>
                          <span className="text-[10px] text-stone-400 block truncate">{exportedDocTitle} (LPJ)</span>
                        </div>
                      </div>
                      <a
                        href={exportedDocUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-md text-xs transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer shadow"
                      >
                        Buka Google Docs <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* SUB-TAB 4: GOOGLE CONTACTS */}
            {activeSubTab === "contacts" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-cyan-400" /> Google Contacts Directory
                    </h3>
                    <p className="text-[11px] text-stone-400">Sinkronisasikan direktori rekanan vendor, kontraktor, sponsor, atau manajer lapangan (PIC) langsung dari kontak Google Anda.</p>
                  </div>
                  <button
                    onClick={() => fetchContacts()}
                    className="p-1 px-2.5 border border-stone-800 bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs rounded transition-colors flex items-center gap-1 cursor-pointer font-semibold"
                    disabled={isContactsLoading}
                  >
                    <RefreshCcw className={`w-3 h-3 ${isContactsLoading ? "animate-spin" : ""}`} /> Muat Ulang
                  </button>
                </div>

                {/* Filter and Search */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-stone-500" />
                  <input
                    type="text"
                    placeholder="Ketik untuk mencuri filter kontak..."
                    value={contactsSearch}
                    onChange={(e) => setContactsSearch(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-850 rounded p-2 pl-8.5 text-stone-300 focus:outline-none focus:border-cyan-500 text-xs"
                  />
                </div>

                {/* Contacts List Grid wrapper */}
                {isContactsLoading ? (
                  <div className="py-20 text-center space-y-2">
                    <RefreshCcw className="w-6 h-6 text-cyan-500 animate-spin mx-auto" />
                    <span className="text-xs text-stone-400 block font-mono">Menghubungi People API...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
                    {contacts.filter(c => c.name.toLowerCase().includes(contactsSearch.toLowerCase()) || c.email.toLowerCase().includes(contactsSearch.toLowerCase())).length === 0 ? (
                      <div className="col-span-full text-center py-12 bg-stone-900/20 border border-dashed border-stone-850 rounded text-stone-500 text-xs">
                        {contactsSearch ? "Tidak ada kontak cocok dengan pencarian." : "Tidak ada kontak ditemukan di akun Google Workspace Anda."}
                      </div>
                    ) : (
                      contacts
                        .filter(c => c.name.toLowerCase().includes(contactsSearch.toLowerCase()) || c.email.toLowerCase().includes(contactsSearch.toLowerCase()))
                        .map((c, id) => (
                          <div 
                            key={id} 
                            className="bg-stone-900/40 border border-stone-850 rounded-lg p-3 flex justify-between items-center"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-stone-200 block truncate">{c.name}</span>
                              <span className="text-[10px] text-stone-400 block font-mono truncate">{c.email}</span>
                              <span className="text-[9px] text-cyan-400 block font-mono">{c.phone}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => {
                                  setEmailTo(c.email);
                                  setActiveSubTab("gmail");
                                  showToast(`Kontak "${c.name}" terpilih sebagai penerima email!`, "info");
                                }}
                                className="p-1 px-2 border border-stone-850 bg-stone-950 hover:bg-stone-800 text-[10px] text-rose-400 font-semibold rounded transition-colors cursor-pointer flex items-center gap-0.5"
                                title="Kirim Surat via Gmail"
                              >
                                <Mail className="w-2.5 h-2.5" /> Gmail
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 5: GMAIL DISPATCHER */}
            {activeSubTab === "gmail" && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display font-bold text-sm text-stone-200 flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-rose-400" /> Gmail Automated Dispatcher
                  </h3>
                  <p className="text-[11px] text-stone-400">Kirimkan notifikasi tagihan operational, brief realisasi budget sponsor, atau tagihan LPJ langsung dari kotak masuk Google Mail Anda.</p>
                </div>

                <form onSubmit={handleSendGmail} className="space-y-4 bg-stone-900/30 p-4 border border-stone-850 rounded-lg max-w-2xl">
                  
                  {/* Select target Event for Autofill indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono block text-stone-400">1. INPUT/PILIH EVENT SUMBER DATA</label>
                      <select
                        value={selectedGmailEventId}
                        onChange={(e) => setSelectedGmailEventId(e.target.value)}
                        className="w-full bg-stone-950 border border-stone-850 rounded p-2 text-stone-200 focus:outline-none focus:border-rose-500 text-xs"
                      >
                        <option value="">-- Hubungkan dengan Event --</option>
                        {events.map(ev => (
                          <option key={ev.id} value={ev.id}>{ev.name} ({ev.status})</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono block text-stone-400">2. TEMPLATE FILTER DOKUMEN</label>
                      <select
                        value={selectedTemplate}
                        onChange={(e) => handleTemplateSelection(e.target.value)}
                        className="w-full bg-stone-950 border border-stone-850 rounded p-2 text-stone-200 focus:outline-none focus:border-rose-500 text-xs"
                      >
                        <option value="custom">Kustom (Tulis Surat Sendiri)</option>
                        <option value="status_approval" disabled={!selectedGmailEventId}>Notifikasi Pencairan Dana Operational</option>
                        <option value="profitability_brief" disabled={!selectedGmailEventId}>Evaluasi Laba Realisasi bagi Sponsor & Investor</option>
                      </select>
                    </div>
                  </div>

                  {/* Recipient box */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono block text-stone-400">PENGIRIM GOOGLE DRIVE RECIPIENT EMAIL</label>
                    <input
                      type="email"
                      placeholder="contoh: client-vendor@sponsor.com"
                      required
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-850 rounded p-2 text-stone-200 focus:outline-none focus:border-rose-400 text-xs"
                    />
                  </div>

                  {/* Subject line */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono block text-stone-400">SUBJEK EMAIL PERINGATAN (SUBJECT)</label>
                    <input
                      type="text"
                      placeholder="Subjek laporan email di sini..."
                      required
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-850 rounded p-2 text-stone-200 focus:outline-none focus:border-rose-400 text-xs"
                    />
                  </div>

                  {/* Rich text Body */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono block text-stone-400">ISI PESAN EMAIL (MENDUKUNG FORMAT HTML)</label>
                    <textarea
                      rows={6}
                      placeholder="Tuliskan pesan markup html/teks di sini..."
                      required
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-850 rounded p-2 font-mono text-stone-300 focus:outline-none focus:border-rose-400 text-xs leading-relaxed"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={gmailLoading}
                    className="w-full py-2.5 bg-rose-700 hover:bg-rose-600 disabled:bg-stone-800 disabled:text-stone-500 text-stone-100 font-bold rounded text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow shadow-rose-950/20"
                  >
                    {gmailLoading ? (
                      <>Sedang Mengirim via Gmail...</>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Kirim Email Resmi ke Penerima
                      </>
                    )}
                  </button>

                </form>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
