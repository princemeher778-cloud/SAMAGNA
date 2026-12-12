import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export interface CollectionReceiptPdfInput {
  receiptNumber: string;
  timestamp: string;
  centreName: string;
  centreCode: string;
  collectorCode: string;
  productName: string;
  preliminaryGrade: string;
  grossWeightGrams: number;
  tareWeightGrams: number;
  netWeightGrams: number;
  bagCount: number;
  appliedRatePerKgPaise: number;
  grossValuePaise: number;
  rateSource: string;
  batchCode?: string | null;
}

export interface BatchTagPdfInput {
  batchCode: string;
  productName: string;
  centreName: string;
  districtName: string;
  totalNetGrams: number;
  totalBags: number;
  status: string;
  verifyCode: string;
  verifyUrl: string;
  issuedAt: string;
}

function formatInr(paise: number): string {
  return `INR ${(paise / 100).toFixed(2)}`;
}

function formatKg(grams: number): string {
  return `${(grams / 1000).toFixed(2)} kg (${grams} g)`;
}

export async function generateCollectionReceiptPdf(
  input: CollectionReceiptPdfInput,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([420, 595]); // A5 portrait
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const forest = rgb(0.063, 0.176, 0.125); // #102D20
  const muted = rgb(0.25, 0.3, 0.27);
  const earth = rgb(0.71, 0.486, 0.294); // #B57C4B

  // Header band
  page.drawRectangle({
    x: 0,
    y: 525,
    width: 420,
    height: 70,
    color: forest,
  });

  page.drawText("SAMAGNA", {
    x: 24,
    y: 558,
    size: 18,
    font: fontBold,
    color: rgb(0.965, 0.953, 0.918),
  });
  page.drawText("COLLECTION WEIGHMENT RECEIPT", {
    x: 24,
    y: 538,
    size: 10,
    font: fontRegular,
    color: rgb(0.85, 0.9, 0.87),
  });

  let y = 495;
  const lineGap = 22;

  const rows: Array<[string, string]> = [
    ["Receipt Number", input.receiptNumber],
    ["Recorded At", new Date(input.timestamp).toISOString()],
    ["Collection Centre", `${input.centreName} (${input.centreCode})`],
    ["Collector Code", input.collectorCode],
    ["Produce", `${input.productName} (${input.preliminaryGrade})`],
    ["Bag Count", String(input.bagCount)],
    ["Gross Weight", formatKg(input.grossWeightGrams)],
    ["Tare Weight", formatKg(input.tareWeightGrams)],
    ["Net Accepted Weight", formatKg(input.netWeightGrams)],
    ["Applied Rate", `${formatInr(input.appliedRatePerKgPaise)} / kg`],
    ["Calculated Gross Value", formatInr(input.grossValuePaise)],
    ["Rate Source", input.rateSource.slice(0, 46)],
    ["Linked Batch", input.batchCode ?? "Pending batch aggregation"],
  ];

  for (const [label, value] of rows) {
    page.drawText(label, {
      x: 24,
      y,
      size: 9,
      font: fontBold,
      color: muted,
    });
    page.drawText(value, {
      x: 165,
      y,
      size: 9.5,
      font: fontRegular,
      color: forest,
    });
    y -= lineGap;
  }

  // Explicit payment status notice (never simulated as paid)
  page.drawRectangle({
    x: 24,
    y: 120,
    width: 372,
    height: 44,
    color: rgb(0.965, 0.953, 0.918),
    borderColor: earth,
    borderWidth: 1,
  });
  page.drawText("Payment Status: Pending Finance Verification", {
    x: 34,
    y: 144,
    size: 10,
    font: fontBold,
    color: forest,
  });
  page.drawText(
    "This receipt records verified centre weight only and is not a payout confirmation.",
    {
      x: 34,
      y: 128,
      size: 7.5,
      font: fontRegular,
      color: muted,
    },
  );

  return pdfDoc.save();
}

export async function generateBatchTagPdf(
  input: BatchTagPdfInput,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([420, 595]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const forest = rgb(0.063, 0.176, 0.125);
  const muted = rgb(0.25, 0.3, 0.27);

  page.drawRectangle({
    x: 0,
    y: 525,
    width: 420,
    height: 70,
    color: forest,
  });
  page.drawText("SAMAGNA TRACEABILITY TAG", {
    x: 24,
    y: 556,
    size: 15,
    font: fontBold,
    color: rgb(0.965, 0.953, 0.918),
  });
  page.drawText(`Batch: ${input.batchCode}`, {
    x: 24,
    y: 536,
    size: 10,
    font: fontRegular,
    color: rgb(0.85, 0.9, 0.87),
  });

  const qrBuffer = await QRCode.toBuffer(input.verifyUrl, {
    type: "png",
    width: 180,
    margin: 1,
    color: { dark: "#102D20", light: "#FFFFFF" },
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);

  page.drawImage(qrImage, {
    x: 135,
    y: 335,
    width: 150,
    height: 150,
  });

  let y = 300;
  const rows: Array<[string, string]> = [
    ["Batch Code", input.batchCode],
    ["Produce", input.productName],
    ["Net Weight", formatKg(input.totalNetGrams)],
    ["Total Bags", String(input.totalBags)],
    ["Origin Centre", input.centreName],
    ["District", input.districtName],
    ["Batch Status", input.status],
    ["QR Token", input.verifyCode],
    ["Issued At", new Date(input.issuedAt).toISOString()],
  ];

  for (const [label, value] of rows) {
    page.drawText(label, { x: 24, y, size: 9.5, font: fontBold, color: muted });
    page.drawText(value, { x: 155, y, size: 10, font: fontRegular, color: forest });
    y -= 22;
  }

  page.drawText(`Verify URL: ${input.verifyUrl.slice(0, 62)}`, {
    x: 24,
    y: 65,
    size: 8,
    font: fontRegular,
    color: muted,
  });

  return pdfDoc.save();
}
