/**
 * db.js — DK Star Resorts data layer
 * Royal Luxury Collection — 9 Prestige Rooms (Elite to Nakshatra) + Nakshatra Hall + Moon Hall
 * Supports weekday / weekend dual pricing.
 * Uses Supabase when connected, falls back to localStorage for offline dev.
 */
import { supabase } from './supabaseClient';
import { hasConfiguredRate, TAX_CONFIG } from './resortConfig';
import {
  DEFAULT_STATUTORY_SETTINGS,
  DEFAULT_TAX_SETTINGS,
  computePaymentStatus,
  normalizeBookingStatus,
  toPaise,
} from './bookingEngine';

export { TAX_CONFIG, hasConfiguredRate };

// ─── Editable Room Pricing Configuration (Single Source of Truth) ───────────
// Confirmed rates in INR, per room / night.
// Room 09 (Nakshatra) is complimentary when Nakshatra Hall 2 is booked and is
// not separately chargeable.
export const ROOM_RATES = {
  1: 3199, // Elite
  2: 5499, // Signature
  3: 5299, // Crown
  4: 3499, // Legacy
  5: 3199, // Majestic
  6: 3199, // Grande
  7: 3199, // Imperial
  8: 3299, // Supreme
  9: 0,    // Nakshatra (complimentary with Nakshatra Hall 2 package)
};

// ─── Seed data (used for localStorage fallback & initial DB seeding) ──────────

const INITIAL_ROOMS = [
  {
    id: 1, name: 'Elite', type: 'Standard Room',
    price: ROOM_RATES[1], price_weekday: ROOM_RATES[1], price_weekend: ROOM_RATES[1], capacity: 2,
    description: 'One bed, one attached bathroom. A refined standard room offering quiet sophistication, bespoke comfort, and plush amenities.',
    image: '/mercury1.webp',
    images: ['/mercury1.webp', '/mercury2.webp', '/mercury3.webp', '/mercury4.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Attached Bathroom', 'Free Pool Access']
  },
  {
    id: 2, name: 'Signature', type: 'Family Room',
    price: ROOM_RATES[2], price_weekday: ROOM_RATES[2], price_weekend: ROOM_RATES[2], capacity: 4,
    description: 'Two bedrooms, two beds, one bathroom, and an additional inside room. Specially crafted for distinguished family retreats.',
    image: '/venus1.webp',
    images: ['/venus1.webp', '/venus2.webp', '/venus3.webp', '/venus4.webp', '/venus5.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Two Bedrooms', 'Extra Room', 'Free Pool Access']
  },
  {
    id: 3, name: 'Crown', type: 'Master Family Suite',
    price: ROOM_RATES[3], price_weekday: ROOM_RATES[3], price_weekend: ROOM_RATES[3], capacity: 4,
    description: 'Master bedroom with attached additional bedroom and two beds. An opulent suite designed for unforgettable family stays.',
    image: '/jupiter1.webp',
    images: ['/jupiter1.webp', '/jupiter2.webp', '/jupiter3.webp', '/jupiter4.webp', '/jupiter5.webp'],
    amenities: ['WiFi', 'AC', 'Smart TV', 'Master Suite', 'Two Beds', 'Free Pool Access']
  },
  {
    id: 4, name: 'Legacy', type: 'Balcony View Room',
    price: ROOM_RATES[4], price_weekday: ROOM_RATES[4], price_weekend: ROOM_RATES[4], capacity: 2,
    description: 'One bedroom with private balcony view. Panoramic scenic perspectives paired with royal tranquility.',
    image: '/earth1.webp',
    images: ['/earth1.webp', '/earth2.webp', '/earth3.webp', '/earth4.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Private Balcony', 'Scenic View', 'Free Pool Access']
  },
  {
    id: 5, name: 'Majestic', type: 'Standard Room',
    price: ROOM_RATES[5], price_weekday: ROOM_RATES[5], price_weekend: ROOM_RATES[5], capacity: 2,
    description: 'One bed, one attached bathroom. Beautifully proportioned with bespoke woodwork and serene ambiance.',
    image: '/mars1.webp',
    images: ['/mars1.webp', '/mars2.webp', '/mars3.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Attached Bathroom', 'Free Pool Access']
  },
  {
    id: 6, name: 'Grande', type: 'Standard Room',
    price: ROOM_RATES[6], price_weekday: ROOM_RATES[6], price_weekend: ROOM_RATES[6], capacity: 2,
    description: 'One bed, one attached bathroom. Modern luxury appointments delivering an exceptional restful stay.',
    image: '/saturn1.webp',
    images: ['/saturn1.webp', '/saturn2.webp', '/saturn3.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Attached Bathroom', 'Free Pool Access']
  },
  {
    id: 7, name: 'Imperial', type: 'Standard Room',
    price: ROOM_RATES[7], price_weekday: ROOM_RATES[7], price_weekend: ROOM_RATES[7], capacity: 2,
    description: 'One bed, one attached bathroom. Serene, tasteful decor offering peaceful seclusion and refined luxury.',
    image: '/uranus1.webp',
    images: ['/uranus1.webp', '/uranus2.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Attached Bathroom', 'Free Pool Access']
  },
  {
    id: 8, name: 'Supreme', type: 'Standard Room',
    price: ROOM_RATES[8], price_weekday: ROOM_RATES[8], price_weekend: ROOM_RATES[8], capacity: 2,
    description: 'One bed, one attached bathroom. Distinctive character, elegant craftsmanship, and complete comfort.',
    image: '/neptune1.webp',
    images: ['/neptune1.webp', '/neptune2.webp', '/neptune3.webp'],
    amenities: ['WiFi', 'AC', 'TV', 'Attached Bathroom', 'Free Pool Access']
  },
  {
    id: 9, name: 'Nakshatra', type: 'Hall Attached Room',
    price: 0, price_weekday: 0, price_weekend: 0, capacity: 2,
    description: 'Attached private dressing suite included with the Nakshatra Hall 2 package. Not charged separately when Nakshatra Hall 2 is booked.',
    image: '/nakshatra1.webp',
    images: ['/nakshatra1.webp', '/nakshatra2.webp'],
    amenities: ['WiFi', 'AC', 'Included with Nakshatra Hall 2 Package', 'Free Pool Access'],
    isSunHallPackage: true,
    isNakshatraPackage: true
  },
];

