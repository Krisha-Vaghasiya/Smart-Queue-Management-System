
const PDFDocument = require('pdfkit');
const Token = require('../models/Token');

const HOSPITAL_TIME_ZONE = 'Asia/Kolkata';

// Get today's date in the hospital timezone.
const getHospitalToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

// Validate YYYY-MM-DD dates.
const validDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Add one calendar day.
const addOneDay = (dateString) => {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

// Format date for the PDF.
const formatDate = (date) => {
  if (!date) return '-';

  return new Date(date).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// Shorten long table values.
const shortText = (value, maxLength = 25) => {
  const text = String(value ?? '-');

  return text.length > maxLength
    ? `${text.slice(0, maxLength - 3)}...`
    : text;
};

// Fetch appointments within the selected date range.
const getTokens = async (fromDate, toDate) => {
  const start = new Date(`${fromDate}T00:00:00.000Z`);
  const end = new Date(`${addOneDay(toDate)}T00:00:00.000Z`);

  return Token.find({
    appointmentDate: {
      $gte: start,
      $lt: end,
    },
  })
    .populate('patientId', 'fullName phone')
    .populate('doctorId', 'name specialization')
    .populate('departmentId', 'name')
    .sort({ appointmentDate: 1, createdAt: 1 });
};

// Calculate token statistics.
const getCounts = (tokens) => {
  const counts = {
    total: tokens.length,
    waiting: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
    missed: 0,
    emergency: 0,
    walkIn: 0,
    latePreserved: 0,
  };

  tokens.forEach((token) => {
    if (token.status === 'waiting') counts.waiting++;
    if (token.status === 'in_progress') counts.inProgress++;
    if (token.status === 'completed') counts.completed++;
    if (token.status === 'cancelled') counts.cancelled++;
    if (token.status === 'missed') counts.missed++;

    if (token.priority === 'emergency') counts.emergency++;
    if (token.isWalkIn) counts.walkIn++;

    if (token.arrivalStatus === 'late_preserved') {
      counts.latePreserved++;
    }
  });

  return counts;
};

// Create doctor-wise or department-wise breakdown.
const getBreakdown = (tokens, type) => {
  const groups = new Map();

  tokens.forEach((token) => {
    const item =
      type === 'doctor'
        ? token.doctorId
        : token.departmentId;

    const id = item?._id
      ? String(item._id)
      : 'unknown';

    const name =
      item?.name ||
      (type === 'doctor' ? 'Unknown Doctor' : 'Unknown Department');

    if (!groups.has(id)) {
      groups.set(id, {
        name,
        ...getCounts([]),
      });
    }

    const group = groups.get(id);
    const counts = getCounts([token]);

    Object.keys(counts).forEach((key) => {
      group[key] += counts[key];
    });
  });

  return [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
};

// Create date-wise breakdown.
const getDailyBreakdown = (tokens) => {
  const groups = new Map();

  tokens.forEach((token) => {
    const date = new Date(token.appointmentDate)
      .toISOString()
      .slice(0, 10);

    if (!groups.has(date)) {
      groups.set(date, {
        date,
        ...getCounts([]),
      });
    }

    const group = groups.get(date);
    const counts = getCounts([token]);

    Object.keys(counts).forEach((key) => {
      group[key] += counts[key];
    });
  });

  return [...groups.values()].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
};

// Draw the PDF header.
const drawHeader = (doc, title, period) => {
  doc
    .font('Helvetica-Bold')
    .fontSize(17)
    .fillColor('#2563eb')
    .text('QTrack', 40, 28);

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#111827')
    .text(title, 40, 51);

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#6b7280')
    .text(period, 40, 66);

  doc
    .moveTo(40, 84)
    .lineTo(doc.page.width - 40, 84)
    .strokeColor('#d1d5db')
    .stroke();

  doc.y = 96;
};

// Add page breaks when required.
const ensureSpace = (doc, requiredHeight) => {
  const bottom = doc.page.height - doc.page.margins.bottom;

  if (doc.y + requiredHeight > bottom) {
    doc.addPage();
  }
};

// Draw section heading.
const drawSectionTitle = (doc, title) => {
  ensureSpace(doc, 35);

  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor('#1f2937')
    .text(title, 40, doc.y);

  doc.y += 23;
};

// Draw a table and repeat its heading on new pages.
const drawTable = (doc, headers, rows, widths) => {
  const rowHeight = 25;
  const tableWidth = widths.reduce((sum, width) => sum + width, 0);

  const drawRow = (values, isHeader = false) => {
    const y = doc.y;
    const background = isHeader ? '#eff6ff' : '#ffffff';
    const border = '#dbe3ef';

    doc
      .rect(40, y, tableWidth, rowHeight)
      .fillAndStroke(background, border);

    let x = 40;

    values.forEach((value, index) => {
      const maxLength = Math.max(
        7,
        Math.floor((widths[index] - 9) / 4.5)
      );

      doc
        .font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isHeader ? 8 : 7.5)
        .fillColor(isHeader ? '#1e40af' : '#374151')
        .text(
          shortText(value, maxLength),
          x + 4,
          y + 8,
          {
            width: widths[index] - 8,
            height: 12,
            lineBreak: false,
          }
        );

      x += widths[index];
    });

    doc.y += rowHeight;
  };

  ensureSpace(doc, rowHeight);
  drawRow(headers, true);

  rows.forEach((row) => {
    const bottom = doc.page.height - doc.page.margins.bottom;

    if (doc.y + rowHeight > bottom) {
      doc.addPage();
      drawRow(headers, true);
    }

    drawRow(row);
  });

  doc.y += 12;
};

// Draw summary statistics.
const drawSummary = (doc, counts) => {
  drawSectionTitle(doc, 'Appointment Summary');

  const rows = [
    ['Total Tokens', counts.total],
    ['Waiting', counts.waiting],
    ['In Progress', counts.inProgress],
    ['Completed', counts.completed],
    ['Cancelled', counts.cancelled],
    ['Missed Turn', counts.missed],
    ['Emergency Tokens', counts.emergency],
    ['Walk-in Tokens', counts.walkIn],
    ['Late Preserved', counts.latePreserved],
  ];

  drawTable(
    doc,
    ['Metric', 'Count'],
    rows,
    [400, 115]
  );
};

// Common doctor/department breakdown table.
const drawBreakdownTable = (doc, title, items) => {
  drawSectionTitle(doc, title);

  const rows = items.map((item) => [
    item.name,
    item.total,
    item.waiting,
    item.inProgress,
    item.completed,
    item.cancelled,
    item.missed,
  ]);

  if (!rows.length) {
    rows.push(['No records', 0, 0, 0, 0, 0, 0]);
  }

  drawTable(
    doc,
    [
      'Name',
      'Total',
      'Waiting',
      'Active',
      'Done',
      'Cancel',
      'Missed',
    ],
    rows,
    [140, 50, 60, 55, 60, 75, 75]
  );
};

// Draw daily breakdown table.
const drawDailyTable = (doc, items) => {
  drawSectionTitle(doc, 'Daily Appointment Breakdown');

  const rows = items.map((item) => [
    formatDate(item.date),
    item.total,
    item.waiting,
    item.completed,
    item.cancelled,
    item.missed,
  ]);

  if (!rows.length) {
    rows.push(['No records', 0, 0, 0, 0, 0]);
  }

  drawTable(
    doc,
    ['Date', 'Total', 'Waiting', 'Done', 'Cancel', 'Missed'],
    rows,
    [115, 75, 80, 80, 85, 80]
  );
};

// Draw individual token records.
const drawTokenTable = (doc, tokens) => {
  drawSectionTitle(doc, 'Appointment Details');

  const rows = tokens.map((token) => {
    let tokenType = 'Regular';

    if (token.priority === 'emergency') {
      tokenType = 'Emergency';
    } else if (token.isWalkIn) {
      tokenType = 'Walk-in';
    }

    return [
      formatDate(token.appointmentDate),
      token.tokenId,
      token.patientId?.fullName || 'Unknown',
      token.doctorId?.name || 'Unknown',
      token.departmentId?.name || 'Unknown',
      token.status?.replace('_', ' ') || '-',
      tokenType,
    ];
  });

  if (!rows.length) {
    rows.push(['-', '-', 'No appointments', '-', '-', '-', '-']);
  }

  drawTable(
    doc,
    [
      'Date',
      'Token',
      'Patient',
      'Doctor',
      'Department',
      'Status',
      'Type',
    ],
    rows,
    [65, 55, 90, 85, 80, 70, 65]
  );
};

// Generate and send PDF to the browser.

const sendPdf = (res, title, period, filename, drawContent) => {
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: 100,
      bottom: 45,
      left: 40,
      right: 40,
    },
    bufferPages: true,
  });

  res.setHeader('Content-Type', 'application/pdf');

  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${filename}"`
  );

  doc.pipe(res);

  // Draw a header on every page.
  doc.on('pageAdded', () => {
    drawHeader(doc, title, period);
  });

  drawHeader(doc, title, period);

  drawContent(doc);

  // Add page numbers without creating additional pages.
  const pageRange = doc.bufferedPageRange();

  for (
    let page = pageRange.start;
    page < pageRange.start + pageRange.count;
    page++
  ) {
    doc.switchToPage(page);

    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#6b7280')
      .text(
        `Page ${page + 1} of ${pageRange.count}`,
        40,
        doc.page.height - 60,
        {
          width: doc.page.width - 80,
          align: 'right',
          lineBreak: false,
        }
      );
  }

  doc.end();
};

