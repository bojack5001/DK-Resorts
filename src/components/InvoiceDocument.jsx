import { Download, Printer, X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import {
  formatPaiseINR,
  computeGstBreakdownPaise,
  computePaymentStatus,
  normalizeBookingStatus,
  checkInvoiceEligibility,
  toPaise,
  calculateNights,
  TAX_TREATMENTS,
} from '../lib/bookingEngine';
import { RESORT_INFO, EMAIL_SERVICE_CONFIGURED } from '../lib/resortConfig';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
};

const numberToWords = (paise) => {
  const num = Math.max(0, Math.round(paise) / 100);
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convert = (n) => {
    if (n === 0) return '';
    if (n < 20) return a[n];
    const digit = n % 10;
    if (n < 100) return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  };

  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);
  let result = (integerPart === 0 ? 'Zero' : convert(integerPart)) + ' Rupees';
  if (decimalPart > 0) {
    result += ' and ' + convert(decimalPart) + ' Paise';
  }
  return result + ' Only';
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Generates a standalone downloadable HTML invoice/proforma file.
 */
const downloadStandaloneDocument = (doc) => {
  const {
    documentTitle,
    isTaxInvoice,
    invoiceNumber,
    bookingId,
    issuedAt,
    legalName,
    gstin,
    registeredAddress,
    guestName,
    guestEmail,
    guestPhone,
    itemName,
    checkIn,
    checkOut,
    nights,
    guests,
    bookingStatus,
    paymentStatus,
    pricing,
    amountPaidPaise,
    balanceDuePaise,
    reasons,
  } = doc;

  const isIntraState =
    pricing.treatment === TAX_TREATMENTS.INTRA_STATE_GST_5 && !pricing.requiresAccountantReview;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(documentTitle)} - ${escapeHtml(invoiceNumber || bookingId)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #2a2019; margin: 0; padding: 32px; background: #fdfbf7; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #d7cbb8; padding: 32px; border-radius: 8px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #c5a059; padding-bottom: 16px; margin-bottom: 20px; }
  h1 { margin: 0; color: #4a3728; font-size: 22px; }
  .badge { display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: bold; text-transform: uppercase; border-radius: 4px; background: ${isTaxInvoice ? '#e6f4ea' : '#fef3c7'}; color: ${isTaxInvoice ? '#166534' : '#92400e'}; border: 1px solid ${isTaxInvoice ? '#86efac' : '#fcd34d'}; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; font-size: 13px; }
  .box { background: #fdfbf7; border: 1px solid #e7dcc8; padding: 12px 14px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th { background: #4a3728; color: #fff; padding: 10px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
  td { padding: 10px; border-bottom: 1px solid #eee; }
  .right { text-align: right; }
  .totals { width: 320px; margin-left: auto; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
  .grand { background: #4a3728; color: #fff; padding: 8px 12px; border-radius: 4px; font-weight: bold; margin-top: 6px; }
  .notice { margin-top: 18px; padding: 10px 14px; border-radius: 6px; background: #fffbeb; border: 1px solid #fcd34d; color: #78350f; font-size: 12px; }
  .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #eee; font-size: 11px; color: #666; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h1>${escapeHtml(legalName || RESORT_INFO.name)}</h1>
        <div style="font-size:12px;color:#666;margin-top:4px;">${escapeHtml(registeredAddress || RESORT_INFO.address)}</div>
        ${gstin ? `<div style="font-size:12px;margin-top:4px;"><strong>GSTIN:</strong> ${escapeHtml(gstin)}</div>` : `<div style="font-size:11px;color:#b45309;margin-top:4px;">GSTIN not yet configured</div>`}
      </div>
      <div style="text-align:right;">
        <span class="badge">${escapeHtml(documentTitle)}</span>
        <div style="font-size:12px;margin-top:8px;"><strong>Ref:</strong> ${escapeHtml(invoiceNumber || bookingId)}</div>
        <div style="font-size:12px;"><strong>Booking ID:</strong> ${escapeHtml(bookingId)}</div>
        <div style="font-size:12px;"><strong>Date:</strong> ${escapeHtml(formatDate(issuedAt))}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="box">
        <div style="font-weight:bold;text-transform:uppercase;font-size:11px;color:#4a3728;margin-bottom:6px;">Guest Details</div>
        <div><strong>${escapeHtml(guestName)}</strong></div>
        <div>${escapeHtml(guestPhone)}</div>
        <div>${escapeHtml(guestEmail)}</div>
      </div>
      <div class="box">
        <div style="font-weight:bold;text-transform:uppercase;font-size:11px;color:#4a3728;margin-bottom:6px;">Stay & Status</div>
        <div><strong>Check-in:</strong> ${escapeHtml(formatDate(checkIn))} | <strong>Check-out:</strong> ${escapeHtml(formatDate(checkOut))}</div>
        <div><strong>Nights:</strong> ${nights} | <strong>Guests:</strong> ${guests}</div>
        <div><strong>Booking Status:</strong> ${escapeHtml(bookingStatus)} | <strong>Payment Status:</strong> ${escapeHtml(paymentStatus)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="right">Nights</th>
          <th class="right">Taxable Amount (₹)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(itemName)} (${escapeHtml(formatDate(checkIn))} – ${escapeHtml(formatDate(checkOut))})</td>
          <td class="right">${nights}</td>
          <td class="right">${formatPaiseINR(pricing.subtotalPaise)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div><span>Room Subtotal (Taxable)</span><span>₹ ${formatPaiseINR(pricing.subtotalPaise)}</span></div>
      ${isIntraState && pricing.gstPaise > 0 ? `
        <div><span>CGST (${pricing.cgstPercent}%)</span><span>₹ ${formatPaiseINR(pricing.cgstPaise)}</span></div>
        <div><span>SGST (${pricing.sgstPercent}%)</span><span>₹ ${formatPaiseINR(pricing.sgstPaise)}</span></div>
        <div><span>Total GST (${pricing.ratePercent}%)</span><span>₹ ${formatPaiseINR(pricing.gstPaise)}</span></div>
      ` : ''}
      <div class="grand"><span>Grand Total</span><span>₹ ${formatPaiseINR(pricing.totalPaise)}</span></div>
      <div><span>Amount Paid</span><span>₹ ${formatPaiseINR(amountPaidPaise)}</span></div>
      <div style="font-weight:bold;"><span>Balance Due at Reception</span><span>₹ ${formatPaiseINR(balanceDuePaise)}</span></div>
    </div>

    <div style="font-size:12px;margin-top:10px;"><strong>Amount in Words:</strong> ${escapeHtml(numberToWords(pricing.totalPaise))}</div>

    <div class="notice">
      <strong>Payment Information:</strong> Payment is due at the resort reception/front desk upon arrival or check-in. No online payment has been collected on this website.
      ${!isTaxInvoice ? `<br/><strong>Note:</strong> This is a Booking Confirmation / Proforma document, NOT a GST Tax Invoice.${reasons.length ? ' ' + escapeHtml(reasons.join(' ')) : ''}` : ''}
      ${pricing.requiresAccountantReview ? `<br/><strong>Accountant Review Required:</strong> ${escapeHtml(pricing.reviewReason)}` : ''}
    </div>

    <div class="footer">
      <span>${escapeHtml(RESORT_INFO.supportPhone)} · ${escapeHtml(RESORT_INFO.supportEmail)}</span>
      <span>Computer-generated document</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(invoiceNumber || bookingId).replace(/[^A-Za-z0-9-_]/g, '_')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export default function InvoiceDocument({
  booking,
  invoice = null,
  statutorySettings,
  taxSettings,
  onClose,
  compact = false,
}) {
  if (!booking && !invoice) return null;

  const eligibility = invoice
    ? {
        eligibleForTaxInvoice: invoice.documentType === 'tax_invoice',
        documentType: invoice.documentType,
        documentTitle: invoice.documentTitle,
        reasons: invoice.eligibilityReasons || [],
      }
    : checkInvoiceEligibility(booking, statutorySettings, taxSettings);

  const isTaxInvoice = eligibility.documentType === 'tax_invoice';
  const bSnap = invoice?.bookingSnapshot;
  const sSnap = invoice?.statutorySnapshot;

  const bookingId = invoice?.bookingId || booking?.id;
  const invoiceNumber = invoice?.invoiceNumber || booking?.invoiceNumber || null;
  const issuedAt = invoice?.issuedAt || booking?.created_at || new Date().toISOString();

  const legalName = sSnap?.legalName || statutorySettings?.legalName || '';
  const gstin = sSnap?.gstin || statutorySettings?.gstin || '';
  const registeredAddress = sSnap?.registeredAddress || statutorySettings?.registeredAddress || '';

  const guestName = bSnap?.guestName || booking?.guestName || '';
  const guestEmail = bSnap?.guestEmail || booking?.guestEmail || '';
  const guestPhone = bSnap?.guestPhone || booking?.guestPhone || '';
  const itemName = bSnap?.itemName || booking?.itemName || '';
  const checkIn = bSnap?.checkIn || booking?.checkIn;
  const checkOut = bSnap?.checkOut || booking?.checkOut;
  const nights = bSnap?.nights || calculateNights(checkIn, checkOut) || 1;
  const guests = bSnap?.guests || booking?.guests || 1;
  const bookingStatus = normalizeBookingStatus(bSnap?.bookingStatus || booking?.status);

  const pricing =
    invoice?.pricingSnapshot ||
    booking?.pricingSnapshot ||
    computeGstBreakdownPaise(toPaise(booking?.amount || 0), taxSettings);

  const amountPaidPaise = booking?.amountPaidPaise ?? invoice?.pricingSnapshot?.amountPaidPaise ?? 0;
  const balanceDuePaise = Math.max(0, (pricing.totalPaise ?? 0) - amountPaidPaise);
  const paymentStatus = computePaymentStatus(amountPaidPaise, pricing.totalPaise ?? 0);

  const isIntraState =
    pricing.treatment === TAX_TREATMENTS.INTRA_STATE_GST_5 && !pricing.requiresAccountantReview;

  const docData = {
    documentTitle: eligibility.documentTitle,
    isTaxInvoice,
    invoiceNumber,
    bookingId,
    issuedAt,
    legalName,
    gstin,
    registeredAddress,
    guestName,
    guestEmail,
    guestPhone,
    itemName,
    checkIn,
    checkOut,
    nights,
    guests,
    bookingStatus,
    paymentStatus,
    pricing,
    amountPaidPaise,
    balanceDuePaise,
    reasons: eligibility.reasons || [],
  };

  return (
    <div className={`bg-white border border-secondary/30 rounded-2xl shadow-xl text-primary overflow-hidden ${compact ? '' : 'max-w-3xl w-full mx-auto'}`}>
      {/* Top Action Bar */}
      <div className="bg-primary text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5">
          {isTaxInvoice ? (
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
          ) : (
            <Info size={18} className="text-secondary shrink-0" />
          )}
          <span className="text-xs font-bold uppercase tracking-widest">
            {eligibility.documentTitle}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadStandaloneDocument(docData)}
            className="inline-flex items-center gap-1.5 bg-secondary text-primary hover:bg-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Download size={14} /> Download
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer size={14} /> Print / PDF
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Document Body */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 border-b border-secondary/30 pb-5">
          <div>
            <h2 className="text-2xl font-heading font-bold text-primary">
              {legalName || RESORT_INFO.name}
            </h2>
            <p className="text-xs text-gray-500 mt-1 max-w-md">
              {registeredAddress || RESORT_INFO.address}
            </p>
            <p className="text-xs mt-1.5">
              {gstin ? (
                <span className="font-mono font-bold text-primary">GSTIN: {gstin}</span>
              ) : (
                <span className="text-amber-700 font-semibold">
                  GSTIN not configured (set in Admin → Invoice &amp; Tax Settings)
                </span>
              )}
            </p>
          </div>
          <div className="sm:text-right space-y-1 text-xs">
            <span
              className={`inline-block px-3 py-1 rounded-full font-bold uppercase tracking-wider text-[10px] border ${
                isTaxInvoice
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {eligibility.documentTitle}
            </span>
            {invoiceNumber && (
              <p className="font-mono font-bold text-primary">Doc No: {invoiceNumber}</p>
            )}
            <p className="font-mono text-gray-600">Booking ID: {bookingId}</p>
            <p className="text-gray-500">Issued: {formatDate(issuedAt)}</p>
          </div>
        </div>

        {/* Non-tax-invoice banner */}
        {!isTaxInvoice && (
          <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded-xl text-xs">
            <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">This is a Booking Confirmation / Proforma — NOT a GST Tax Invoice.</p>
              {eligibility.reasons.length > 0 && (
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-amber-800">
                  {eligibility.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Accountant review warning */}
        {pricing.requiresAccountantReview && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-xl text-xs">
            <AlertTriangle size={16} className="text-red-600 shrink-0 mt-0.5" />
            <p>
              <strong>Accountant Review Required:</strong> {pricing.reviewReason}
            </p>
          </div>
        )}

        {/* Guest & Stay Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-cream p-4 rounded-xl border border-secondary/20 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-secondary mb-1.5">Guest Information</p>
            <p className="font-bold text-primary text-sm">{guestName}</p>
            <p className="text-gray-600">{guestPhone}</p>
            <p className="text-gray-600">{guestEmail}</p>
          </div>
          <div className="bg-cream p-4 rounded-xl border border-secondary/20 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-secondary mb-1">Stay &amp; Status</p>
            <p className="text-gray-700">
              <strong>Check-in:</strong> {formatDate(checkIn)} &nbsp;|&nbsp; <strong>Check-out:</strong> {formatDate(checkOut)}
            </p>
            <p className="text-gray-700">
              <strong>Nights:</strong> {nights} &nbsp;|&nbsp; <strong>Guests:</strong> {guests}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold uppercase text-[10px]">
                Booking: {bookingStatus}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                  paymentStatus === 'Paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : paymentStatus === 'Partially Paid'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                Payment: {paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-primary text-white uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5 text-left">Description</th>
                <th className="px-4 py-2.5 text-center">Nights</th>
                <th className="px-4 py-2.5 text-right">Taxable Subtotal (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="px-4 py-3 font-bold text-primary">
                  {itemName} ({formatDate(checkIn)} – {formatDate(checkOut)})
                </td>
                <td className="px-4 py-3 text-center text-gray-600">{nights}</td>
                <td className="px-4 py-3 text-right font-semibold text-primary">
                  {formatPaiseINR(pricing.subtotalPaise)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* GST & Payment Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
          <div className="space-y-3 text-xs">
            <div className="bg-cream p-3.5 rounded-xl border border-secondary/20">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">Amount in Words</p>
              <p className="font-bold text-primary">{numberToWords(pricing.totalPaise)}</p>
            </div>
            <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl text-amber-900 space-y-1">
              <p className="font-bold">Payment Due at Reception / Front Desk</p>
              <p className="text-[11px] leading-relaxed">
                No online payment is collected on this website. Please settle any remaining balance at the resort reception/front desk.
              </p>
              {!EMAIL_SERVICE_CONFIGURED && (
                <p className="text-[10px] text-amber-800/90 pt-1">
                  Note: Automatic email delivery is not configured on this site — please download or print this document for your records.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Room Subtotal (Taxable)</span>
              <span className="font-semibold text-primary">₹ {formatPaiseINR(pricing.subtotalPaise)}</span>
            </div>
            {isIntraState && pricing.gstPaise > 0 && (
              <>
                <div className="flex justify-between text-gray-600">
                  <span>CGST ({pricing.cgstPercent}%)</span>
                  <span className="font-semibold text-primary">₹ {formatPaiseINR(pricing.cgstPaise)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>SGST ({pricing.sgstPercent}%)</span>
                  <span className="font-semibold text-primary">₹ {formatPaiseINR(pricing.sgstPaise)}</span>
                </div>
                <div className="flex justify-between text-gray-500 border-t border-gray-100 pt-1.5">
                  <span>Total GST ({pricing.ratePercent}%)</span>
                  <span className="font-semibold">₹ {formatPaiseINR(pricing.gstPaise)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between items-center bg-primary text-white px-4 py-2.5 rounded-lg font-bold text-sm">
              <span>Grand Total</span>
              <span className="text-secondary">₹ {formatPaiseINR(pricing.totalPaise)}</span>
            </div>
            <div className="flex justify-between text-gray-600 pt-1">
              <span>Amount Paid</span>
              <span className="font-semibold text-emerald-700">₹ {formatPaiseINR(amountPaidPaise)}</span>
            </div>
            <div className="flex justify-between font-bold text-primary border-t border-gray-200 pt-1.5">
              <span>Balance Due</span>
              <span>₹ {formatPaiseINR(balanceDuePaise)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