const INITIAL_HALLS = [
  {
    id: 'moon-hall',
    name: 'Nakshatra Hall 1',
    type: 'Indoor Party Hall',
    price: null,
    price_weekday: null,
    price_weekend: null,
    capacity: 100,
    hasSeparateRoom: false,
    description: 'Climate-controlled indoor banquet hall with acoustic panelling, royal chandeliers, and AV system for celebrations, birthdays, engagements, and corporate meetings.',
    image: '/indoor1.webp',
    images: ['/indoor1.webp', '/indoor2.webp', '/indoor3.webp', '/indoor4.webp', '/indoor5.webp'],
    amenities: [
      'Central AC',
      'Free Pool Access',
      'Acoustic Audio & DJ System',
      'AV Projector & Screen',
      'Banquet Seating',
      'Private Restrooms'
    ]
  },
  {
    id: 'sun-hall',
    name: 'Nakshatra Hall 2',
    type: 'Outdoor Party Hall',
    price: null,
    price_weekday: null,
    price_weekend: null,
    capacity: 200,
    hasSeparateRoom: true,
    separateRoomNote: 'Includes Nakshatra Attached Room (Room 09)',
    description: 'Expansive open-air royal celebration lawn for grand weddings, receptions, and birthday galas. Includes the Nakshatra attached dressing suite (Room 09).',
    image: '/outdoor1.webp',
    images: ['/outdoor1.webp', '/outdoor2.webp', '/outdoor3.webp', '/outdoor4.webp'],
    amenities: [
      'Outdoor Celebration Lawn',
      'Free Pool Access',
      'Nakshatra Suite Included',
      'Grand Stage Setup',
      'Catering Setup',
      'Surround Sound & DJ Ready',
      'Royal Event Lighting',
      'Valet Parking'
    ]
  },
];

const INITIAL_ROOM_STATES = {
  1: { status: 'available' },
  2: { status: 'available' },
  3: { status: 'available' },
  4: { status: 'available' },
  5: { status: 'available' },
  6: { status: 'available' },
  7: { status: 'available' },
  8: { status: 'available' },
  9: { status: 'available' },
  'sun-hall':  { status: 'available' },
  'moon-hall': { status: 'available' },
};