// GET /api/reports/superadmin
// Super Admin downloads a hospital report.
exports.downloadSuperAdminReport = async (req, res, next) => {
  try {
    const today = getHospitalToday();

    const fromDate = req.query.fromDate || today;
    const toDate = req.query.toDate || fromDate;

    if (!validDate(fromDate) || !validDate(toDate)) {
      return res.status(400).json({
        message: 'Please provide valid dates in YYYY-MM-DD format',
      });
    }

    if (fromDate > toDate) {
      return res.status(400).json({
        message: 'Start date cannot be after end date',
      });
    }

    const tokens = await getTokens(fromDate, toDate);

    const counts = getCounts(tokens);
    const doctorBreakdown = getBreakdown(tokens, 'doctor');
    const departmentBreakdown = getBreakdown(tokens, 'department');
    const dailyBreakdown = getDailyBreakdown(tokens);

    const period = `Report period: ${fromDate} to ${toDate}`;

    const filename =
      `qtrack-hospital-report-${fromDate}-to-${toDate}.pdf`;

    return sendPdf(
      res,
      'Hospital Activity Report',
      period,
      filename,
      (doc) => {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#4b5563')
          .text(
            `Generated: ${new Date().toLocaleString('en-IN', {
              timeZone: HOSPITAL_TIME_ZONE,
            })}`
          );

        doc.y += 12;

        drawSummary(doc, counts);

        drawBreakdownTable(
          doc,
          'Doctor-wise Appointment Report',
          doctorBreakdown
        );

        drawBreakdownTable(
          doc,
          'Department-wise Appointment Report',
          departmentBreakdown
        );

        drawDailyTable(doc, dailyBreakdown);

        drawTokenTable(doc, tokens);
      }
    );
  } catch (error) {
    return next(error);
  }
};

// GET /api/reports/receptionist
// Receptionist downloads one day's operational report.
exports.downloadReceptionistReport = async (req, res, next) => {
  try {
    const date = req.query.date || getHospitalToday();

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid date in YYYY-MM-DD format',
      });
    }

    const tokens = await getTokens(date, date);

    const counts = getCounts(tokens);
    const doctorBreakdown = getBreakdown(tokens, 'doctor');
    const departmentBreakdown = getBreakdown(tokens, 'department');

    return sendPdf(
      res,
      'Daily Hospital Operations Report',
      `Report date: ${date}`,
      `qtrack-daily-report-${date}.pdf`,
      (doc) => {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#4b5563')
          .text(
            `Generated: ${new Date().toLocaleString('en-IN', {
              timeZone: HOSPITAL_TIME_ZONE,
            })}`
          );

        doc.y += 12;

        drawSummary(doc, counts);

        drawBreakdownTable(
          doc,
          'Doctor-wise Daily Activity',
          doctorBreakdown
        );

        drawBreakdownTable(
          doc,
          'Department-wise Daily Activity',
          departmentBreakdown
        );

        drawTokenTable(doc, tokens);
      }
    );
  } catch (error) {
    return next(error);
  }
};
