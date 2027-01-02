import { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  getDBRooms,
  getDBHalls,
  getDBBookings,
  getDBRoomStates,
  getDBGallery,
  saveDBBooking,
  deleteDBBooking,
  saveDBRoomStates,
  updateDBBookingStatus,
  updateDBRoom,
  updateDBHall,
  addDBGalleryPhoto,
  removeDBGalleryPhoto,
  getDBContactMessages,
  getDBFeedbacks,
  saveDBFeedback,
  getDBStatutorySettings,
  saveDBStatutorySettings,
  getDBTaxSettings,
  saveDBTaxSettings,
  getDBInvoices,
  saveDBInvoices,
  getDBAuditLogs,
  appendDBAuditLog,
  getLocalBookingsSnapshot,
  saveLocalBookingPatch,
  fetchLiveBookingsForAvailability,
} from '../lib/db';
import {
  DEFAULT_STATUTORY_SETTINGS,
  DEFAULT_TAX_SETTINGS,
  calculateStayPricing,
  canRecordPayment,
  canTransitionBookingStatus,
  checkRoomAvailability,
  computePaymentStatus,
  buildInvoiceRecord,
  createAuditEntry,
  hasPermission,
  normalizeBookingStatus,
  toPaise,
} from '../lib/bookingEngine';
import { supabaseStatus } from '../lib/supabaseClient';

const ResortContext = createContext();