const INITIAL_GALLERY = [
  { id: 1, url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80' },
  { id: 2, url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80' },
  { id: 3, url: '/outdoor1.webp' },
  { id: 4, url: '/pool4.webp' },
  { id: 5, url: '/dining1.webp' },
  { id: 6, url: '/indoor1.webp' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ls = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const lsSave = (key, val) => localStorage.setItem(key, JSON.stringify(val));

// ─── Weekday / Weekend Price Helper ──────────────────────────────────────────

/**
 * Returns the correct price for an item based on the booking date.
 * Mon–Fri = weekday price, Sat–Sun = weekend price.
 * @param {Object} item  - room or hall object with price_weekday / price_weekend
 * @param {string|Date} dateStr - check-in date (string or Date)
 * @returns {{ price: number, label: 'Weekday' | 'Weekend' }}
 */
export const getPriceForDate = (item, dateStr) => {
  if (!item) return { price: null, label: 'Weekday' };
  const isWeekend = dateStr
    ? (() => {
        const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
        const day = d.getDay(); // 0=Sun, 6=Sat
        return day === 0 || day === 6;
      })()
    : false;
  const raw = isWeekend
    ? (item.price_weekend ?? item.price)
    : (item.price_weekday ?? item.price);
  return {
    price: hasConfiguredRate(raw) ? Number(raw) : null,
    label: isWeekend ? 'Weekend' : 'Weekday',
  };
};

// ─── Inventory Version Sync ──────────────────────────────────────────────────
const CURRENT_INVENTORY_VERSION = 'v11_confirmed_room_rates_pay_at_reception';

const syncInventoryIfNeeded = () => {
  const version = ls('dk_inventory_version');
  const cachedRooms = ls('dk_rooms');
  if (version !== CURRENT_INVENTORY_VERSION || !cachedRooms || cachedRooms.length !== 9 || cachedRooms[0]?.name !== 'Elite') {
    lsSave('dk_rooms', INITIAL_ROOMS);
    lsSave('dk_halls', INITIAL_HALLS);
    lsSave('dk_room_states', INITIAL_ROOM_STATES);

    // Remap any existing bookings with old IDs or names
    const bookings = ls('dk_bookings');
    if (bookings && Array.isArray(bookings)) {
      const roomNames = { 1: 'Elite', 2: 'Signature', 3: 'Crown', 4: 'Legacy', 5: 'Majestic', 6: 'Grande', 7: 'Imperial', 8: 'Supreme', 9: 'Nakshatra' };
      const updated = bookings
        .filter(b => b.itemId !== 109 && b.itemId !== 110)
        .map(b => {
          if (roomNames[b.itemId]) return { ...b, itemName: roomNames[b.itemId] };
          if (b.itemId === 'open-hall' || b.itemId === 'outdoor-hall' || b.itemId === 'sun-hall') {
            return { ...b, itemId: 'sun-hall', itemName: 'Nakshatra Hall' };
          }
          if (b.itemId === 'mini-hall' || b.itemId === 'indoor-hall' || b.itemId === 'moon-hall') {
            return { ...b, itemId: 'moon-hall', itemName: 'Moon Hall' };
          }
          return b;
        });
      lsSave('dk_bookings', updated);
    }
    lsSave('dk_inventory_version', CURRENT_INVENTORY_VERSION);
  }
};

// Run sync immediately on module load
syncInventoryIfNeeded();

// ─── ROOMS ────────────────────────────────────────────────────────────────────

const resolveRoomRate = (dbValue, seedValue) => {
  // Ignore old ₹1 placeholder/test prices from Supabase and fall back to seed configuration
  if (dbValue === null || dbValue === undefined || Number(dbValue) === 1) {
    return seedValue;
  }
  return Number(dbValue);
};

export const getDBRooms = async () => {
  if (supabase) {
    const { data, error } = await supabase.from('rooms').select('*').order('id');
    if (!error && data?.length) {
      return data.map(r => {
        const seed = INITIAL_ROOMS.find(s => s.id === r.id);
        if (r.id === 9) {
          return {
            ...r,
            price: 0,
            price_weekday: 0,
            price_weekend: 0,
            isSunHallPackage: true,
            isNakshatraPackage: true,
          };
        }
        const seedPrice = seed ? seed.price : null;
        const price = resolveRoomRate(r.price, seedPrice);
        const price_weekday = resolveRoomRate(r.price_weekday, seed ? seed.price_weekday : price);
        const price_weekend = resolveRoomRate(r.price_weekend, seed ? seed.price_weekend : price);
        return {
          ...r,
          price,
          price_weekday,
          price_weekend,
          isSunHallPackage: false,
          isNakshatraPackage: false,
        };
      });
    }
  }
  // localStorage fallback
  const cached = ls('dk_rooms');
  if (cached && cached[0]?.name === 'Elite') return cached;
  lsSave('dk_rooms', INITIAL_ROOMS);
  return INITIAL_ROOMS;
};

export const saveDBRooms = async (rooms) => {
  lsSave('dk_rooms', rooms);
  if (!supabase) return;
  for (const room of rooms) {
    await supabase.from('rooms').upsert({
      id:            room.id,
      name:          room.name,
      type:          room.type,
      price:         room.price_weekday ?? room.price,
      capacity:      room.capacity,
      description:   room.description,
      image:         room.image,
      amenities:     room.amenities,
      price_weekday: room.price_weekday,
      price_weekend: room.price_weekend,
    }, { onConflict: 'id' });
  }
};

export const updateDBRoom = async (roomId, fields) => {
  if (supabase) {
    // If updating weekday price, also sync the main `price` column
    const updateFields = { ...fields };
    if (fields.price_weekday !== undefined) updateFields.price = fields.price_weekday;
    const { error } = await supabase.from('rooms').update(updateFields).eq('id', roomId);
    if (error) console.error('[Supabase] updateDBRoom:', error.message);
  }
  const cached = ls('dk_rooms') || INITIAL_ROOMS;
  const updated = cached.map(r => r.id === Number(roomId) ? { ...r, ...fields } : r);
  lsSave('dk_rooms', updated);
};

// ─── HALLS ────────────────────────────────────────────────────────────────────

export const getDBHalls = async () => {
  if (supabase) {
    const { data, error } = await supabase.from('halls').select('*');
    if (!error && data?.length) {
      const hallsList = data.map(h => {
        const seed = INITIAL_HALLS.find(s => s.id === h.id);
        return {
          ...h,
          name: seed?.name || h.name,
          type: seed?.type || h.type,
          // Hall pricing permanently removed — contact resort directly
          price: null,
          price_weekday: null,
          price_weekend: null,
          hasSeparateRoom: seed?.hasSeparateRoom ?? h.hasSeparateRoom,
          separateRoomNote: seed?.separateRoomNote ?? h.separateRoomNote,
        };
      });
      // Nakshatra Hall 1 (Indoor) first, then Nakshatra Hall 2 (Outdoor)
      return hallsList.sort((a, b) => (a.id === 'moon-hall' ? -1 : 1));
    }
  }
  const cached = ls('dk_halls');
  if (cached) {
    return cached.map(h => ({ ...h, price: null, price_weekday: null, price_weekend: null }));
  }
  lsSave('dk_halls', INITIAL_HALLS);
  return INITIAL_HALLS;
};

export const saveDBHalls = async (halls) => {
  lsSave('dk_halls', halls);
  if (!supabase) return;
  for (const hall of halls) {
    await supabase.from('halls').upsert({
      id:            hall.id,
      name:          hall.name,
      type:          hall.type,
      price:         hall.price_weekday ?? hall.price,
      capacity:      hall.capacity,
      description:   hall.description,
      image:         hall.image,
      amenities:     hall.amenities,
      price_weekday: hall.price_weekday,
      price_weekend: hall.price_weekend,
    }, { onConflict: 'id' });
  }
};

export const updateDBHall = async (hallId, fields) => {
  if (supabase) {
    const updateFields = { ...fields };
    if (fields.price_weekday !== undefined) updateFields.price = fields.price_weekday;
    const { error } = await supabase.from('halls').update(updateFields).eq('id', hallId);
    if (error) console.error('[Supabase] updateDBHall:', error.message);
  }
  const cached = ls('dk_halls') || INITIAL_HALLS;
  lsSave('dk_halls', cached.map(h => h.id === hallId ? { ...h, ...fields } : h));
};

// ─── BOOKINGS ─────────────────────────────────────────────────────────────────

// ─── Normalize Supabase snake_case → camelCase for booking rows ───────────────
const normalizeBooking = (row, localMap = {}) => {
  const local = localMap[row.id] || {};
  const amount = row.amount ?? local.amount ?? 0;
  const totalPaise = local.pricingSnapshot?.totalPaise ?? toPaise(amount);
  const amountPaidPaise = local.amountPaidPaise ?? toPaise(local.amountPaid || 0);
  const status = normalizeBookingStatus(row.status);
  return {
    id:              row.id,
    itemId:          isNaN(row.item_id) ? row.item_id : Number(row.item_id),
    itemName:        row.item_name,
    itemType:        row.item_type,
    guestName:       row.guest_name,
    guestEmail:      row.guest_email  || '',
    guestPhone:      row.guest_phone  || '',
    checkIn:         row.check_in,
    checkOut:        row.check_out,
    guests:          row.guests,
    status,
    amount,
    pricingSnapshot: local.pricingSnapshot || null,
    amountPaidPaise,
    paymentRecords:  Array.isArray(local.paymentRecords) ? local.paymentRecords : [],
    paymentStatus:   local.paymentStatus || computePaymentStatus(amountPaidPaise, totalPaise),
    invoiceId:       local.invoiceId || null,
    invoiceNumber:   local.invoiceNumber || null,
    invoiceType:     local.invoiceType || null,
    payment_utr:     row.payment_utr    || local.payment_utr    || '',
    payment_method:  row.payment_method || local.payment_method || '',
    payment_status:  row.payment_status || local.payment_status || '',
    orderId:         row.order_id       || local.orderId        || '',
    created_at:      row.created_at,
  };
};

export const getDBBookings = async () => {
  const cached = ls('dk_bookings') || [];
  const localMap = Object.fromEntries(cached.map(b => [b.id, b]));
  if (supabase) {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map(row => normalizeBooking(row, localMap));
    }
    if (error) {
      console.error('[Supabase] getDBBookings:', error.message);
    }
  }
  if (cached.length) return cached;
  lsSave('dk_bookings', []);
  return [];
};

/**
 * Strict fresh availability read used right before confirming a client booking.
 * Distinguishes DB read errors from empty booking lists.
 */
export const fetchLiveBookingsForAvailability = async () => {
  if (!supabase) {
    return { ok: false, unverified: true, bookings: ls('dk_bookings') || [], error: 'Database is not configured.' };
  }
  const { data, error } = await supabase
    .from('bookings')
    .select('id, item_id, item_type, check_in, check_out, status');
  if (error) {
    console.error('[Supabase] fetchLiveBookingsForAvailability:', error.message);
    return { ok: false, unverified: true, bookings: [], error: error.message };
  }
  return {
    ok: true,
    unverified: false,
    bookings: (data || []).map((row) => ({
      id: row.id,
      itemId: isNaN(row.item_id) ? row.item_id : Number(row.item_id),
      itemType: row.item_type,
      checkIn: row.check_in,
      checkOut: row.check_out,
      status: normalizeBookingStatus(row.status),
    })),
  };
};

/**
 * Map app-level status to Supabase `bookings.status` CHECK constraint values.
 * `supabase/schema.sql` allows: 'Pending','Confirmed','Checked-in','Checked-out','Cancelled'.
 */
export const toDbBookingStatus = (status) => {
  const normalized = normalizeBookingStatus(status);
  return normalized === 'Completed' ? 'Checked-out' : normalized;
};

export const saveDBBooking = async (booking) => {
  let persistedTo = 'local_only';
  if (supabase) {
    const dbStatus = toDbBookingStatus(booking.status);
    const { error } = await supabase.from('bookings').upsert({
      id:           booking.id,
      item_id:      String(booking.itemId),
      item_name:    booking.itemName,
      item_type:    booking.itemType,
      guest_name:   booking.guestName,
      guest_email:  booking.guestEmail,
      guest_phone:  booking.guestPhone,
      check_in:     booking.checkIn,
      check_out:    booking.checkOut,
      guests:       booking.guests,
      status:       dbStatus,
      amount:       booking.amount,
      created_at:   booking.created_at,
    }, { onConflict: 'id' });
    if (error) {
      console.error('[Supabase] saveDBBooking:', error.message);
      return { ok: false, error: `Database error while saving booking: ${error.message}`, persistedTo: 'none' };
    }
    persistedTo = 'supabase';
  }
  const cached = ls('dk_bookings') || [];
  const idx = cached.findIndex(b => b.id === booking.id);
  if (idx >= 0) cached[idx] = booking; else cached.unshift(booking);
  lsSave('dk_bookings', cached);
  return { ok: true, persistedTo };
};

export const saveDBBookings = async (bookings) => {
  lsSave('dk_bookings', bookings);
  if (!supabase) return;
  for (const booking of bookings) {
    await saveDBBooking(booking);
  }
};

export const updateDBBookingStatus = async (bookingId, newStatus) => {
  let persistedTo = 'local_only';
  if (supabase) {
    const dbStatus = toDbBookingStatus(newStatus);
    const { error } = await supabase
      .from('bookings')
      .update({ status: dbStatus })
      .eq('id', bookingId);
    if (error) {
      console.error('[Supabase] updateDBBookingStatus:', error.message);
      return { ok: false, error: `Database error while updating status: ${error.message}`, persistedTo: 'none' };
    }
    persistedTo = 'supabase';
  }
  const cached = ls('dk_bookings') || [];
  lsSave('dk_bookings', cached.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
  return { ok: true, persistedTo };
};

export const deleteDBBooking = async (bookingId) => {
  let persistedTo = 'local_only';
  if (supabase) {
    const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
    if (error) {
      console.error('[Supabase] deleteDBBooking:', error.message);
      return { ok: false, error: `Database error while deleting booking: ${error.message}`, persistedTo: 'none' };
    }
    persistedTo = 'supabase';
  }
  const cached = ls('dk_bookings') || [];
  lsSave('dk_bookings', cached.filter(b => b.id !== bookingId));
  return { ok: true, persistedTo };
};

// ─── ROOM STATES ──────────────────────────────────────────────────────────────

export const getDBRoomStates = async () => {
  if (supabase) {
    const { data, error } = await supabase.from('room_states').select('*');
    if (!error && data?.length) {
      // Convert array rows → { [roomId]: { status, bookingId } }
      return data.reduce((acc, row) => {
        const key = isNaN(row.room_id) ? row.room_id : Number(row.room_id);
        acc[key] = { status: row.status, bookingId: row.booking_id || undefined };
        return acc;
      }, {});
    }
  }
  const cached = ls('dk_room_states');
  if (cached) return cached;
  lsSave('dk_room_states', INITIAL_ROOM_STATES);
  return INITIAL_ROOM_STATES;
};

export const saveDBRoomStates = async (roomStates) => {
  lsSave('dk_room_states', roomStates);
  if (!supabase) return;
  const rows = Object.entries(roomStates).map(([roomId, state]) => ({
    room_id:    String(roomId),
    status:     state.status,
    booking_id: state.bookingId || null,
  }));
  const { error } = await supabase.from('room_states').upsert(rows, { onConflict: 'room_id' });
  if (error) console.error('[Supabase] saveDBRoomStates:', error.message);
};

// ─── GALLERY ──────────────────────────────────────────────────────────────────

export const getDBGallery = async () => {
  if (supabase) {
    const { data, error } = await supabase.from('gallery').select('*').order('id');
    if (!error && data?.length) return data;
  }
  const cached = ls('dk_gallery');
  if (cached) return cached;
  lsSave('dk_gallery', INITIAL_GALLERY);
  return INITIAL_GALLERY;
};

export const addDBGalleryPhoto = async (url) => {
  const newPhoto = { id: Date.now(), url };
  if (supabase) {
    const { data, error } = await supabase.from('gallery').insert({ url }).select().single();
    if (!error && data) {
      newPhoto.id = data.id;
    } else {
      console.error('[Supabase] addDBGalleryPhoto:', error?.message);
    }
  }
  const cached = ls('dk_gallery') || [];
  lsSave('dk_gallery', [...cached, newPhoto]);
  return newPhoto;
};

export const removeDBGalleryPhoto = async (id) => {
  if (supabase) {
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    if (error) console.error('[Supabase] removeDBGalleryPhoto:', error.message);
  }
  const cached = ls('dk_gallery') || [];
  lsSave('dk_gallery', cached.filter(item => item.id !== id));
};

export const saveDBGallery = async (gallery) => {
  lsSave('dk_gallery', gallery);
};

// ─── Legacy sync wrappers (kept for backward compat) ─────────────────────────
export const initializeDB = () => {};

// ─── CONTACT MESSAGES ──────────────────────────────────────────────────────────

export const getDBContactMessages = async () => {
  if (supabase) {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data?.length) return data;
  }
  return ls('dk_contact_messages') || [];
};

export const saveDBContactMessage = async (msgData) => {
  const newMsg = {
    ...msgData,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('contact_messages').insert(newMsg);
    if (error) {
      console.warn('[Supabase] contact_messages insert failed, falling back to localStorage:', error.message);
    }
  }

  // Fallback to localStorage
  const cached = ls('dk_contact_messages') || [];
  newMsg.id = Date.now(); // local ID
  cached.unshift(newMsg);
  lsSave('dk_contact_messages', cached);
  
  return newMsg;
};

// ─── GUEST FEEDBACKS ───────────────────────────────────────────────────────────

export const getDBFeedbacks = async () => {
  if (supabase) {
    const { data, error } = await supabase
      .from('feedbacks')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data?.length) return data;
  }
  return ls('dk_feedbacks') || [];
};

export const saveDBFeedback = async (feedbackData) => {
  const newFeedback = {
    ...feedbackData,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('feedbacks').insert(newFeedback);
    if (error) {
      console.warn('[Supabase] feedbacks insert failed, falling back to localStorage:', error.message);
    }
  }

  // Fallback to localStorage
  const cached = ls('dk_feedbacks') || [];
  cached.unshift(newFeedback);
  lsSave('dk_feedbacks', cached);
  
  return newFeedback;
};

// ─── STATUTORY & TAX SETTINGS (Admin-configured, never invented) ─────────────

export const getDBStatutorySettings = () => {
  const saved = ls('dk_statutory_settings');
  return { ...DEFAULT_STATUTORY_SETTINGS, ...(saved || {}) };
};

export const saveDBStatutorySettings = (settings) => {
  const merged = { ...DEFAULT_STATUTORY_SETTINGS, ...(settings || {}) };
  lsSave('dk_statutory_settings', merged);
  return merged;
};

export const getDBTaxSettings = () => {
  const saved = ls('dk_tax_settings');
  return { ...DEFAULT_TAX_SETTINGS, ...(saved || {}) };
};

export const saveDBTaxSettings = (settings) => {
  const merged = { ...DEFAULT_TAX_SETTINGS, ...(settings || {}) };
  lsSave('dk_tax_settings', merged);
  return merged;
};

// ─── INVOICES (Immutable snapshots, unique sequential numbering) ─────────────

export const getDBInvoices = () => {
  const saved = ls('dk_invoices');
  return Array.isArray(saved) ? saved : [];
};

export const saveDBInvoices = (invoices) => {
  lsSave('dk_invoices', Array.isArray(invoices) ? invoices : []);
};

// ─── AUDIT TRAIL ──────────────────────────────────────────────────────────────

export const getDBAuditLogs = () => {
  const saved = ls('dk_audit_logs');
  return Array.isArray(saved) ? saved : [];
};

export const saveDBAuditLogs = (logs) => {
  lsSave('dk_audit_logs', Array.isArray(logs) ? logs : []);
};

export const appendDBAuditLog = (entry) => {
  const current = getDBAuditLogs();
  const updated = [entry, ...current].slice(0, 1000);
  lsSave('dk_audit_logs', updated);
  return updated;
};

export const getLocalBookingsSnapshot = () => {
  const cached = ls('dk_bookings');
  return Array.isArray(cached) ? cached : [];
};

export const saveLocalBookingPatch = (bookingId, patch) => {
  const cached = getLocalBookingsSnapshot();
  const updated = cached.map((b) => (b.id === bookingId ? { ...b, ...patch } : b));
  lsSave('dk_bookings', updated);
  return updated;
};
