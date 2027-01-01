import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  DoorOpen,
  CheckCircle,
  Activity,
  Sparkles,
  Lock,
  UserPlus,
  LogOut,
  X,
  MessageSquare
} from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { hasConfiguredRate } from '../lib/resortConfig';
import { RecordPaymentModal, InvoicePreviewModal } from '../components/StaffOpsPanel';

const Reception = () => {
  const {
    rooms,
    halls,
    bookings,
    contactMessages,
    roomStates,
    addBooking,
    updateBookingStatus,
    setRoomCleaningStatus,
    recordReceptionPayment,
    issueInvoice,
    statutorySettings,
    taxSettings,
    dbStatus,
  } = useResort();

  // Credentials State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loggedInStaff, setLoggedInStaff] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Authorised staff accounts
  const STAFF_ACCOUNTS = [
    { username: 'deena@staff', password: 'deena@123', displayName: 'Deena', initials: 'DS' },
    { username: 'jagan@staff', password: 'deena@123', displayName: 'Jagan', initials: 'JS' },
  ];

  // UI Active view tabs
  const [activeTab, setActiveTab] = useState('grid'); // 'grid', 'walkin', 'search'
  const [searchQuery, setSearchQuery] = useState('');

  // Selected cell detail modal
  const [selectedCell, setSelectedCell] = useState(null); // { item, type, status, booking }
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [showCheckoutInvoice, setShowCheckoutInvoice] = useState(null); // { booking, invoice }
  const [paymentModalBooking, setPaymentModalBooking] = useState(null);
  const [receptionNotice, setReceptionNotice] = useState('');

  // Form states for frontdesk walk-in
  const [walkinGuestName, setWalkinGuestName] = useState('');
  const [walkinGuestEmail, setWalkinGuestEmail] = useState('');
  const [walkinGuestPhone, setWalkinGuestPhone] = useState('');
  const [walkinCheckOut, setWalkinCheckOut] = useState('');
  const [walkinGuestsCount, setWalkinGuestsCount] = useState(1);

  const handleLogin = (e) => {
    e.preventDefault();
    const match = STAFF_ACCOUNTS.find(
      acc => acc.username === username.trim() && acc.password === password
    );
    if (match) {
      setIsAuthenticated(true);
      setLoggedInStaff(match);
      setLoginError('');
    } else {
      setLoginError('Access Denied. Please check your staff credentials.');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setLoggedInStaff(null);
    setUsername('');
    setPassword('');
  };

  // Helper: Find today's active or pending checkin bookings
  const getTodayBooking = (itemId, itemType) => {
    const todayStr = new Date().toISOString().split('T')[0];
    return bookings.find(b => {
      const bId = itemType === 'room' ? Number(b.itemId) : b.itemId;
      const matchId = itemType === 'room' ? Number(itemId) : itemId;
      return (
        bId === matchId &&
        b.itemType === itemType &&
        (b.status === 'Confirmed' || b.status === 'Checked-in' || b.status === 'Pending') &&
        todayStr >= b.checkIn &&
        todayStr <= b.checkOut
      );
    });
  };

  // Helper: Get cell details (status, booking)
  const getCellDetails = (item, type) => {
    const stateObj = roomStates[item.id] || { status: 'available' };
    const todayBooking = getTodayBooking(item.id, type);

    let visualStatus = stateObj.status; // 'available', 'occupied', 'dirty'
    if (visualStatus === 'available' && todayBooking && todayBooking.status === 'Confirmed') {
      visualStatus = 'booked'; // Highlight as booked (orange) if confirmed booking exists today
    }

    return {
      visualStatus, // 'available' (green), 'booked' (orange), 'occupied' (blue), 'dirty' (red)
      booking: todayBooking
    };
  };

  const handleCellClick = (item, type, details) => {
    setSelectedCell({
      item,
      type,
      status: details.visualStatus,
      booking: details.booking
    });
  };

  // Check in a guest who has a booking
  const handleCheckIn = async (bookingId) => {
    const actor = { name: loggedInStaff?.displayName || 'Reception', role: 'reception' };
    const res = await updateBookingStatus(bookingId, 'Checked-in', actor, 'Checked in at front desk');
    if (res && !res.ok) {
      setReceptionNotice(`⚠️ ${res.error}`);
      setTimeout(() => setReceptionNotice(''), 5000);
      return;
    }
    if (selectedCell) {
      setSelectedCell(prev => ({
        ...prev,
        status: 'occupied',
        booking: { ...prev.booking, status: 'Checked-in' }
      }));
    }
  };

  // Trigger check out (Complete stay + issue invoice or proforma)
  const handleCheckOut = async (booking) => {
    const actor = { name: loggedInStaff?.displayName || 'Reception', role: 'reception' };
    const statusRes = await updateBookingStatus(booking.id, 'Completed', actor, 'Checked out at front desk');
    if (statusRes && !statusRes.ok) {
      setReceptionNotice(`⚠️ ${statusRes.error}`);
      setTimeout(() => setReceptionNotice(''), 5000);
      return;
    }
    const invRes = await issueInvoice(booking.id, actor);
    setShowCheckoutInvoice({
      booking: { ...booking, status: 'Completed' },
      invoice: invRes?.invoice || null,
    });
    setSelectedCell(null);
  };

  // Handle cleaning completed
  const handleCleaned = (itemId) => {
    setRoomCleaningStatus(itemId, 'available');
    setSelectedCell(null);
  };

  // Front desk walk-in submission
  const handleWalkinSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCell) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newBookingData = {
      itemId: selectedCell.item.id,
      itemName: selectedCell.item.name,
      itemType: selectedCell.type,
      guestName: walkinGuestName.trim(),
      guestEmail: walkinGuestEmail.trim(),
      guestPhone: walkinGuestPhone.trim(),
      checkIn: todayStr,
      checkOut: walkinCheckOut,
      guests: Number(walkinGuestsCount),
      status: 'Checked-in', // Walk-ins check-in immediately
    };

    try {
      await addBooking(newBookingData, {
        name: loggedInStaff?.displayName || 'Reception',
        role: 'reception',
      });
      setWalkinGuestName('');
      setWalkinGuestEmail('');
      setWalkinGuestPhone('');
      setWalkinCheckOut('');
      setWalkinGuestsCount(1);
      setSelectedCell(null);
      setShowWalkinModal(false);
    } catch (err) {
      setReceptionNotice(`⚠️ ${err?.message || 'Could not save walk-in booking.'}`);
      setTimeout(() => setReceptionNotice(''), 5000);
    }
  };

  const handleOpenInvoice = async (booking) => {
    const actor = { name: loggedInStaff?.displayName || 'Reception', role: 'reception' };
    const res = await issueInvoice(booking.id, actor);
    if (res?.ok) {
      setShowCheckoutInvoice({ booking, invoice: res.invoice });
    } else if (res?.error) {
      setReceptionNotice(`⚠️ ${res.error}`);
      setTimeout(() => setReceptionNotice(''), 5000);
    }
  };

  // Filtered check-in ledger search
  const filteredBookings = bookings.filter(b => {
    const q = searchQuery.toLowerCase();
    return (b.guestName || '').toLowerCase().includes(q) ||
      (b.id || '').toLowerCase().includes(q) ||
      (b.guestEmail || '').toLowerCase().includes(q) ||
      (b.guestPhone || '').includes(q);
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#3A2D23] flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-secondary/15 rounded-full filter blur-[80px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/25 rounded-full filter blur-[80px]" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white/10 backdrop-blur-xl border border-white/10 p-10 rounded-2xl shadow-2xl text-white z-10"
        >
          <div className="text-center mb-8 flex flex-col items-center">
            <img src="/logo-symbol.png" alt="DK Logo" className="h-16 w-auto brightness-0 invert" />
            <h2 className="text-2xl font-heading font-bold mt-3 tracking-wider">DK STAR RESORTS</h2>
            <p className="text-xs uppercase tracking-widest text-secondary font-bold mt-1">Front Desk Terminal</p>
          </div>

          {loginError && (
            <div className="mb-6 p-3 bg-red-500/20 border-l-4 border-red-500 text-red-200 text-xs rounded">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-gray-300">Front Desk Username</label>
              <input
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. deena@staff"
                className="w-full bg-white/5 border border-white/10 px-4 py-3 rounded text-sm focus:border-secondary outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-gray-300">Passcode</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 px-4 py-3 rounded text-sm focus:border-secondary outline-none transition-colors"
              />
            </div>
            <button type="submit" className="w-full bg-secondary hover:bg-secondary/90 text-primary py-3.5 font-bold uppercase tracking-widest text-xs transition-colors rounded shadow-lg shadow-secondary/15 flex items-center justify-center gap-2">
              <Lock size={16} /> Open Front Desk
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Header */}
      <header className="h-20 bg-primary text-white flex items-center justify-between px-6 md:px-8 shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <img src="/logo-symbol.png" alt="DK Logo" className="h-10 w-auto brightness-0 invert" />
          <div className="border-l border-white/20 pl-3 text-left">
            <span className="block font-heading font-extrabold text-sm text-white tracking-wider leading-tight">
              DK STAR RESORTS
            </span>
            <span className="block text-[8px] uppercase tracking-widest text-secondary font-bold mt-0.5">
              Front Desk Operations
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('grid')}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'grid' ? 'bg-secondary text-primary' : 'text-gray-300 hover:text-white'}`}
          >
            Room Grid
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'search' ? 'bg-secondary text-primary' : 'text-gray-300 hover:text-white'}`}
          >
            Guest Registry
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 ${activeTab === 'messages' ? 'bg-secondary text-primary' : 'text-gray-300 hover:text-white'}`}
          >
            Messages
            {contactMessages?.length > 0 && (
              <span className="bg-white/20 text-white text-[9px] px-1.5 py-0.5 rounded-full">
                {contactMessages.length}
              </span>
            )}
          </button>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-red-400 hover:text-red-300 text-xs font-bold uppercase tracking-wider"
        >
          <LogOut size={16} /> Exit Desk
        </button>
      </header>

      {/* Main Content Pane */}
      <main className="flex-1 p-6 overflow-y-auto">
        {dbStatus && !dbStatus.configured && (
          <div className="mb-5 px-4 py-3 rounded-xl text-xs font-semibold border bg-red-50 text-red-900 border-red-200">
            <strong>Database Not Configured:</strong> {dbStatus.reason} Bookings and status updates cannot sync across devices until configured.
          </div>
        )}
        {dbStatus?.lastError && (
          <div className="mb-5 px-4 py-3 rounded-xl text-xs font-semibold border bg-amber-50 text-amber-900 border-amber-300">
            ⚠️ {dbStatus.lastError}
          </div>
        )}
        {/* TAB: GRID MAP */}
        {activeTab === 'grid' && (
          <div className="space-y-8 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold text-primary flex items-center gap-2">
                  <Activity size={24} className="text-secondary animate-pulse" /> Live Status Grid
                </h1>
                <p className="text-gray-500 text-xs mt-1">Interactive overview of all 9 guest rooms and 2 party halls (Indoor & Outdoor).</p>
              </div>

              {/* Status Indicators */}
              <div className="flex flex-wrap gap-4 mt-3 md:mt-0 text-[10px] uppercase font-bold tracking-widest text-gray-500">
                <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-green-500 rounded" /> Available</span>
                <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-amber-500 rounded" /> Booked Today</span>
                <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-blue-500 rounded" /> Occupied</span>
                <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-red-500 rounded" /> Cleaning Req.</span>
              </div>
            </div>

            {/* Grid of rooms */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Guest Rooms (9)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {rooms.map(room => {
                  const details = getCellDetails(room, 'room');
                  const cardColor = {
                    available: 'bg-green-50 border-green-200 hover:border-green-400 text-green-700',
                    booked: 'bg-amber-50 border-amber-200 hover:border-amber-400 text-amber-700',
                    occupied: 'bg-blue-50 border-blue-200 hover:border-blue-400 text-blue-700',
                    dirty: 'bg-red-50 border-red-200 hover:border-red-400 text-red-700'
                  }[details.visualStatus];

                  return (
                    <motion.button
                      whileHover={{ y: -2 }}
                      key={room.id}
                      onClick={() => handleCellClick(room, 'room', details)}
                      className={`border p-6 rounded-xl flex flex-col items-center justify-center text-center transition-colors cursor-pointer shadow-sm relative ${cardColor}`}
                    >
                      <span className="text-2xl font-bold font-heading">{room.id}</span>
                      <span className="text-[10px] uppercase tracking-wider font-bold mt-1 truncate max-w-full">{room.name}</span>
                      <span className="text-[8px] uppercase tracking-widest opacity-60 mt-1 font-bold">
                        {details.visualStatus}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Grid of halls */}
            <div className="space-y-4 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Party Halls (Indoor & Outdoor)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {halls.map(hall => {
                  const details = getCellDetails(hall, 'hall');
                  const cardColor = {
                    available: 'bg-green-50 border-green-200 hover:border-green-400 text-green-700',
                    booked: 'bg-amber-50 border-amber-200 hover:border-amber-400 text-amber-700',
                    occupied: 'bg-blue-50 border-blue-200 hover:border-blue-400 text-blue-700',
                    dirty: 'bg-red-50 border-red-200 hover:border-red-400 text-red-700'
                  }[details.visualStatus];

                  return (
                    <motion.button
                      whileHover={{ y: -2 }}
                      key={hall.id}
                      onClick={() => handleCellClick(hall, 'hall', details)}
                      className={`border p-6 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer shadow-sm ${cardColor}`}
                    >
                      <div>
                        <h4 className="text-xl font-heading font-bold">{hall.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] uppercase tracking-wider font-bold opacity-70 block">{hall.type}</span>
                          {hall.hasSeparateRoom && (
                            <span className="text-[9px] bg-amber-200/80 text-amber-900 font-bold px-1.5 py-0.5 rounded uppercase tracking-wide">
                              ★ 1 Separate Room
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold uppercase tracking-wider block">{details.visualStatus}</span>
                        <span className="text-[9px] opacity-60 mt-0.5 block">Cap: {hall.capacity} max</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB: SEARCH LOGS */}
        {activeTab === 'search' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div>
              <h1 className="text-2xl md:text-3xl font-heading font-bold text-primary">Guest Directory</h1>
              <p className="text-gray-500 text-xs mt-1">Look up check-in details, contact details, and logs quickly.</p>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search guest name, email, booking ID or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-gray-200 pl-12 pr-4 py-3 rounded outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/15 font-medium text-sm text-primary shadow-sm"
              />
            </div>

            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-[9px] uppercase tracking-wider font-bold text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="px-5 py-4">Booking ID</th>
                      <th className="px-5 py-4">Guest</th>
                      <th className="px-5 py-4">Selected Unit</th>
                      <th className="px-5 py-4">Stay Range</th>
                      <th className="px-5 py-4">Status / Payment</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-xs font-semibold">
                          No matches found.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => {
                        const payStatus = b.paymentStatus || 'Unpaid';
                        return (
                          <tr key={b.id} className="hover:bg-gray-50/50">
                            <td className="px-5 py-4 font-bold text-primary font-mono text-xs whitespace-nowrap">{b.id}</td>
                            <td className="px-5 py-4 font-medium">
                              <p className="font-bold text-primary">{b.guestName}</p>
                              <p className="text-[10px] text-gray-400">{b.guestEmail} | {b.guestPhone}</p>
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-gray-700">{b.itemName}</p>
                              <span className="text-[9px] font-bold text-secondary uppercase">{b.itemType}</span>
                            </td>
                            <td className="px-5 py-4 text-xs text-gray-600 whitespace-nowrap">
                              {b.checkIn} to {b.checkOut}
                            </td>
                            <td className="px-5 py-4 space-y-1">
                              <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase tracking-wider rounded-full inline-block ${
                                b.status === 'Checked-in'
                                  ? 'bg-blue-100 text-blue-700 border-blue-200'
                                  : b.status === 'Completed' || b.status === 'Checked-out'
                                  ? 'bg-gray-100 text-gray-700 border-gray-200'
                                  : b.status === 'Cancelled'
                                  ? 'bg-red-100 text-red-700 border-red-200'
                                  : b.status === 'Confirmed'
                                  ? 'bg-green-100 text-green-700 border-green-200'
                                  : 'bg-amber-100 text-amber-700 border-amber-200'
                              }`}>
                                {b.status}
                              </span>
                              <div>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block ${
                                  payStatus === 'Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : payStatus === 'Partially Paid'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-50 text-amber-800'
                                }`}>
                                  Payment: {payStatus}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              <div className="flex gap-1.5 justify-end">
                                {b.status !== 'Cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => setPaymentModalBooking(b)}
                                    className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase cursor-pointer"
                                  >
                                    Cash
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenInvoice(b)}
                                  className="px-2.5 py-1.5 rounded bg-primary hover:bg-secondary text-white text-[10px] font-bold uppercase cursor-pointer"
                                >
                                  Doc
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: MESSAGES */}
        {activeTab === 'messages' && (
          <div className="max-w-7xl mx-auto animate-fade-in">
            <div className="flex justify-between items-center mb-8 border-b border-gray-200 pb-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold text-primary flex items-center gap-2">
                  <MessageSquare size={24} className="text-secondary" /> Guest Inquiries
                </h1>
                <p className="text-gray-500 text-xs mt-1">Messages from the public contact page.</p>
              </div>
            </div>

            {contactMessages.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
                <MessageSquare size={48} className="mx-auto text-gray-200 mb-4" />
                <p className="text-gray-400 font-medium">No messages yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {contactMessages.map((msg, idx) => (
                  <div key={msg.id || idx} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3 border-b border-gray-100 pb-3">
                      <div>
                        <h4 className="font-bold text-primary">{msg.subject || 'No Subject'}</h4>
                        <p className="text-[11px] font-bold text-gray-400 mt-0.5 uppercase tracking-wider">
                          {msg.name} • {msg.email}
                        </p>
                      </div>
                      <span className="text-[10px] text-gray-400 font-bold bg-gray-50 px-2 py-1 rounded border border-gray-100">
                        {new Date(msg.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* DRAWER/MODAL: CELL ACTION */}
      {selectedCell && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-end p-0">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="w-full max-w-md bg-white h-full shadow-2xl p-8 flex flex-col justify-between overflow-y-auto"
          >
            {/* Modal Top */}
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                <div>
                  <span className="text-secondary text-[10px] font-bold uppercase tracking-widest">{selectedCell.type} DETAILS</span>
                  <h3 className="text-2xl font-heading font-bold text-primary">{selectedCell.item.name}</h3>
                </div>
                <button onClick={() => setSelectedCell(null)} className="text-gray-400 hover:text-primary">
                  <X size={20} />
                </button>
              </div>

              {/* Card info */}
              <div className="border border-gray-100 rounded-lg p-4 bg-gray-50 flex gap-4">
                <img src={selectedCell.item.image} alt={selectedCell.item.name} className="w-24 h-20 object-cover rounded" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-primary">
                    {(() => {
                      const activeRate = (new Date().getDay() === 0 || new Date().getDay() === 6)
                        ? (selectedCell.item.price_weekend ?? selectedCell.item.price)
                        : (selectedCell.item.price_weekday ?? selectedCell.item.price);
                      if (!hasConfiguredRate(activeRate)) {
                        return <span>Pricing: Contact Resort / Rate to be confirmed</span>;
                      }
                      return (
                        <>
                          Price: ₹{Number(activeRate).toLocaleString('en-IN')}/{selectedCell.type === 'room' ? 'room / night' : 'Day'}
                          <span className="text-[10px] text-gray-500 font-normal ml-1.5">
                            ({(new Date().getDay() === 0 || new Date().getDay() === 6) ? 'Weekend Rate' : 'Weekday Rate'})
                          </span>
                        </>
                      );
                    })()}
                  </p>
                  <p className="text-gray-500">Capacity: {selectedCell.item.capacity} guests</p>
                  {selectedCell.item.hasSeparateRoom && (
                    <span className="inline-block bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded text-[10px]">
                      ★ 1 Dedicated Separate Room Included
                    </span>
                  )}
                  <p className="text-gray-400 line-clamp-2">{selectedCell.item.description}</p>
                </div>
              </div>

              {/* Status specific panel */}
              <div className="space-y-4 pt-4 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400">Current Occupancy</h4>

                {/* Available Status */}
                {selectedCell.status === 'available' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 border-l-4 border-green-500 text-green-800 text-xs">
                      This unit is vacant and prepared for check-in.
                    </div>
                    <button
                      onClick={() => setShowWalkinModal(true)}
                      className="w-full btn-primary py-3 text-xs flex justify-center items-center gap-2"
                    >
                      <UserPlus size={16} /> Walk-In Check-In
                    </button>
                  </div>
                )}

                {/* Booked Status */}
                {selectedCell.status === 'booked' && selectedCell.booking && (
                  <div className="space-y-6">
                    <div className="p-4 bg-amber-50 border-l-4 border-amber-500 text-amber-800 text-xs">
                      Confirmed booking scheduled for check-in today.
                    </div>
                    <div className="text-xs space-y-2.5 border border-gray-100 rounded-lg p-4 bg-white shadow-sm">
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>GUEST NAME</span>
                        <span className="text-primary font-bold">{selectedCell.booking.guestName}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>PHONE / EMAIL</span>
                        <span className="text-primary">{selectedCell.booking.guestPhone}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>STAY LENGTH</span>
                        <span className="text-primary">{selectedCell.booking.checkIn} to {selectedCell.booking.checkOut}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>PAYMENT STATUS</span>
                        <span className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded ${
                          selectedCell.booking.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : selectedCell.booking.paymentStatus === 'Partially Paid'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {selectedCell.booking.paymentStatus || 'Unpaid'}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-gray-500">
                        <span>AMOUNT TO COLLECT</span>
                        <span className="text-secondary font-bold">{selectedCell.booking.amount === null || selectedCell.booking.amount === undefined ? 'TBD at desk' : `₹${Number(selectedCell.booking.amount).toLocaleString('en-IN')}`}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentModalBooking(selectedCell.booking)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
                      >
                        Record Cash
                      </button>
                      <button
                        onClick={() => handleCheckIn(selectedCell.booking.id)}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-colors flex justify-center items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle size={16} /> Check-In
                      </button>
                    </div>
                  </div>
                )}

                {/* Occupied Status */}
                {selectedCell.status === 'occupied' && selectedCell.booking && (
                  <div className="space-y-6">
                    <div className="p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-800 text-xs">
                      Guest is currently registered in this unit.
                    </div>
                    <div className="text-xs space-y-2.5 border border-gray-100 rounded-lg p-4 bg-white shadow-sm">
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>REGISTERED GUEST</span>
                        <span className="text-primary font-bold">{selectedCell.booking.guestName}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>PHONE / EMAIL</span>
                        <span className="text-primary">{selectedCell.booking.guestPhone}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>CHECK-IN</span>
                        <span className="text-primary">{selectedCell.booking.checkIn}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-50 pb-1.5 font-semibold text-gray-500">
                        <span>EXPECTED CHECK-OUT</span>
                        <span className="text-primary font-bold">{selectedCell.booking.checkOut}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-gray-500">
                        <span>TOTAL LEDGER BILL</span>
                        <span className="text-secondary font-bold">{selectedCell.booking.amount === null || selectedCell.booking.amount === undefined ? 'TBD at desk' : `₹${Number(selectedCell.booking.amount).toLocaleString('en-IN')}`}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentModalBooking(selectedCell.booking)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
                      >
                        Record Payment
                      </button>
                      <button
                        onClick={() => handleCheckOut(selectedCell.booking)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-colors flex justify-center items-center gap-2 cursor-pointer"
                      >
                        <DoorOpen size={16} /> Check-Out &amp; Bill
                      </button>
                    </div>
                  </div>
                )}

                {/* Dirty Status */}
                {selectedCell.status === 'dirty' && (
                  <div className="space-y-6">
                    <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-800 text-xs">
                      This unit requires cleaning and sanitization before it can be assigned to new arrivals.
                    </div>
                    <button
                      onClick={() => handleCleaned(selectedCell.item.id)}
                      className="w-full bg-green-600 hover:bg-green-700 text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-colors flex justify-center items-center gap-2"
                    >
                      <Sparkles size={16} /> Mark Cleaned & Ready
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setSelectedCell(null)}
              className="w-full btn-outline py-2.5 text-xs mt-6"
            >
              Close Panel
            </button>
          </motion.div>
        </div>
      )}

      {/* MODAL: WALK-IN BOOKING FORM */}
      {showWalkinModal && selectedCell && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-white shadow-2xl p-8 rounded-xl border border-gray-100"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-6">
              <h3 className="text-xl font-heading font-bold text-primary">Walk-In: Unit {selectedCell.item.id || selectedCell.item.name}</h3>
              <button onClick={() => setShowWalkinModal(false)} className="text-gray-400 hover:text-primary">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleWalkinSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Guest Full Name</label>
                <input
                  required
                  type="text"
                  value={walkinGuestName}
                  onChange={(e) => setWalkinGuestName(e.target.value)}
                  className="w-full border border-gray-200 px-3 py-2 text-sm outline-none font-medium"
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Phone Number</label>
                <input
                  required
                  type="tel"
                  value={walkinGuestPhone}
                  onChange={(e) => setWalkinGuestPhone(e.target.value)}
                  className="w-full border border-gray-200 px-3 py-2 text-sm outline-none font-medium"
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Email Address</label>
                <input
                  required
                  type="email"
                  value={walkinGuestEmail}
                  onChange={(e) => setWalkinGuestEmail(e.target.value)}
                  className="w-full border border-gray-200 px-3 py-2 text-sm outline-none font-medium"
                  placeholder="john@example.com"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-gray-400">Check-Out Date</label>
                  <input
                    required
                    type="date"
                    value={walkinCheckOut}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setWalkinCheckOut(e.target.value)}
                    className="w-full border border-gray-200 px-3 py-2 text-sm outline-none font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-gray-400">Guest Count</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={walkinGuestsCount}
                    onChange={(e) => setWalkinGuestsCount(Number(e.target.value))}
                    className="w-full border border-gray-200 px-3 py-2 text-sm outline-none font-medium"
                  />
                </div>
              </div>
              <button type="submit" className="w-full btn-primary py-3 text-xs mt-4">
                Check-In & Save Booking
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: CHECK-OUT INVOICE / PROFORMA (5% GST integer-paise engine) */}
      <InvoicePreviewModal
        booking={showCheckoutInvoice?.booking}
        invoice={showCheckoutInvoice?.invoice}
        statutorySettings={statutorySettings}
        taxSettings={taxSettings}
        onClose={() => setShowCheckoutInvoice(null)}
      />

      {/* MODAL: RECORD RECEPTION PAYMENT */}
      <RecordPaymentModal
        booking={paymentModalBooking}
        staffName={loggedInStaff?.displayName || 'Reception Staff'}
        onClose={() => setPaymentModalBooking(null)}
        onSubmit={async (bookingId, payload) => {
          const res = await recordReceptionPayment(bookingId, payload, {
            name: loggedInStaff?.displayName || 'Reception',
            role: 'reception',
          });
          if (res?.ok && selectedCell?.booking?.id === bookingId) {
            setSelectedCell((prev) => ({
              ...prev,
              booking: {
                ...prev.booking,
                paymentStatus: res.paymentStatus,
                amountPaidPaise: (prev.booking.amountPaidPaise || 0) + (res.record?.amountPaise || 0),
              },
            }));
          }
          return res;
        }}
      />

      {receptionNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-red-600 text-white px-5 py-3 rounded-xl shadow-xl text-xs font-bold">
          {receptionNotice}
        </div>
      )}
    </div>
  );
};

export default Reception;
