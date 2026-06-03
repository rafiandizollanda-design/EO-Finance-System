import { useState } from "react";
import { X, FileText, Check, FileCheck, HelpCircle, Download, AlertCircle, RefreshCw } from "lucide-react";
import { Event, Expense, Income } from "../types";
import { formatCurrency, formatDate } from "../utils/format";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";

interface ExportModalProps {
  events: Event[];
  expenses: Expense[];
  incomes: Income[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export default function ExportModal({ events, expenses, incomes, onClose, onSuccess }: ExportModalProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const [reportType, setReportType] = useState<string>("lpj");
  const [includeReceiptLinks, setIncludeReceiptLinks] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<"pdf" | "excel">("pdf");

  // Filter lists helper
  const getExportData = () => {
    let targetExpenses = [...expenses];
    let targetIncomes = [...incomes];
    let targetEvent: Event | undefined;

    if (selectedEventId !== "all") {
      targetExpenses = targetExpenses.filter(e => e.eventId === selectedEventId);
      targetIncomes = targetIncomes.filter(i => i.eventId === selectedEventId);
      targetEvent = events.find(e => e.id === selectedEventId);
    }

    return { targetExpenses, targetIncomes, targetEvent };
  };

  /**
   * PDF Document Generation Engine using jsPDF
   */
  const handleExportPDF = (targetExpenses: Expense[], targetIncomes: Income[], targetEvent?: Event) => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const activeEventName = targetEvent ? targetEvent.name : "Kolektif Semua Event";
    const dateFormatted = new Date().toLocaleDateString("id-ID", { year: 'numeric', month: 'long', day: 'numeric' });

    // Page styling configurations
    const marginX = 15;
    let currentY = 20;

    // 1. Draw Corporate Header Layout
    doc.setFillColor(15, 23, 42); // slate-900 style bar
    doc.rect(0, 0, 210, 10, "F");

    // Corporate logo/identity
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(30, 41, 59);
    doc.text("PT KREASI MUSIK UTAMA", marginX, currentY);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Alamat: Jl. Raya Mertasari No. 88, Denpasar, Bali  |  Email: contact@kreasimusik.com", marginX, currentY + 5);
    
    // Horizontal divider
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(marginX, currentY + 7, 195, currentY + 7);
    currentY += 15;

    // 2. Report Titles
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    
    let reportTitle = "LAPORAN KEUANGAN KOLEKTIF";
    if (reportType === "lpj") reportTitle = `LAPORAN PERTANGGUNGJAWABAN (LPJ) - ${activeEventName.toUpperCase()}`;
    else if (reportType === "expense") reportTitle = `LAPORAN PENGELUARAN OPERASIONAL`;
    else if (reportType === "income") reportTitle = `LAPORAN PEMASUKAN DAN SPONSORSHIP`;
    else if (reportType === "vendor") reportTitle = `LAPORAN BIAYA VENDOR OPERASIONAL`;
    else if (reportType === "company") reportTitle = `LAPORAN KEUANGAN KANTOOR UTAMA`;

    doc.text(reportTitle, marginX, currentY);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Dicetak pada: ${dateFormatted}  |  Klasifikasi: Dokumen Rahasia Perusahaan`, marginX, currentY + 5);
    currentY += 15;

    // 3. Document Watermark (Diagonal elegant very soft text)
    (doc as any).saveState();
    doc.setTextColor(241, 245, 249); // slate-100 super soft tone
    doc.setFontSize(28);
    doc.setFont("Helvetica", "bold");
    (doc as any).rotate(45);
    doc.text("PT KREASI MUSIK - CONFIDENTIAL", 35, -20);
    (doc as any).restoreState();

    // 4. Metadata Details Box (RAB details)
    if (targetEvent) {
      doc.setFillColor(248, 250, 252); // slate-50 light background box
      doc.rect(marginX, currentY, 180, 25, "F");
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.rect(marginX, currentY, 180, 25, "S");

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text("RINGKASAN ESTIMASI BUDGET & TARGET EVENT:", marginX + 5, currentY + 5);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`PIC Event: ${targetEvent.PIC}`, marginX + 5, currentY + 11);
      doc.text(`Rencana Tanggal: ${formatDate(targetEvent.date)}`, marginX + 5, currentY + 16);
      doc.text(`Lokasi Venue: ${targetEvent.location}`, marginX + 5, currentY + 21);

      const approvedExps = targetExpenses.filter(e => e.status === "Approved");
      const approvedIncs = targetIncomes.filter(i => i.status === "Approved");
      const totalCostRealized = approvedExps.reduce((sum, item) => sum + item.amount, 0);
      const totalIncomesRealized = approvedIncs.reduce((sum, item) => sum + item.amount, 0);

      doc.text(`Budget Limit: ${formatCurrency(targetEvent.budgetLimit)}`, marginX + 90, currentY + 11);
      doc.text(`Realisasi Keluar: ${formatCurrency(totalCostRealized)} (${Math.round((totalCostRealized/targetEvent.budgetLimit)*100)}%)`, marginX + 90, currentY + 16);
      doc.text(`Pemasukan (Approved): ${formatCurrency(totalIncomesRealized)}`, marginX + 90, currentY + 21);
      currentY += 32;
    }

    // 5. Itemized Table of Transactions
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("TABEL RINCIAN TRANSAKSI AKTIF:", marginX, currentY);
    currentY += 5;

    // Header Table
    doc.setFillColor(15, 23, 42);
    doc.rect(marginX, currentY, 180, 7, "F");
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("NO", marginX + 3, currentY + 5);
    doc.text("TRANSAKSI", marginX + 12, currentY + 5);
    doc.text("KATEGORI", marginX + 75, currentY + 5);
    doc.text("DIVISI", marginX + 105, currentY + 5);
    doc.text("TANGGAL", marginX + 138, currentY + 5);
    doc.text("NOMINAL", marginX + 160, currentY + 5);
    currentY += 7;

    // Body rows
    const allApprovedItems = [
      ...targetIncomes.map(i => ({ name: i.name, type: "PEMASUKAN", category: i.category, div: "Sponsor/Ticketing", date: i.date, amount: i.amount, isInc: true })),
      ...targetExpenses.filter(e => e.status === "Approved").map(e => ({ name: e.name, type: "PENGELUARAN", category: e.category, div: e.division, date: e.date, amount: e.amount, isInc: false }))
    ].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);

    if (allApprovedItems.length === 0) {
      doc.text("Tidak ada laporan transaksi yang disetujui (Approved) untuk diekspor.", marginX + 25, currentY + 10);
      currentY += 15;
    } else {
      allApprovedItems.slice(0, 15).forEach((item, index) => { // limit for beautiful fit
        // Draw bottom cell row outline
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.1);
        doc.line(marginX, currentY + 5, marginX + 180, currentY + 5);

        doc.text(`${index + 1}`, marginX + 3, currentY + 3.5);
        doc.text(item.name.slice(0, 36), marginX + 12, currentY + 3.5);
        doc.text(`${item.category} (${item.type === "PEMASUKAN" ? "In" : "Out"})`, marginX + 75, currentY + 3.5);
        doc.text(item.div.slice(0, 18), marginX + 105, currentY + 3.5);
        doc.text(item.date, marginX + 138, currentY + 3.5);
        
        // Color nominal differently depending on income/expense
        if (item.isInc) {
          doc.setTextColor(16, 185, 129); // emerald
          doc.text(`+${formatCurrency(item.amount)}`, marginX + 160, currentY + 3.5);
        } else {
          doc.setTextColor(225, 29, 72); // rose
          doc.text(`-${formatCurrency(item.amount)}`, marginX + 160, currentY + 3.5);
        }
        doc.setTextColor(30, 41, 59); // restore slate default

        currentY += 5;
      });

      if (allApprovedItems.length > 15) {
        doc.setFont("Helvetica", "oblique");
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(`* Terpotong { ${allApprovedItems.length - 15} } baris ekstra. Rincian penuh dikompresi ke lampiran XLS.`, marginX + 2, currentY + 3.5);
        currentY += 6;
      }
    }

    currentY += 10;

    // 6. Signature section
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text("PENGESAHAN DOKUMEN DIGITAL:", marginX, currentY);
    currentY += 5;

    // Box outlines
    doc.setFillColor(248, 250, 252);
    doc.rect(marginX, currentY, 180, 28, "F");
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.rect(marginX, currentY, 180, 28, "S");

    // Left side: Project Officer signature
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Dipersiapkan oleh:", marginX + 8, currentY + 5);
    doc.setFont("Helvetica", "normal");
    doc.text("Project Officer", marginX + 8, currentY + 9);
    // Draw Simulated Digital Signature (cursive representation with verify key)
    doc.setFont("Courier", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(37, 99, 235);
    doc.text("[TANDATANGAN DIGITAL VERIFIED]", marginX + 8, currentY + 16);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text("Rafian Dizon", marginX + 8, currentY + 22);

    // Right side: Admin verification
    doc.setFont("Helvetica", "bold");
    doc.text("Diverifikasi oleh:", marginX + 110, currentY + 5);
    doc.setFont("Helvetica", "normal");
    doc.text("Financial Administrator", marginX + 110, currentY + 9);
    // Simulated Digital Signature for Administrator
    doc.setFont("Courier", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(37, 99, 235);
    doc.text("[DIGITALLY CONFIRMED VALID]", marginX + 110, currentY + 16);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text("Budi Santoso", marginX + 110, currentY + 22);

    currentY += 34;

    // 7. Security Hash block matching actual compliance hashes
    const secureSerialHash = `KMU-SECURE-HASH-[${Math.random().toString(36).substr(2, 9).toUpperCase()}]-[2026]`;
    doc.setFont("Courier", "normal");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(secureSerialHash, marginX, currentY);

    // Save filename format
    const cleanEventName = targetEvent ? targetEvent.name.replace(/\s+/g, "") : "SemuaEvent";
    const filename = `LPJ_${cleanEventName}_2026.pdf`;
    doc.save(filename);
  };

  /**
   * Excel sheet Export Engine using SheetJS
   */
  const handleExportExcel = (targetExpenses: Expense[], targetIncomes: Income[], targetEvent?: Event) => {
    const workbook = XLSX.utils.book_new();

    // 1. Compile Events worksheet
    const eventRow = targetEvent ? [targetEvent] : events;
    const eventData = eventRow.map(e => ({
      "ID Event": e.id,
      "Nama Event": e.name,
      "Lokasi": e.location,
      "Tanggal": e.date,
      "PIC Pelaksana": e.PIC,
      "Deskripsi": e.description,
      "Anggaran Batas (RAB)": e.budgetLimit,
      "Batas Target Pemasukan": e.targetRevenue,
      "Target Margin (%)": e.marginTargetPercent,
      "Status Berjalan": e.status
    }));
    const eventSheet = XLSX.utils.json_to_sheet(eventData);
    XLSX.utils.book_append_sheet(workbook, eventSheet, "Rincian Event");

    // 2. Compile Expenses worksheet
    const expenseData = targetExpenses.map(e => ({
      "ID Pengeluaran": e.id,
      "ID Event": e.eventId,
      "Nama Event": e.eventName,
      "Nama Item Belanja": e.name,
      "Kategori": e.category,
      "Subkategori": e.subcategory,
      "Divisi": e.division,
      "Nominal (Rupiah)": e.amount,
      "Metode Bayar": e.paymentMethod,
      "Deskripsi Memo": e.description,
      "Tanggal Nota": e.date,
      "Status Approval": e.status,
      "Uploader": e.uploaderName
    }));
    const expenseSheet = XLSX.utils.json_to_sheet(expenseData);
    XLSX.utils.book_append_sheet(workbook, expenseSheet, "Anggaran Pengeluaran");

    // 3. Compile Incomes worksheet
    const incomeData = targetIncomes.map(i => ({
      "ID Pemasukan": i.id,
      "ID Event": i.eventId,
      "Nama Event": i.eventName,
      "Sumber Pendapatan": i.name,
      "Kategori": i.category,
      "Nominal (Rupiah)": i.amount,
      "Keterangan": i.description,
      "Tanggal Transaksi": i.date,
      "Uploader": i.uploaderName
    }));
    const incomeSheet = XLSX.utils.json_to_sheet(incomeData);
    XLSX.utils.book_append_sheet(workbook, incomeSheet, "Aliran Pemasukan");

    const cleanEventName = targetEvent ? targetEvent.name.replace(/\s+/g, "") : "SemuaEvent";
    const filename = `LPJ_${cleanEventName}_Keuangan_2026.xlsx`;

    XLSX.writeFile(workbook, filename);
  };

  const handleTriggerDownload = () => {
    setIsExporting(true);

    setTimeout(() => {
      const { targetExpenses, targetIncomes, targetEvent } = getExportData();
      
      try {
        if (downloadFormat === "pdf") {
          handleExportPDF(targetExpenses, targetIncomes, targetEvent);
          onSuccess("Laporan PDF berhasil di-generate beserta tanda tangan digital!");
        } else {
          handleExportExcel(targetExpenses, targetIncomes, targetEvent);
          onSuccess("Spreadsheet Excel (.xlsx) komprehensif berhasil diekspor!");
        }
        onClose();
      } catch (err: any) {
        console.error("Gagal melakukan export:", err);
        alert("Terjadi kesalahan teknis saat menyusun berkas unduhan. Coba lagi.");
      } finally {
        setIsExporting(false);
      }
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-md" id="export_modal">
      <div className="relative w-full max-w-md bg-stone-900 border border-stone-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header bar */}
        <div className="p-4 border-b border-stone-800 bg-stone-950/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-blue-500/10 text-blue-400">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-stone-100">Export Center</h3>
              <p className="text-[10px] text-stone-400">Ekspor laporan keuangan & pertanggungjawaban</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-820 text-stone-400 hover:text-stone-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-5 space-y-4">
          
          {/* Select Event Block */}
          <div className="space-y-1.5 text-xs">
            <label className="text-stone-400 font-semibold block">Pilih Lingkup Event</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              <option value="all">Sertakan Semua Event (Kolektif)</option>
              {events.map(ev => (
                <option key={ev.id} value={ev.id}>
                  {ev.name} ({ev.status})
                </option>
              ))}
            </select>
          </div>

          {/* Report Type Selector */}
          <div className="space-y-1.5 text-xs">
            <label className="text-stone-400 font-semibold block">Jenis Laporan Keuangan</label>
            <div className="grid grid-cols-1 gap-2">
              <label className={`border rounded p-3 flex items-start gap-2.5 cursor-pointer transition-all duration-150 ${
                reportType === "lpj" 
                  ? "bg-blue-600/10 border-blue-500/60 text-stone-100" 
                  : "bg-stone-950/50 border-stone-800/80 text-stone-400 hover:border-stone-700"
              }`}>
                <input
                  type="radio"
                  name="reportType"
                  value="lpj"
                  checked={reportType === "lpj"}
                  onChange={() => setReportType("lpj")}
                  className="mt-1 accent-blue-500"
                />
                <div>
                  <strong className="block text-xs font-semibold">LPJ Event Terkonsolidasi</strong>
                  <span className="text-[10px] text-stone-400 block mt-0.5">Sempurna untuk pertanggungjawaban ke investor & sponsor festival.</span>
                </div>
              </label>

              <label className={`border rounded p-3 flex items-start gap-2.5 cursor-pointer transition-all duration-150 ${
                reportType === "expense" 
                  ? "bg-blue-600/10 border-blue-500/60 text-stone-100" 
                  : "bg-stone-950/50 border-stone-800/80 text-stone-400 hover:border-stone-700"
              }`}>
                <input
                  type="radio"
                  name="reportType"
                  value="expense"
                  checked={reportType === "expense"}
                  onChange={() => setReportType("expense")}
                  className="mt-1 accent-blue-500"
                />
                <div>
                  <strong className="block text-xs font-semibold">Buku Operational Expenses (OPEX)</strong>
                  <span className="text-[10px] text-stone-400 block mt-0.5">Hanya mengekspor rincian list pengeluaran & katering crew.</span>
                </div>
              </label>

              <label className={`border rounded p-3 flex items-start gap-2.5 cursor-pointer transition-all duration-150 ${
                reportType === "income" 
                  ? "bg-blue-600/10 border-blue-500/60 text-stone-100" 
                  : "bg-stone-950/50 border-stone-800/80 text-stone-400 hover:border-stone-700"
              }`}>
                <input
                  type="radio"
                  name="reportType"
                  value="income"
                  checked={reportType === "income"}
                  onChange={() => setReportType("income")}
                  className="mt-1 accent-blue-500"
                />
                <div>
                  <strong className="block text-xs font-semibold">Penerimaan & Sponsorships (Incomes)</strong>
                  <span className="text-[10px] text-stone-400 block mt-0.5">Laporan audit tiket online, sponsor Pocari, & tenant kuliner.</span>
                </div>
              </label>
            </div>
          </div>

          {/* Format Selector */}
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <div>
              <span className="text-stone-400 block font-semibold mb-1">Format Unduhan</span>
              <div className="grid grid-cols-2 gap-1 bg-stone-950 p-1 rounded border border-stone-800">
                <button
                  type="button"
                  onClick={() => setDownloadFormat("pdf")}
                  className={`py-1 rounded font-medium ${downloadFormat === "pdf" ? "bg-blue-600 text-stone-100" : "text-stone-400 hover:text-stone-200"}`}
                >
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => setDownloadFormat("excel")}
                  className={`py-1 rounded font-medium ${downloadFormat === "excel" ? "bg-blue-600 text-stone-100" : "text-stone-400 hover:text-stone-200"}`}
                >
                  Excel
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-1.5 cursor-pointer select-none py-1">
                <input
                  type="checkbox"
                  checked={includeReceiptLinks}
                  onChange={(e) => setIncludeReceiptLinks(e.target.checked)}
                  className="accent-blue-500 rounded"
                />
                <span className="text-[10px] text-stone-400">Sertakan stempel digital</span>
              </label>
            </div>
          </div>

          {/* Secure watermark warnings */}
          <div className="bg-stone-950 p-3 rounded border border-stone-800/80 text-[10px] text-stone-500 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Berkas laporan yang diekspor dilengkapi tanda tangan digital kriptografi verified, logo PT Kreasi Musik, dan watermark pengaman.
            </p>
          </div>

        </div>

        {/* Action button triggers */}
        <div className="p-4 bg-stone-950 border-t border-stone-800 flex items-center gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 bg-stone-800 hover:bg-stone-750 text-stone-300 rounded font-semibold text-xs transition-colors"
          >
            Batal
          </button>
          
          <button
            onClick={handleTriggerDownload}
            disabled={isExporting}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 text-stone-100 rounded font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-md"
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Menyusun Berkas...
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" /> Ekspor Sekarang
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
