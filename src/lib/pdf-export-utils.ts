import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { SectorObject, CriminalCase } from './types';

interface PdfReportOptions {
  title: string;
  subtitle?: string;
  data: SectorObject[];
  chartElement: HTMLElement | null;
  filename: string;
}

export async function generateSectorPdfReport({
  title,
  subtitle = 'SATRESKRIM POLRES KUTAI KARTANEGARA',
  data,
  chartElement,
  filename,
}: PdfReportOptions) {
  if (!data || data.length === 0) {
    console.warn('No data to export to PDF');
    return;
  }

  // Create A4 Landscape PDF for better multi-column detail presentation
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm
  const margin = 14;

  // 1. Header Section
  doc.setFillColor(30, 41, 59); // Slate 800
  doc.rect(0, 0, pageWidth, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title.toUpperCase(), margin, 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(subtitle, margin, 16);

  // Date and total info on top right
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFontSize(8);
  doc.text(`Dicetak: ${dateStr} WIB`, pageWidth - margin, 10, { align: 'right' });
  doc.text(`Total Entitas: ${data.length} Data`, pageWidth - margin, 16, { align: 'right' });

  let currentY = 28;

  // 2. Chart Section (Atas) - Full Width & High Resolution
  if (chartElement) {
    try {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text('GRAFIK STATISTIK SEKTOR', margin, currentY);
      currentY += 5;

      const canvas = await (html2canvas as any)(chartElement, {
        scale: 3, // High DPI rendering for sharp text and crisp graphics
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const imgProps = doc.getImageProperties(imgData);

      // Chart spans the full printable width of the paper (margin to margin)
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      doc.addImage(imgData, 'PNG', margin, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 8;
    } catch (err) {
      console.error('Error rendering chart to image for PDF:', err);
      currentY += 6;
    }
  }

  // 3. Detailed Data Table Section (Bawah)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('TABEL DETAIL DATA ENTITAS', margin, currentY);
  currentY += 4;

  const tableHead = [
    [
      'No',
      'Nama Entitas / Perusahaan',
      'Kategori',
      'Pemilik / PJ',
      'Status Operasional',
      'Legalitas',
      'Luas (Ha)',
      'Lokasi & Koordinat',
      'Atensi Pimpinan',
      'Petugas Inputor',
      'Keterangan',
    ],
  ];

  const tableBody = data.map((item, index) => {
    const statusText =
      item.status === 'active'
        ? 'Aktif'
        : item.status === 'inactive'
        ? 'Tidak Aktif'
        : item.status === 'disputed'
        ? 'Sengketa'
        : item.status || '-';

    const legalText = item.legalStatus || 'Belum diketahui';
    const areaText = item.area ? `${item.area} Ha` : '-';
    
    const coordText = item.latitude && item.longitude 
      ? `(${item.latitude}, ${item.longitude})`
      : '';
    const locText = [item.location, coordText].filter(Boolean).join('\n');

    const atensiText = item.hasAtensi
      ? `ADA ATENSI${item.atensiComment ? `:\n${item.atensiComment}` : ''}`
      : 'Tidak ada';

    const submitterText = item.submittedBy
      ? `${item.submittedBy.name || ''}\n${item.submittedBy.pangkat || ''} ${item.submittedBy.nrp ? `(${item.submittedBy.nrp})` : ''}\nUnit ${item.submittedBy.unit || '-'}`
      : '-';

    return [
      (index + 1).toString(),
      item.name || '-',
      item.subType || '-',
      item.owner || '-',
      statusText,
      legalText,
      areaText,
      locText,
      atensiText,
      submitterText,
      item.description || '-',
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: tableHead,
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59], // Slate 800
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [51, 65, 85], // Slate 700
      valign: 'top',
      cellPadding: 2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Slate 50
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' }, // No
      1: { cellWidth: 32, fontStyle: 'bold' }, // Nama
      2: { cellWidth: 22 }, // Kategori
      3: { cellWidth: 25 }, // Pemilik
      4: { cellWidth: 22, halign: 'center' }, // Status
      5: { cellWidth: 22, halign: 'center' }, // Legalitas
      6: { cellWidth: 18, halign: 'right' }, // Luas
      7: { cellWidth: 38 }, // Lokasi & Koordinat
      8: { cellWidth: 28 }, // Atensi
      9: { cellWidth: 28 }, // Petugas Inputor
      10: { cellWidth: 'auto' }, // Keterangan
    },
    margin: { top: 18, bottom: 15, left: margin, right: margin },
    didDrawPage: (dataArg) => {
      // Header for pages > 1
      if (dataArg.pageNumber > 1) {
        doc.setFillColor(30, 41, 59);
        doc.rect(0, 0, pageWidth, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(`${title.toUpperCase()} (Lanjutan)`, margin, 8);
      }

      // Footer with page numbering
      const totalPages = (doc as any).internal.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Halaman ${dataArg.pageNumber} dari ${totalPages}`,
        pageWidth - margin,
        pageHeight - 6,
        { align: 'right' }
      );
      doc.text(
        'Laporan Resmi Polres Kutai Kartanegara - Kerahasiaan Terjaga',
        margin,
        pageHeight - 6
      );
    },
  });

  // Save the PDF
  doc.save(`${filename}.pdf`);
}

interface CriminalCasesPdfReportOptions {
  title?: string;
  subtitle?: string;
  data: CriminalCase[];
  chartElement: HTMLElement | null;
  filename: string;
}

export async function generateCriminalCasesPdfReport({
  title = 'LAPORAN DATA PERKARA / LAPORAN POLISI',
  subtitle = 'SATRESKRIM POLRES KUTAI KARTANEGARA',
  data,
  chartElement,
  filename,
}: CriminalCasesPdfReportOptions) {
  if (!data || data.length === 0) {
    console.warn('No criminal cases data to export');
    return;
  }

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm
  const margin = 14;

  // 1. Header Section
  doc.setFillColor(30, 41, 59); // Slate 800
  doc.rect(0, 0, pageWidth, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title.toUpperCase(), margin, 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(subtitle, margin, 16);

  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFontSize(8);
  doc.text(`Dicetak: ${dateStr} WIB`, pageWidth - margin, 10, { align: 'right' });
  doc.text(`Total Perkara: ${data.length} Data`, pageWidth - margin, 16, { align: 'right' });

  let currentY = 27;

  // 2. Summary Cards Section (Ikhtisar Cards - Paling Atas)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('IKHTISAR RINGKASAN PERKARA', margin, currentY);
  currentY += 4;

  const totalPerkara = data.length;
  const totalLidik = data.filter((c) => c.status_perkara === 'Lidik').length;
  const totalSidik = data.filter((c) => c.status_perkara === 'Sidik').length;
  const totalHenti = data.filter((c) =>
    ['Henti Lidik', 'Henti Sidik'].includes(c.status_perkara)
  ).length;
  const totalSelesai = data.filter((c) =>
    ['P21', 'HAP 1', 'HAP 2'].includes(c.status_perkara)
  ).length;

  const cardGap = 3;
  const numCards = 5;
  const totalPrintableWidth = pageWidth - margin * 2; // 269mm
  const cardWidth = (totalPrintableWidth - cardGap * (numCards - 1)) / numCards; // ~51.4mm
  const cardHeight = 15;

  const cardsData = [
    { label: 'TOTAL PERKARA', count: totalPerkara, sub: 'Semua Laporan', bg: [30, 41, 59], text: [255, 255, 255] },
    { label: 'PENYIDIKAN (SIDIK)', count: totalSidik, sub: 'Proses Sidik', bg: [37, 99, 235], text: [255, 255, 255] },
    { label: 'PENYELIDIKAN (LIDIK)', count: totalLidik, sub: 'Proses Lidik', bg: [217, 119, 6], text: [255, 255, 255] },
    { label: 'HENTI (LIDIK/SIDIK)', count: totalHenti, sub: 'Penghentian', bg: [225, 29, 72], text: [255, 255, 255] },
    { label: 'SELESAI (P21/HAP)', count: totalSelesai, sub: 'Berkas Lengkap', bg: [16, 185, 129], text: [255, 255, 255] },
  ];

  cardsData.forEach((card, index) => {
    const x = margin + index * (cardWidth + cardGap);
    const y = currentY;

    doc.setFillColor(card.bg[0], card.bg[1], card.bg[2]);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'F');

    doc.setTextColor(card.text[0], card.text[1], card.text[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(card.label, x + 3, y + 4.2);

    doc.setFontSize(11);
    doc.text(card.count.toString(), x + 3, y + 9.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.text(card.sub, x + 3, y + 13.2);
  });

  currentY += cardHeight + 6;

  // 3. Chart Section (Middle)
  if (chartElement) {
    try {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text('GRAFIK SEBARAN PERKARA PER UNIT', margin, currentY);
      currentY += 4;

      const canvas = await (html2canvas as any)(chartElement, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const imgProps = doc.getImageProperties(imgData);

      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      doc.addImage(imgData, 'PNG', margin, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 8;
    } catch (err) {
      console.error('Error rendering chart to image for criminal cases PDF:', err);
      currentY += 6;
    }
  }

  // 4. Detailed Data Table Section with Sub-rows (Bottom)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('TABEL DETAIL DATA PERKARA & KET. PENYIDIK', margin, currentY);
  currentY += 4;

  const tableHead = [
    [
      'No',
      'Nomor & Tanggal LP',
      'Jenis & Unit',
      'Pelapor (Status)',
      'Terlapor',
      'Perkara & Pasal',
      'Status Perkara',
      'Petugas Inputor',
    ],
  ];

  const tableBody: any[] = [];

  data.forEach((item, index) => {
    const dateStr =
      item.tanggal_laporan instanceof Date
        ? item.tanggal_laporan.toLocaleDateString('id-ID')
        : (item.tanggal_laporan as any)?.toDate
        ? (item.tanggal_laporan as any).toDate().toLocaleDateString('id-ID')
        : '-';

    const nomorTanggal = `${item.nomor_laporan || '-'}\nTgl: ${dateStr}`;
    const jenisUnit = `${item.jenis_laporan || '-'}\nUnit ${item.unit || '-'}`;
    const pelaporText = item.pelapor
      ? `${item.pelapor.nama || '-'}\n(${item.pelapor.status || 'Pelapor'})`
      : '-';
    const terlaporText = item.terlapor?.nama || '-';
    const perkaraPasal = `${item.perkara || '-'}${item.pasal ? `\nPasal: ${item.pasal}` : ''}`;
    const statusText = item.status_perkara || '-';

    const submitterText = item.reportedBy
      ? `${item.reportedBy.name || '-'}\n${item.reportedBy.pangkat || ''} ${item.reportedBy.nrp ? `(${item.reportedBy.nrp})` : ''}`
      : '-';

    // Main row
    tableBody.push([
      (index + 1).toString(),
      nomorTanggal,
      jenisUnit,
      pelaporText,
      terlaporText,
      perkaraPasal,
      statusText,
      submitterText,
    ]);

    // Sub-row for Kronologi and Keterangan Penyidik (colSpan 8)
    const kronologiContent = item.kronologi ? item.kronologi.trim() : 'Belum ada data kronologi.';
    const keteranganContent = item.keterangan_penyidik
      ? item.keterangan_penyidik.trim()
      : 'Belum ada catatan/keterangan penyidik.';

    const detailText = `📌 KRONOLOGI KEJADIAN:\n${kronologiContent}\n\n💬 KETERANGAN PENYIDIK / ATENSI:\n${keteranganContent}`;

    tableBody.push([
      {
        content: detailText,
        colSpan: 8,
        styles: {
          fillColor: [241, 245, 249], // Slate 100
          textColor: [30, 41, 59], // Slate 800
          fontSize: 7.2,
          cellPadding: 3.5,
          fontStyle: 'normal',
        },
      },
    ]);
  });

  autoTable(doc, {
    startY: currentY,
    head: tableHead,
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59], // Slate 800
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [51, 65, 85],
      valign: 'top',
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' }, // No
      1: { cellWidth: 42, fontStyle: 'bold' }, // Nomor & Tgl
      2: { cellWidth: 24 }, // Jenis & Unit
      3: { cellWidth: 32 }, // Pelapor
      4: { cellWidth: 32 }, // Terlapor
      5: { cellWidth: 50 }, // Perkara & Pasal
      6: { cellWidth: 28, halign: 'center' }, // Status
      7: { cellWidth: 'auto' }, // Inputor
    },
    margin: { top: 18, bottom: 15, left: margin, right: margin },
    didDrawPage: (dataArg) => {
      if (dataArg.pageNumber > 1) {
        doc.setFillColor(30, 41, 59);
        doc.rect(0, 0, pageWidth, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text('LAPORAN DATA PERKARA (Lanjutan)', margin, 8);
      }

      const totalPages = (doc as any).internal.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Halaman ${dataArg.pageNumber} dari ${totalPages}`,
        pageWidth - margin,
        pageHeight - 6,
        { align: 'right' }
      );
      doc.text(
        'Laporan Resmi Polres Kutai Kartanegara - Satreskrim',
        margin,
        pageHeight - 6
      );
    },
  });

  doc.save(`${filename}.pdf`);
}