export const ResortProvider = ({ children }) => {
  const [rooms, setRooms] = useState([]);
  const [halls, setHalls] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [roomStates, setRoomStates] = useState({});
  const [gallery, setGallery] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [statutorySettings, setStatutorySettings] = useState(DEFAULT_STATUTORY_SETTINGS);
  const [taxSettings, setTaxSettings] = useState(DEFAULT_TAX_SETTINGS);
  const [invoices, setInvoices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);

  const dbStatus = {
    ...supabaseStatus,
    lastError: dbError,
  };

  // In-memory lock to guard against concurrent double clicks / double confirmations
  const actionLockRef = useRef(new Set());

  const runWithLock = async (lockKey, fn) => {
    if (actionLockRef.current.has(lockKey)) {
      return { ok: false, error: 'An action for this record is already in progress. Please wait.' };
    }
    actionLockRef.current.add(lockKey);
    try {
      return await fn();
    } finally {
      actionLockRef.current.delete(lockKey);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [r, h, b, rs, g, cm, fb] = await Promise.all([
          getDBRooms(),
          getDBHalls(),
          getDBBookings(),
          getDBRoomStates(),
          getDBGallery(),
          getDBContactMessages(),
          getDBFeedbacks(),
        ]);
        setRooms(r || []);
        setHalls(h || []);
        setBookings(b || []);
        setRoomStates(rs || {});
        setGallery(g || []);
        setContactMessages(cm || []);
        setFeedbacks(fb || []);
        setStatutorySettings(getDBStatutorySettings());
        setTaxSettings(getDBTaxSettings());
        setInvoices(getDBInvoices());
        setAuditLogs(getDBAuditLogs());
      } catch (err) {
        console.error('[ResortContext] init error:', err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const recordAudit = (entryParams) => {
    const entry = createAuditEntry(entryParams);
    const updated = appendDBAuditLog(entry);
    setAuditLogs(updated);
    return entry;
  };

  const calculateAmount = (itemId, itemType, checkInStr, checkOutStr) => {
    const item =
      itemType === 'room'
        ? rooms.find((r) => r.id === Number(itemId))
        : halls.find((h) => h.id === itemId);
    if (!item) return null;
    const pricing = calculateStayPricing(item, checkInStr, checkOutStr, taxSettings);
    if (pricing.hasMissingRate) return null;
    return pricing.total;
  };

  const addBooking = async (newBookingData, actor = { name: 'Client', role: 'client' }) => {
    const id = newBookingData.id || `BK-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const itemType = newBookingData.itemType || 'room';
    const itemId = itemType === 'room' ? Number(newBookingData.itemId) : newBookingData.itemId;
    const item =
      itemType === 'room'
        ? rooms.find((r) => r.id === Number(itemId))
        : halls.find((h) => h.id === itemId);

    // For client online bookings, verify live availability BEFORE confirming.
    let latestBookings = getLocalBookingsSnapshot().length ? getLocalBookingsSnapshot() : bookings;
    let verifiedAvailability = true;

    if (actor.role === 'client') {
      const liveCheck = await fetchLiveBookingsForAvailability();
      if (!liveCheck.ok) {
        verifiedAvailability = false;
        setDbError(liveCheck.error);
        if (!newBookingData.allowPendingFallback) {
          throw new Error(
            'Availability could not be verified right now, so your booking is NOT confirmed. Please retry or contact reception to complete your reservation.'
          );
        }
      } else {
        latestBookings = liveCheck.bookings;
      }
    }

    const avail = checkRoomAvailability({
      itemId,
      itemType,
      checkIn: newBookingData.checkIn,
      checkOut: newBookingData.checkOut,
      bookings: latestBookings,
    });
    if (!avail.available) {
      throw new Error(
        `${newBookingData.itemName || 'Selected room'} is unavailable for the selected dates. Please choose different dates or another room.`
      );
    }

    const pricingSnapshot =
      newBookingData.pricingSnapshot ||
      (item ? calculateStayPricing(item, newBookingData.checkIn, newBookingData.checkOut, taxSettings) : null);

    const amount =
      Object.prototype.hasOwnProperty.call(newBookingData, 'amount')
        ? (newBookingData.amount === null || newBookingData.amount === undefined ? null : Number(newBookingData.amount))
        : pricingSnapshot && !pricingSnapshot.hasMissingRate
        ? pricingSnapshot.total
        : calculateAmount(itemId, itemType, newBookingData.checkIn, newBookingData.checkOut);

    const totalPaise = pricingSnapshot?.totalPaise ?? toPaise(amount || 0);
    const amountPaidPaise = newBookingData.amountPaidPaise ?? 0;

    // Auto-confirm ONLY when availability was verified live; otherwise keep Pending.
    const desiredStatus =
      actor.role === 'client'
        ? verifiedAvailability
          ? 'Confirmed'
          : 'Pending'
        : newBookingData.status || 'Pending';
    const status = normalizeBookingStatus(desiredStatus);

    const booking = {
      id,
      ...newBookingData,
      itemId,
      itemType,
      amount,
      pricingSnapshot,
      amountPaidPaise,
      paymentRecords: Array.isArray(newBookingData.paymentRecords) ? newBookingData.paymentRecords : [],
      paymentStatus: computePaymentStatus(amountPaidPaise, totalPaise),
      invoiceId: null,
      invoiceNumber: null,
      invoiceType: null,
      status,
      created_at: new Date().toISOString(),
    };

    const saveResult = await saveDBBooking(booking);
    if (saveResult && !saveResult.ok) {
      setDbError(saveResult.error);
      throw new Error(`${saveResult.error} Please retry or contact the resort front desk.`);
    }

    const updatedBookings = [booking, ...bookings];
    setBookings(updatedBookings);

    if (booking.status === 'Checked-in') {
      const updatedStates = {
        ...roomStates,
        [booking.itemId]: { status: 'occupied', bookingId: id },
      };
      setRoomStates(updatedStates);
      await saveDBRoomStates(updatedStates);
    }

    recordAudit({
      bookingId: booking.id,
      action: 'booking_created',
      actor: actor.name,
      actorRole: actor.role,
      summary: `Booking request created for ${booking.itemName} (${booking.checkIn} to ${booking.checkOut})`,
      details: { status: booking.status, amount: booking.amount, paymentStatus: booking.paymentStatus },
    });

    return booking;
  };

  /**
   * Transition a booking status with strict guardrails, conflict detection (for Confirm),
   * concurrency locking, and audit trail logging.
   */
  const updateBookingStatus = async (bookingId, newStatus, actor = { name: 'Staff', role: 'staff' }, note = '') => {
    const targetStatus = normalizeBookingStatus(newStatus);
    return runWithLock(`booking:${bookingId}`, async () => {
      const localList = getLocalBookingsSnapshot();
      const source = localList.length ? localList : bookings;
      const booking = source.find((b) => b.id === bookingId) || bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };

      const currentStatus = normalizeBookingStatus(booking.status);
      if (currentStatus === targetStatus) {
        return { ok: false, error: `Booking ${bookingId} is already ${targetStatus}.` };
      }

      // Allow client cancellation only from Pending/Confirmed
      if (!canTransitionBookingStatus(currentStatus, targetStatus)) {
        return { ok: false, error: `Cannot change status from ${currentStatus} to ${targetStatus}.` };
      }

      // Enforce role-based permission for staff confirmations/completions
      if (targetStatus === 'Confirmed' && !hasPermission(actor.role, 'confirm_booking')) {
        return { ok: false, error: 'Unauthorized: only authorized admin or reception staff can confirm bookings.' };
      }
      if (targetStatus === 'Completed' && !hasPermission(actor.role, 'complete_booking')) {
        return { ok: false, error: 'Unauthorized: only authorized admin or reception staff can mark bookings completed.' };
      }
      if (targetStatus === 'Checked-in' && !hasPermission(actor.role, 'check_in')) {
        return { ok: false, error: 'Unauthorized: only authorized admin or reception staff can check in guests.' };
      }
      if (targetStatus === 'Cancelled' && !hasPermission(actor.role, 'cancel_booking') && !hasPermission(actor.role, 'cancel_own_booking')) {
        return { ok: false, error: 'Unauthorized to cancel this booking.' };
      }

      // Double-booking guard when confirming availability
      if (targetStatus === 'Confirmed' || targetStatus === 'Checked-in') {
        const avail = checkRoomAvailability({
          itemId: booking.itemId,
          itemType: booking.itemType || 'room',
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          bookings: source,
          excludeBookingId: booking.id,
        });
        if (!avail.available) {
          return {
            ok: false,
            error: `Cannot mark as ${targetStatus}: ${booking.itemName} conflicts with confirmed booking ${avail.conflicts[0]?.id}.`,
          };
        }
      }

      const dbRes = await updateDBBookingStatus(bookingId, targetStatus);
      if (dbRes && !dbRes.ok) {
        setDbError(dbRes.error);
        return { ok: false, error: `${dbRes.error} Changes were not saved to the database.` };
      }

      const updated = bookings.map((b) =>
        b.id === bookingId ? { ...b, status: targetStatus } : b
      );
      setBookings(updated);
      saveLocalBookingPatch(bookingId, { status: targetStatus });

      let updatedStates = { ...roomStates };
      if (targetStatus === 'Checked-in') {
        updatedStates[booking.itemId] = { status: 'occupied', bookingId };
      } else if (targetStatus === 'Completed') {
        updatedStates[booking.itemId] = { status: 'dirty' };
      } else if (targetStatus === 'Cancelled') {
        if (roomStates[booking.itemId]?.bookingId === bookingId) {
          updatedStates[booking.itemId] = { status: 'available' };
        }
      }
      setRoomStates(updatedStates);
      await saveDBRoomStates(updatedStates);

      recordAudit({
        bookingId,
        action:
          targetStatus === 'Confirmed'
            ? 'confirmed'
            : targetStatus === 'Cancelled'
            ? 'cancelled'
            : 'status_changed',
        actor: actor.name,
        actorRole: actor.role,
        summary: `Status changed from ${currentStatus} to ${targetStatus}${note ? ` — ${note}` : ''}`,
        details: { from: currentStatus, to: targetStatus },
      });

      return { ok: true, status: targetStatus };
    });
  };

  /**
   * Record a payment made at the resort reception/front desk.
   * Updates paymentStatus independently as Due / Partially Paid / Paid.
   */
  const recordReceptionPayment = async (
    bookingId,
    { amountRupees, method = 'Cash at Reception', recordedAt = '', note = '' },
    actor = { name: 'Staff', role: 'reception' }
  ) => {
    return runWithLock(`payment:${bookingId}`, async () => {
      if (!hasPermission(actor.role, 'record_payment')) {
        return { ok: false, error: 'Unauthorized: only authorized staff can record reception payments.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };

      const addedPaise = toPaise(amountRupees);
      const guard = canRecordPayment(booking, addedPaise);
      if (!guard.allowed) {
        return { ok: false, error: guard.error };
      }

      const totalPaise = booking.pricingSnapshot?.totalPaise ?? toPaise(booking.amount || 0);
      const currentPaidPaise = booking.amountPaidPaise ?? 0;
      const newPaidPaise = currentPaidPaise + addedPaise;

      const newPaymentStatus = computePaymentStatus(newPaidPaise, totalPaise);
      const recordTimestamp = recordedAt ? new Date(recordedAt).toISOString() : new Date().toISOString();
      const record = {
        id: `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        amountPaise: addedPaise,
        method,
        note,
        recordedBy: actor.name,
        recordedAt: recordTimestamp,
      };
      const paymentRecords = [...(booking.paymentRecords || []), record];

      const patch = {
        amountPaidPaise: newPaidPaise,
        paymentRecords,
        paymentStatus: newPaymentStatus,
      };
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, ...patch } : b)));
      saveLocalBookingPatch(bookingId, patch);

      recordAudit({
        bookingId,
        action: 'payment_recorded',
        actor: actor.name,
        actorRole: actor.role,
        summary: `Recorded ${method} payment of ₹${(addedPaise / 100).toFixed(2)} by ${actor.name}. Payment status: ${newPaymentStatus}.`,
        details: { addedPaise, newPaidPaise, totalPaise, newPaymentStatus, method, recordedAt: recordTimestamp },
      });

      return { ok: true, paymentStatus: newPaymentStatus, record };
    });
  };

  /**
   * Issue a unique, sequential GST Tax Invoice (only if eligible) or Booking Confirmation / Proforma.
   * Stores an immutable rate & tax snapshot and prevents duplicate issuance.
   */
  const issueInvoice = async (bookingId, actor = { name: 'Staff', role: 'admin' }) => {
    return runWithLock(`invoice:${bookingId}`, async () => {
      if (!hasPermission(actor.role, 'issue_invoice')) {
        return { ok: false, error: 'Unauthorized: only authorized staff can issue invoices.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };

      const currentInvoices = getDBInvoices();
      const currentStatutory = getDBStatutorySettings();
      const currentTax = getDBTaxSettings();

      const { duplicate, invoice } = buildInvoiceRecord({
        booking,
        existingInvoices: currentInvoices,
        statutory: currentStatutory,
        taxSettings: currentTax,
        issuedBy: actor.name,
      });

      if (!duplicate) {
        const updatedInvoices = [invoice, ...currentInvoices];
        saveDBInvoices(updatedInvoices);
        setInvoices(updatedInvoices);

        const patch = {
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          invoiceType: invoice.documentType,
        };
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, ...patch } : b)));
        saveLocalBookingPatch(bookingId, patch);

        recordAudit({
          bookingId,
          action: 'invoice_issued',
          actor: actor.name,
          actorRole: actor.role,
          summary: `Issued ${invoice.documentTitle} #${invoice.invoiceNumber}`,
          details: { invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber, documentType: invoice.documentType },
        });
      }

      return { ok: true, duplicate, invoice };
    });
  };

  const updateStatutorySettings = (nextSettings, actor = { name: 'Admin', role: 'admin' }) => {
    const saved = saveDBStatutorySettings(nextSettings);
    setStatutorySettings(saved);
    recordAudit({
      action: 'settings_updated',
      actor: actor.name,
      actorRole: actor.role,
      summary: 'Updated statutory invoice settings',
      details: {
        hasLegalName: Boolean(saved.legalName),
        hasGstin: Boolean(saved.gstin),
        hasAddress: Boolean(saved.registeredAddress),
        hasInvoiceSeries: Boolean(saved.invoiceSeries),
      },
    });
    return saved;
  };

  const updateTaxSettings = (nextSettings, actor = { name: 'Admin', role: 'admin' }) => {
    const saved = saveDBTaxSettings(nextSettings);
    setTaxSettings(saved);
    recordAudit({
      action: 'settings_updated',
      actor: actor.name,
      actorRole: actor.role,
      summary: `Updated tax settings (${saved.treatment}, ${saved.ratePercent}%, ${saved.inclusive ? 'inclusive' : 'exclusive'})`,
      details: saved,
    });
    return saved;
  };

  const deleteBooking = async (bookingId, actor = { name: 'Admin', role: 'admin' }) => {
    return runWithLock(`delete:${bookingId}`, async () => {
      if (!hasPermission(actor.role, 'manage_inventory')) {
        return { ok: false, error: 'Unauthorized: only admin staff can delete bookings.' };
      }
      const res = await deleteDBBooking(bookingId);
      if (res && !res.ok) {
        setDbError(res.error);
        return res;
      }
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      recordAudit({
        bookingId,
        action: 'booking_deleted',
        actor: actor.name,
        actorRole: actor.role,
        summary: `Deleted booking ${bookingId}`,
      });
      return { ok: true };
    });
  };

  const updateRoomPricing = async (roomId, newPrice) => {
    const updated = rooms.map((r) =>
      r.id === Number(roomId) ? { ...r, price: Number(newPrice) } : r
    );
    setRooms(updated);
    await updateDBRoom(Number(roomId), { price: Number(newPrice) });
  };

  const updateRoomDetails = async (roomId, updatedFields) => {
    const updated = rooms.map((r) =>
      r.id === Number(roomId) ? { ...r, ...updatedFields } : r
    );
    setRooms(updated);
    await updateDBRoom(Number(roomId), updatedFields);
  };

  const updateHallPricing = async (hallId, newPrice) => {
    const updated = halls.map((h) =>
      h.id === hallId ? { ...h, price: Number(newPrice) } : h
    );
    setHalls(updated);
    await updateDBHall(hallId, { price: Number(newPrice) });
  };

  const updateHallDetails = async (hallId, updatedFields) => {
    const updated = halls.map((h) =>
      h.id === hallId ? { ...h, ...updatedFields } : h
    );
    setHalls(updated);
    await updateDBHall(hallId, updatedFields);
  };

  const setRoomCleaningStatus = async (itemId, cleanStatus) => {
    const updated = {
      ...roomStates,
      [itemId]: {
        status: cleanStatus,
        bookingId: cleanStatus === 'occupied' ? roomStates[itemId]?.bookingId : undefined,
      },
    };
    setRoomStates(updated);
    await saveDBRoomStates(updated);
  };

  const addGalleryPhoto = async (url) => {
    const newPhoto = await addDBGalleryPhoto(url);
    setGallery((prev) => [...prev, newPhoto]);
    return newPhoto;
  };

  const removeGalleryPhoto = async (id) => {
    setGallery((prev) => prev.filter((item) => item.id !== id));
    await removeDBGalleryPhoto(id);
  };

  const addFeedback = async (feedbackData) => {
    const fb = await saveDBFeedback(feedbackData);
    setFeedbacks((prev) => [fb, ...prev]);
    return fb;
  };

  return (
    <ResortContext.Provider
      value={{
        rooms,
        halls,
        bookings,
        roomStates,
        gallery,
        contactMessages,
        feedbacks,
        statutorySettings,
        taxSettings,
        invoices,
        auditLogs,
        dbStatus,
        loading,
        addBooking,
        deleteBooking,
        updateBookingStatus,
        recordReceptionPayment,
        issueInvoice,
        updateStatutorySettings,
        updateTaxSettings,
        updateRoomPricing,
        updateRoomDetails,
        updateHallPricing,
        updateHallDetails,
        setRoomCleaningStatus,
        calculateAmount,
        addGalleryPhoto,
        removeGalleryPhoto,
        addFeedback,
      }}
    >
      {children}
    </ResortContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useResort = () => {
  const context = useContext(ResortContext);
  if (!context) {
    throw new Error('useResort must be used within a ResortProvider');
  }
  return context;
};
