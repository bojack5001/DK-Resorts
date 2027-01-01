import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  X,
  IndianRupee,
  Settings,
  History,
  Save,
} from 'lucide-react';
import {
  TAX_TREATMENTS,
  formatPaiseINR,
  getMissingStatutoryFields,
  toPaise,
} from '../lib/bookingEngine';
import InvoiceDocument from './InvoiceDocument';

/**
 * Modal for authorized staff to record a payment received at reception/front desk.
 */
export function RecordPaymentModal({ booking, staffName = 'Reception Staff', onClose, onSubmit }) {
  const totalPaise = booking?.pricingSnapshot?.totalPaise ?? toPaise(booking?.amount || 0);
  const paidPaise = booking?.amountPaidPaise ?? 0;
  const remainingPaise = Math.max(0, totalPaise - paidPaise);

  const nowLocal = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [amount, setAmount] = useState((remainingPaise / 100).toFixed(2));
  const [method, setMethod] = useState('Cash at Reception');
  const [recordedAt, setRecordedAt] = useState(nowLocal);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!booking) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await onSubmit(booking.id, {
        amountRupees: Number(amount),
        method,
        recordedAt,
        note: note.trim(),
      });
      if (!res?.ok) {
        setError(res?.error || 'Could not record payment.');
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-secondary/30">
        <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IndianRupee size={18} className="text-secondary" />
            <h3 className="font-heading font-bold text-base">Record Reception Payment</h3>
          </div>
          <button type="button" onClick={onClose} className="text-gray-300 hover:text-white cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
          <div className="bg-cream p-3.5 rounded-xl border border-secondary/20 space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500 font-bold uppercase text-[10px]">Booking</span>
              <span className="font-mono font-bold text-primary">{booking.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Guest</span>
              <span className="font-semibold text-primary">{booking.guestName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total Amount</span>
              <span className="font-semibold text-primary">₹ {formatPaiseINR(totalPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Already Paid</span>
              <span className="font-semibold text-emerald-700">₹ {formatPaiseINR(paidPaise)}</span>
            </div>
            <div className="flex justify-between border-t border-secondary/20 pt-1.5 font-bold text-primary">
              <span>Remaining Balance</span>
              <span>₹ {formatPaiseINR(remainingPaise)}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="block font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Amount Received (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={(remainingPaise / 100).toFixed(2)}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-bold text-primary focus:border-secondary outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Payment Method at Reception *
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none bg-white"
            >
              <option value="Cash at Reception">Cash at Reception</option>
              <option value="Card at Front Desk POS">Card at Front Desk POS</option>
              <option value="UPI at Front Desk">UPI at Front Desk</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Date &amp; Time Received *
            </label>
            <input
              type="datetime-local"
              required
              value={recordedAt}
              onChange={(e) => setRecordedAt(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none"
            />
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex justify-between text-[11px]">
            <span className="text-gray-500 font-bold uppercase">Recorded By</span>
            <span className="font-bold text-primary">{staffName}</span>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Receipt / Reference Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Receipt #42 / Advance deposit"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-300 font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || remainingPaise <= 0}
              className="flex-1 py-2.5 rounded-lg bg-primary hover:bg-secondary text-white font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Fullscreen modal rendering the shared InvoiceDocument.
 */
export function InvoicePreviewModal({
  booking,
  invoice,
  statutorySettings,
  taxSettings,
  onClose,
}) {
  if (!booking && !invoice) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs overflow-y-auto p-4 sm:p-8 flex items-start justify-center">
      <div className="w-full max-w-3xl my-auto">
        <InvoiceDocument
          booking={booking}
          invoice={invoice}
          statutorySettings={statutorySettings}
          taxSettings={taxSettings}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

/**
 * Admin Statutory & Tax Settings Panel.
 * Does NOT invent legal name, GSTIN, registered address, or invoice series.
 */
export function TaxAndInvoiceSettingsPanel({
  statutorySettings,
  taxSettings,
  onSaveStatutory,
  onSaveTax,
}) {
  const [legalName, setLegalName] = useState(statutorySettings?.legalName || '');
  const [gstin, setGstin] = useState(statutorySettings?.gstin || '');
  const [registeredAddress, setRegisteredAddress] = useState(statutorySettings?.registeredAddress || '');
  const [invoiceSeries, setInvoiceSeries] = useState(statutorySettings?.invoiceSeries || '');
  const [proformaSeries, setProformaSeries] = useState(statutorySettings?.proformaSeries || 'DKS-PRO');

  const [inclusive, setInclusive] = useState(taxSettings?.inclusive !== false);
  const [treatment, setTreatment] = useState(taxSettings?.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setLegalName(statutorySettings?.legalName || '');
    setGstin(statutorySettings?.gstin || '');
    setRegisteredAddress(statutorySettings?.registeredAddress || '');
    setInvoiceSeries(statutorySettings?.invoiceSeries || '');
    setProformaSeries(statutorySettings?.proformaSeries || 'DKS-PRO');
  }, [statutorySettings]);

  useEffect(() => {
    setInclusive(taxSettings?.inclusive !== false);
    setTreatment(taxSettings?.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5);
  }, [taxSettings]);

  const missingFields = getMissingStatutoryFields({
    legalName,
    gstin,
    registeredAddress,
    invoiceSeries,
  });

  const handleSave = (e) => {
    e.preventDefault();
    onSaveStatutory({
      legalName: legalName.trim(),
      gstin: gstin.trim().toUpperCase(),
      registeredAddress: registeredAddress.trim(),
      invoiceSeries: invoiceSeries.trim().toUpperCase(),
      proformaSeries: proformaSeries.trim().toUpperCase() || 'DKS-PRO',
    });
    onSaveTax({
      ...taxSettings,
      ratePercent: 5,
      cgstPercent: 2.5,
      sgstPercent: 2.5,
      inclusive,
      treatment,
      state: 'Tamil Nadu',
    });
    setSavedNotice('Settings saved locally for this browser session.');
    setTimeout(() => setSavedNotice(''), 4000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-heading font-bold text-primary flex items-center gap-2">
          <Settings size={20} className="text-secondary" /> Invoice &amp; Tax Settings
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Configure official statutory details approved by your accountant. GST Tax Invoices will only be issued once all required fields below are filled.
        </p>
      </div>

      {missingFields.length > 0 ? (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-xl flex items-start gap-3 text-xs">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Missing Required Statutory Details</p>
            <p className="mt-0.5">
              Until the following fields are entered, confirmed bookings will generate a <strong>Booking Confirmation / Proforma</strong> instead of a GST Tax Invoice:{' '}
              <strong>{missingFields.join(', ')}</strong>.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          All required statutory invoice fields are configured.
        </div>
      )}

      {savedNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2.5 rounded-lg text-xs font-semibold">
          {savedNotice}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Registered Legal Name *
            </label>
            <input
              type="text"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Enter exact legal entity name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              GSTIN *
            </label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="15-character GSTIN"
              maxLength={15}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono text-primary focus:border-secondary outline-none uppercase"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
            Registered Business Address *
          </label>
          <textarea
            value={registeredAddress}
            onChange={(e) => setRegisteredAddress(e.target.value)}
            placeholder="Full registered address as on GST certificate"
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Tax Invoice Series Prefix *
            </label>
            <input
              type="text"
              value={invoiceSeries}
              onChange={(e) => setInvoiceSeries(e.target.value)}
              placeholder="e.g. DKS-INV"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono text-primary focus:border-secondary outline-none uppercase"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Proforma Series Prefix
            </label>
            <input
              type="text"
              value={proformaSeries}
              onChange={(e) => setProformaSeries(e.target.value)}
              placeholder="e.g. DKS-PRO"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono text-primary focus:border-secondary outline-none uppercase"
            />
          </div>
        </div>

        <div className="border-t border-gray-100 pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Tax Treatment
            </label>
            <select
              value={treatment}
              onChange={(e) => setTreatment(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none bg-white"
            >
              <option value={TAX_TREATMENTS.INTRA_STATE_GST_5}>
                Intra-state Tamil Nadu — 5% GST (CGST 2.5% + SGST 2.5%)
              </option>
              <option value={TAX_TREATMENTS.INTER_STATE_IGST}>
                Inter-state Supply — Flag for IGST / Accountant Review
              </option>
              <option value={TAX_TREATMENTS.EXEMPT}>
                Exempt (0% GST)
              </option>
              <option value={TAX_TREATMENTS.REVIEW_REQUIRED}>
                Requires Accountant Review (Hold Tax Invoice)
              </option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wider text-gray-500 text-[10px]">
              Displayed Room Rate Basis
            </label>
            <select
              value={inclusive ? 'inclusive' : 'exclusive'}
              onChange={(e) => setInclusive(e.target.value === 'inclusive')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-primary focus:border-secondary outline-none bg-white"
            >
              <option value="inclusive">Tax Inclusive (5% GST included in displayed rate)</option>
              <option value="exclusive">Tax Exclusive (5% GST added on top of displayed rate)</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="btn-primary py-3 px-6 text-xs font-bold uppercase tracking-wider rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Save size={15} /> Save Invoice &amp; Tax Settings
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Audit Trail viewer for Admin portal.
 */
export function AuditTrailPanel({ auditLogs = [] }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-heading font-bold text-primary flex items-center gap-2">
          <History size={20} className="text-secondary" /> Audit Trail
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Tracks booking requests, confirmations, cancellations, reception payments, invoice issuance, and tax setting changes.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] font-bold uppercase tracking-wider text-gray-600 border-b border-gray-200">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Booking ID</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-gray-400">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3 font-mono text-[11px] text-gray-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold uppercase text-[10px]">
                        {String(log.action).replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-gray-700 whitespace-nowrap">
                      {log.bookingId || '—'}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className="font-semibold text-primary">{log.actor}</span>{' '}
                      <span className="text-gray-400">({log.actorRole})</span>
                    </td>
                    <td className="px-5 py-3 text-gray-700">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
