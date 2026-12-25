import { format, addDays, subDays } from 'date-fns';
import type { StoreData } from '@/types';
import {
  computeInvoiceTotals,
  computeProposalTotals,
  computePurchaseOrderTotals,
  computeRecipeCostPerServing,
  deriveIngredientStatus,
  deriveInvoiceStatus,
} from '@/utils/calculations';

export const SCHEMA_VERSION = 1;

function isoDate(offsetDays: number): string {
  return format(addDays(new Date(), offsetDays), 'yyyy-MM-dd');
}

function isoDateTime(offsetDays: number, time = '10:00'): string {
  return `${isoDate(offsetDays)}T${time}:00`;
}

function ts(offsetDays: number): string {
  return addDays(new Date(), offsetDays).toISOString();
}

export function createSeedData(): StoreData {
  const branches: StoreData['branches'] = [
    {
      id: 'br-chn',
      name: 'Chennai — Anna Nagar Kitchen',
      city: 'Chennai',
      address: '42, 2nd Avenue, Anna Nagar East, Chennai 600102',
      phone: '+91 44 2621 4010',
      active: true,
    },
    {
      id: 'br-cbe',
      name: 'Coimbatore — RS Puram Hub',
      city: 'Coimbatore',
      address: '18, DB Road, RS Puram, Coimbatore 641002',
      phone: '+91 422 254 8820',
      active: true,
    },
    {
      id: 'br-mdu',
      name: 'Madurai — KK Nagar Commissary',
      city: 'Madurai',
      address: '7, Lake View Road, KK Nagar, Madurai 625020',
      phone: '+91 452 258 3104',
      active: true,
    },
  ];

  const staff: StoreData['staff'] = [
    { id: 'st-1', name: 'Aravind Sundaram', role: 'owner', title: 'Managing Director', phone: '+91 98401 11001', branchId: 'br-chn', active: true },
    { id: 'st-2', name: 'Priya Venkatesh', role: 'coordinator', title: 'Senior Event Coordinator', phone: '+91 98401 11002', branchId: 'br-chn', active: true },
    { id: 'st-3', name: 'Karthik Natarajan', role: 'chef', title: 'Executive Chef', phone: '+91 98401 11003', branchId: 'br-chn', active: true },
    { id: 'st-4', name: 'Meenakshi Iyer', role: 'purchasing', title: 'Procurement Lead', phone: '+91 98401 11004', branchId: 'br-chn', active: true },
    { id: 'st-5', name: 'Senthil Kumar', role: 'billing', title: 'Accounts & Billing Executive', phone: '+91 98401 11005', branchId: 'br-chn', active: true },
    { id: 'st-6', name: 'Divya Bharathi', role: 'coordinator', title: 'Coimbatore Event Lead', phone: '+91 98422 22006', branchId: 'br-cbe', active: true },
    { id: 'st-7', name: 'Muruganandam P.', role: 'chef', title: 'Sous Chef — South Indian', phone: '+91 98452 33007', branchId: 'br-mdu', active: true },
  ];

  const suppliers: StoreData['suppliers'] = [
    { id: 'sup-1', name: 'Cauvery Delta Rice Mills', contactPerson: 'Raghavan V.', phone: '+91 94431 55101', email: 'orders@cauverymills.example', city: 'Thanjavur', specialty: 'Seeraga Samba, Ponni & Basmati Rice' },
    { id: 'sup-2', name: 'Kongu Fresh Dairy Co-op', contactPerson: 'Lakshmi S.', phone: '+91 94432 55102', email: 'supply@kongudairy.example', city: 'Erode', specialty: 'Pure Cow Ghee, Paneer, Curd & Milk' },
    { id: 'sup-3', name: 'Karaikudi Spice Guild', contactPerson: 'Subramanian K.', phone: '+91 94433 55103', email: 'sales@karaikudispice.example', city: 'Karaikudi', specialty: 'Whole Spices, Chettinad Masala & Cashews' },
    { id: 'sup-4', name: 'Koyambedu Greens Wholesale', contactPerson: 'Anbu Selvan', phone: '+91 94434 55104', email: 'dispatch@koyambedugreens.example', city: 'Chennai', specialty: 'Seasonal Vegetables, Herbs & Banana Leaves' },
    { id: 'sup-5', name: 'Marina Eco Pack Supplies', contactPerson: 'Kavitha R.', phone: '+91 94435 55105', email: 'b2b@marinaecopack.example', city: 'Chennai', specialty: 'Areca Plates, Foil Boxes & Insulated Containers' },
    { id: 'sup-6', name: 'Southern Cold Chain Poultry', contactPerson: 'Joseph M.', phone: '+91 94436 55106', email: 'coldchain@southernpoultry.example', city: 'Coimbatore', specialty: 'Fresh Dressed Poultry & Seafood' },
  ];

  const clients: StoreData['clients'] = [
    { id: 'cl-1', refId: 'CLT-26-0001', name: 'Ramesh & Shanthi Krishnan', phone: '+91 98400 41001', email: 'ramesh.krishnan@example.in', city: 'Chennai', address: '14, Boat Club Road, RA Puram, Chennai', clientType: 'Wedding / Family', createdAt: ts(-45), updatedAt: ts(-2) },
    { id: 'cl-2', refId: 'CLT-26-0002', name: 'Zentrik Tech Solutions', company: 'Zentrik Tech Solutions Pvt Ltd', phone: '+91 44 4012 9000', email: 'events@zentriktech.example', city: 'Chennai', address: 'Ascendas IT Park, Taramani, Chennai', clientType: 'Corporate', createdAt: ts(-40), updatedAt: ts(-5) },
    { id: 'cl-3', refId: 'CLT-26-0003', name: 'Dr. Balakrishnan Family', phone: '+91 98422 62003', email: 'bala.family@example.in', city: 'Coimbatore', address: '9, Race Course Road, Coimbatore', clientType: 'Wedding / Family', createdAt: ts(-36), updatedAt: ts(-1) },
    { id: 'cl-4', refId: 'CLT-26-0004', name: 'Meenakshi Engineering College', company: 'MEC Trust', phone: '+91 452 246 7700', email: 'dean.office@mec-demo.example', city: 'Madurai', address: 'NH-44 Bypass, Madurai', clientType: 'Institutional', createdAt: ts(-30), updatedAt: ts(-4) },
    { id: 'cl-5', refId: 'CLT-26-0005', name: 'Suresh Narayanan', phone: '+91 98402 53005', email: 'suresh.n@example.in', city: 'Chennai', address: '22, Besant Nagar 4th Main Road, Chennai', clientType: 'Social', createdAt: ts(-28), updatedAt: ts(-3) },
    { id: 'cl-6', refId: 'CLT-26-0006', name: 'Kaveri Textiles Group', company: 'Kaveri Textiles Ltd', phone: '+91 422 230 4411', email: 'hr@kaveritextiles.example', city: 'Coimbatore', address: 'Avinashi Road, Peelamedu, Coimbatore', clientType: 'Corporate', createdAt: ts(-24), updatedAt: ts(-6) },
    { id: 'cl-7', refId: 'CLT-26-0007', name: 'Padma & Venkatesh Iyer', phone: '+91 98408 74007', email: 'padma.iyer@example.in', city: 'Chennai', address: '31, Mylapore Luz Church Road, Chennai', clientType: 'Wedding / Family', createdAt: ts(-20), updatedAt: ts(-1) },
    { id: 'cl-8', refId: 'CLT-26-0008', name: 'Nandhini Cultural Trust', company: 'Nandhini Arts Foundation', phone: '+91 44 2499 8822', email: 'trust@nandhinicultural.example', city: 'Chennai', address: '8, TTK Road, Alwarpet, Chennai', clientType: 'Institutional', createdAt: ts(-18), updatedAt: ts(-2) },
    { id: 'cl-9', refId: 'CLT-26-0009', name: 'Vijayalakshmi & Mohan', phone: '+91 98452 89009', email: 'viji.mohan@example.in', city: 'Madurai', address: '54, Anna Nagar Main, Madurai', clientType: 'Wedding / Family', createdAt: ts(-15), updatedAt: ts(-1) },
    { id: 'cl-10', refId: 'CLT-26-0010', name: 'FinEdge Advisory LLP', company: 'FinEdge Advisory', phone: '+91 44 2815 3399', email: 'admin@finedge.example', city: 'Chennai', address: 'Nungambakkam High Road, Chennai', clientType: 'Corporate', createdAt: ts(-12), updatedAt: ts(-1) },
  ];

  const events: StoreData['events'] = [
    {
      id: 'ev-1',
      refId: 'EVT-26-0001',
      clientId: 'cl-1',
      clientName: 'Ramesh & Shanthi Krishnan',
      title: 'Krishnan–Lakshmi Muhurtham & Feast',
      eventDate: isoDate(2),
      startTime: '07:00',
      endTime: '15:00',
      venue: 'Sri Vari Venkatachalapathy Mahal',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 480,
      initialGuestCount: 420,
      guestRevisions: [
        { id: 'gr-1', date: isoDate(-5), previousCount: 420, newCount: 450, reason: 'Additional relatives confirmed from Trichy', updatedBy: 'Priya Venkatesh' },
        { id: 'gr-2', date: isoDate(-1), previousCount: 450, newCount: 480, reason: 'Final RSVP update before cooking', updatedBy: 'Priya Venkatesh' },
      ],
      mealSlots: ['Breakfast', 'Lunch'],
      dietaryRequests: 'Pure vegetarian; separate Jain counter (no onion/garlic) for 45 guests. Record-only allergy note: 3 guests reported peanut sensitivity.',
      eventType: 'Wedding',
      coordinatorId: 'st-2',
      status: 'In Prep',
      createdAt: ts(-35),
      updatedAt: ts(-1),
    },
    {
      id: 'ev-2',
      refId: 'EVT-26-0002',
      clientId: 'cl-2',
      clientName: 'Zentrik Tech Solutions',
      title: 'Annual Engineering Summit Luncheon',
      eventDate: isoDate(4),
      startTime: '11:30',
      endTime: '17:00',
      venue: 'ITC Grand Chola — Annex Hall B',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 260,
      initialGuestCount: 260,
      guestRevisions: [],
      mealSlots: ['Lunch', 'High Tea'],
      dietaryRequests: '60% veg, 40% non-veg; low-sugar dessert tray requested for leadership table.',
      eventType: 'Conference',
      coordinatorId: 'st-2',
      status: 'Confirmed',
      createdAt: ts(-28),
      updatedAt: ts(-2),
    },
    {
      id: 'ev-3',
      refId: 'EVT-26-0003',
      clientId: 'cl-3',
      clientName: 'Dr. Balakrishnan Family',
      title: 'Balakrishnan Silver Jubilee Reception',
      eventDate: isoDate(7),
      startTime: '18:30',
      endTime: '22:30',
      venue: 'Jenneys Residency Lawn',
      city: 'Coimbatore',
      branchId: 'br-cbe',
      guestCount: 350,
      initialGuestCount: 320,
      guestRevisions: [
        { id: 'gr-3', date: isoDate(-3), previousCount: 320, newCount: 350, reason: 'Added hospital department invitees', updatedBy: 'Divya Bharathi' },
      ],
      mealSlots: ['Dinner'],
      dietaryRequests: 'Live Kongunadu dosa counter and diabetic-friendly payasam option.',
      eventType: 'Reception',
      coordinatorId: 'st-6',
      status: 'Confirmed',
      createdAt: ts(-22),
      updatedAt: ts(-3),
    },
    {
      id: 'ev-4',
      refId: 'EVT-26-0004',
      clientId: 'cl-4',
      clientName: 'Meenakshi Engineering College',
      title: 'Convocation Day Faculty & Guest Lunch',
      eventDate: isoDate(11),
      startTime: '12:00',
      endTime: '15:30',
      venue: 'MEC Auditorium Dining Pavilion',
      city: 'Madurai',
      branchId: 'br-mdu',
      guestCount: 520,
      initialGuestCount: 500,
      guestRevisions: [
        { id: 'gr-4', date: isoDate(-2), previousCount: 500, newCount: 520, reason: 'Extra VIP alumni seating', updatedBy: 'Priya Venkatesh' },
      ],
      mealSlots: ['Lunch'],
      dietaryRequests: 'Traditional banana leaf sadya service; strictly vegetarian.',
      eventType: 'Conference',
      coordinatorId: 'st-2',
      status: 'Quoted',
      createdAt: ts(-16),
      updatedAt: ts(-2),
    },
    {
      id: 'ev-5',
      refId: 'EVT-26-0005',
      clientId: 'cl-5',
      clientName: 'Suresh Narayanan',
      title: 'Besant Nagar Villa Housewarming',
      eventDate: isoDate(15),
      startTime: '06:30',
      endTime: '14:00',
      venue: 'Narayanan Residence, Besant Nagar',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 140,
      initialGuestCount: 140,
      guestRevisions: [],
      mealSlots: ['Morning Tiffin', 'Lunch'],
      dietaryRequests: 'Filter coffee brass davara counter required from 6:30 AM.',
      eventType: 'Housewarming',
      coordinatorId: 'st-2',
      status: 'Quoted',
      createdAt: ts(-12),
      updatedAt: ts(-1),
    },
    {
      id: 'ev-6',
      refId: 'EVT-26-0006',
      clientId: 'cl-6',
      clientName: 'Kaveri Textiles Group',
      title: 'Year-End Townhall Dinner',
      eventDate: isoDate(19),
      startTime: '19:00',
      endTime: '22:00',
      venue: 'Le Meridien Ballroom',
      city: 'Coimbatore',
      branchId: 'br-cbe',
      guestCount: 220,
      initialGuestCount: 220,
      guestRevisions: [],
      mealSlots: ['Dinner'],
      dietaryRequests: 'Mix of Chettinad non-veg and South Indian veg buffet.',
      eventType: 'Corporate',
      coordinatorId: 'st-6',
      status: 'Inquiry',
      createdAt: ts(-5),
      updatedAt: ts(-1),
    },
    {
      id: 'ev-7',
      refId: 'EVT-26-0007',
      clientId: 'cl-7',
      clientName: 'Padma & Venkatesh Iyer',
      title: 'Margazhi Family Sangeeth & Dinner',
      eventDate: isoDate(-6),
      startTime: '18:00',
      endTime: '22:00',
      venue: 'Narada Gana Sabha Mini Hall',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 190,
      initialGuestCount: 180,
      guestRevisions: [
        { id: 'gr-5', date: isoDate(-10), previousCount: 180, newCount: 190, reason: 'Ten visiting musicians added', updatedBy: 'Priya Venkatesh' },
      ],
      mealSlots: ['High Tea', 'Dinner'],
      dietaryRequests: 'No mushroom, mild spice level preferred for elders.',
      eventType: 'Festival',
      coordinatorId: 'st-2',
      status: 'Completed',
      createdAt: ts(-38),
      updatedAt: ts(-5),
    },
    {
      id: 'ev-8',
      refId: 'EVT-26-0008',
      clientId: 'cl-8',
      clientName: 'Nandhini Cultural Trust',
      title: 'December Music Season Patron Lunch',
      eventDate: isoDate(-2),
      startTime: '12:30',
      endTime: '15:00',
      venue: 'Alwarpet Cultural Pavilion',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 310,
      initialGuestCount: 300,
      guestRevisions: [
        { id: 'gr-6', date: isoDate(-4), previousCount: 300, newCount: 310, reason: 'Sponsor guests confirmed', updatedBy: 'Priya Venkatesh' },
      ],
      mealSlots: ['Lunch'],
      dietaryRequests: 'Traditional leaf meal with Elaneer Payasam.',
      eventType: 'Festival',
      coordinatorId: 'st-2',
      status: 'Delivered',
      createdAt: ts(-26),
      updatedAt: ts(-2),
    },
    {
      id: 'ev-9',
      refId: 'EVT-26-0009',
      clientId: 'cl-9',
      clientName: 'Vijayalakshmi & Mohan',
      title: 'Engagement Luncheon',
      eventDate: isoDate(-14),
      startTime: '11:00',
      endTime: '15:00',
      venue: 'Heritage Madurai Courtyard',
      city: 'Madurai',
      branchId: 'br-mdu',
      guestCount: 240,
      initialGuestCount: 240,
      guestRevisions: [],
      mealSlots: ['Lunch'],
      dietaryRequests: 'Madurai style veg & mutton biryani separate sections.',
      eventType: 'Wedding',
      coordinatorId: 'st-2',
      status: 'Completed',
      createdAt: ts(-42),
      updatedAt: ts(-12),
    },
    {
      id: 'ev-10',
      refId: 'EVT-26-0010',
      clientId: 'cl-10',
      clientName: 'FinEdge Advisory LLP',
      title: 'Q4 Board Retreat Brunch',
      eventDate: isoDate(9),
      startTime: '10:00',
      endTime: '13:00',
      venue: 'FinEdge Executive Lounge',
      city: 'Chennai',
      branchId: 'br-chn',
      guestCount: 45,
      initialGuestCount: 55,
      guestRevisions: [],
      mealSlots: ['Breakfast'],
      dietaryRequests: 'Cancelled due to board travel rescheduling.',
      eventType: 'Corporate',
      coordinatorId: 'st-2',
      status: 'Cancelled',
      createdAt: ts(-15),
      updatedAt: ts(-4),
    },
  ];

  // Ingredients (16 batches across categories & statuses)
  const rawIngredients: Array<Omit<StoreData['ingredients'][number], 'status'>> = [
    { id: 'ing-1', refId: 'ING-26-0001', name: 'Seeraga Samba Rice', category: 'Grains & Pulses', unit: 'kg', batchCode: 'SSR-1226-A', expiryDate: isoDate(120), onHandQty: 140, reservedQty: 85, reorderLevel: 40, unitCost: 118, supplierId: 'sup-1', branchId: 'br-chn', storageLocation: 'Dry Store Rack A1', createdAt: ts(-20), updatedAt: ts(-1) },
    { id: 'ing-2', refId: 'ING-26-0002', name: 'Ponni Raw Rice', category: 'Grains & Pulses', unit: 'kg', batchCode: 'PNR-1226-B', expiryDate: isoDate(150), onHandQty: 260, reservedQty: 110, reorderLevel: 60, unitCost: 68, supplierId: 'sup-1', branchId: 'br-chn', storageLocation: 'Dry Store Rack A2', createdAt: ts(-18), updatedAt: ts(-2) },
    { id: 'ing-3', refId: 'ING-26-0003', name: 'Pure Cow Ghee', category: 'Dairy & Ghee', unit: 'L', batchCode: 'PCG-1226-04', expiryDate: isoDate(45), onHandQty: 24, reservedQty: 18, reorderLevel: 10, unitCost: 640, supplierId: 'sup-2', branchId: 'br-chn', storageLocation: 'Cool Pantry B1', createdAt: ts(-14), updatedAt: ts(-1) },
    { id: 'ing-4', refId: 'ING-26-0004', name: 'Fresh Malai Paneer', category: 'Dairy & Ghee', unit: 'kg', batchCode: 'FMP-1226-19', expiryDate: isoDate(3), onHandQty: 18, reservedQty: 14, reorderLevel: 8, unitCost: 390, supplierId: 'sup-2', branchId: 'br-chn', storageLocation: 'Chiller Unit C1', createdAt: ts(-4), updatedAt: ts(-1) },
    { id: 'ing-5', refId: 'ING-26-0005', name: 'Toor Dal (Grade A)', category: 'Grains & Pulses', unit: 'kg', batchCode: 'TDL-1126-C', expiryDate: isoDate(90), onHandQty: 32, reservedQty: 24, reorderLevel: 20, unitCost: 155, supplierId: 'sup-1', branchId: 'br-chn', storageLocation: 'Dry Store Rack A3', createdAt: ts(-25), updatedAt: ts(-3) },
    { id: 'ing-6', refId: 'ING-26-0006', name: 'Cashew Nuts (W320)', category: 'Spices & Masala', unit: 'kg', batchCode: 'CSH-1226-02', expiryDate: isoDate(70), onHandQty: 7.5, reservedQty: 6, reorderLevel: 5, unitCost: 820, supplierId: 'sup-3', branchId: 'br-chn', storageLocation: 'Locked Spice Cabinet', createdAt: ts(-12), updatedAt: ts(-1) },
    { id: 'ing-7', refId: 'ING-26-0007', name: 'Chettinad Masala Blend', category: 'Spices & Masala', unit: 'kg', batchCode: 'CMB-1226-07', expiryDate: isoDate(55), onHandQty: 16, reservedQty: 8, reorderLevel: 5, unitCost: 480, supplierId: 'sup-3', branchId: 'br-chn', storageLocation: 'Spice Shelf S2', createdAt: ts(-10), updatedAt: ts(-2) },
    { id: 'ing-8', refId: 'ING-26-0008', name: 'Tender Coconut Water Base', category: 'Beverages', unit: 'L', batchCode: 'TCW-1226-01', expiryDate: isoDate(5), onHandQty: 42, reservedQty: 30, reorderLevel: 15, unitCost: 95, supplierId: 'sup-4', branchId: 'br-chn', storageLocation: 'Chiller Unit C2', createdAt: ts(-3), updatedAt: ts(-1) },
    { id: 'ing-9', refId: 'ING-26-0009', name: 'Fresh Banana Leaves (Bundles)', category: 'Packaging & Disposables', unit: 'pcs', batchCode: 'BNL-1226-22', expiryDate: isoDate(2), onHandQty: 650, reservedQty: 480, reorderLevel: 150, unitCost: 9, supplierId: 'sup-4', branchId: 'br-chn', storageLocation: 'Cold Produce Crate', createdAt: ts(-1), updatedAt: ts(0) },
    { id: 'ing-10', refId: 'ING-26-0010', name: 'Mixed Seasonal Vegetables', category: 'Produce', unit: 'kg', batchCode: 'MSV-1226-24', expiryDate: isoDate(4), onHandQty: 95, reservedQty: 70, reorderLevel: 30, unitCost: 58, supplierId: 'sup-4', branchId: 'br-chn', storageLocation: 'Cold Produce Room', createdAt: ts(-2), updatedAt: ts(0) },
    { id: 'ing-11', refId: 'ING-26-0011', name: 'Filter Coffee Decoction Powder', category: 'Beverages', unit: 'kg', batchCode: 'FCD-1226-08', expiryDate: isoDate(85), onHandQty: 14, reservedQty: 7, reorderLevel: 6, unitCost: 560, supplierId: 'sup-3', branchId: 'br-chn', storageLocation: 'Dry Beverage Shelf', createdAt: ts(-15), updatedAt: ts(-2) },
    { id: 'ing-12', refId: 'ING-26-0012', name: 'Dressed Chicken (Boneless)', category: 'Meat & Seafood', unit: 'kg', batchCode: 'DCB-1226-11', expiryDate: isoDate(2), onHandQty: 28, reservedQty: 22, reorderLevel: 12, unitCost: 290, supplierId: 'sup-6', branchId: 'br-cbe', storageLocation: 'Deep Freezer F1', createdAt: ts(-2), updatedAt: ts(0) },
    { id: 'ing-13', refId: 'ING-26-0013', name: 'Cold-Pressed Gingelly Oil', category: 'Oils & Condiments', unit: 'L', batchCode: 'CGO-1126-05', expiryDate: isoDate(110), onHandQty: 35, reservedQty: 12, reorderLevel: 15, unitCost: 340, supplierId: 'sup-3', branchId: 'br-chn', storageLocation: 'Oil Drum Bay', createdAt: ts(-22), updatedAt: ts(-3) },
    { id: 'ing-14', refId: 'ING-26-0014', name: 'Thick Curd (Tub)', category: 'Dairy & Ghee', unit: 'L', batchCode: 'CRD-1226-02', expiryDate: isoDate(-2), onHandQty: 12, reservedQty: 0, reorderLevel: 10, unitCost: 72, supplierId: 'sup-2', branchId: 'br-mdu', storageLocation: 'Chiller Unit M1', createdAt: ts(-7), updatedAt: ts(-1) },
    { id: 'ing-15', refId: 'ING-26-0015', name: 'Areca Leaf 10" Plates', category: 'Packaging & Disposables', unit: 'pack', batchCode: 'ARC-1226-09', expiryDate: isoDate(300), onHandQty: 18, reservedQty: 12, reorderLevel: 15, unitCost: 240, supplierId: 'sup-5', branchId: 'br-chn', storageLocation: 'Packaging Loft P1', createdAt: ts(-30), updatedAt: ts(-2) },
    { id: 'ing-16', refId: 'ING-26-0016', name: 'Jaggery Powder (Organic)', category: 'Oils & Condiments', unit: 'kg', batchCode: 'JGP-1226-03', expiryDate: isoDate(140), onHandQty: 22, reservedQty: 14, reorderLevel: 10, unitCost: 110, supplierId: 'sup-3', branchId: 'br-chn', storageLocation: 'Dry Store Rack B2', createdAt: ts(-16), updatedAt: ts(-3) },
  ];

  const ingredients: StoreData['ingredients'] = rawIngredients.map((item) => ({
    ...item,
    status: deriveIngredientStatus(item, 7),
  }));

  const makeDish = (
    id: string,
    refId: string,
    name: string,
    category: StoreData['dishes'][number]['category'],
    cuisine: StoreData['dishes'][number]['cuisine'],
    vegType: StoreData['dishes'][number]['vegType'],
    baseServings: number,
    sellingPricePerServing: number,
    prepMinutes: number,
    allergenNote: string,
    lines: StoreData['dishes'][number]['ingredients'],
    instructions: string,
    status: StoreData['dishes'][number]['status'] = 'Active'
  ): StoreData['dishes'][number] => ({
    id,
    refId,
    name,
    category,
    cuisine,
    vegType,
    baseServings,
    ingredients: lines,
    allergenNote,
    prepMinutes,
    sellingPricePerServing,
    costPerServing: computeRecipeCostPerServing(lines, baseServings),
    instructions,
    status,
    createdAt: ts(-40),
    updatedAt: ts(-3),
  });

  const dishes: StoreData['dishes'] = [
    makeDish(
      'dsh-1', 'REC-26-0001', 'Kumbakonam Degree Filter Coffee', 'Welcome Drink', 'Bakery & Beverages', 'Veg', 100, 45, 35,
      'Contains dairy (milk). Record-only note; no allergen-free guarantee.',
      [
        { ingredientId: 'ing-11', ingredientName: 'Filter Coffee Decoction Powder', quantityPerBatch: 1.5, unit: 'kg', unitCost: 560 },
        { ingredientId: 'ing-16', ingredientName: 'Jaggery Powder (Organic)', quantityPerBatch: 2, unit: 'kg', unitCost: 110 },
      ],
      'Brew strong decoction in brass percolator. Blend with boiled milk and froth to height before serving.'
    ),
    makeDish(
      'dsh-2', 'REC-26-0002', 'Nannari & Tender Coconut Cooler', 'Welcome Drink', 'South Indian Veg', 'Veg', 100, 55, 20,
      'No major declared allergens in base recipe. Verify garnish manually.',
      [
        { ingredientId: 'ing-8', ingredientName: 'Tender Coconut Water Base', quantityPerBatch: 15, unit: 'L', unitCost: 95 },
        { ingredientId: 'ing-16', ingredientName: 'Jaggery Powder (Organic)', quantityPerBatch: 1.5, unit: 'kg', unitCost: 110 },
      ],
      'Chill tender coconut base to 6°C. Whisk with lime and serve in glass tumblers.'
    ),
    makeDish(
      'dsh-3', 'REC-26-0003', 'Ghee Podi Mini Idli', 'Starter', 'South Indian Veg', 'Veg', 100, 65, 50,
      'Contains dairy (ghee) and traces of sesame oil. Record-only note.',
      [
        { ingredientId: 'ing-2', ingredientName: 'Ponni Raw Rice', quantityPerBatch: 5, unit: 'kg', unitCost: 68 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 1.5, unit: 'L', unitCost: 640 },
        { ingredientId: 'ing-13', ingredientName: 'Cold-Pressed Gingelly Oil', quantityPerBatch: 0.8, unit: 'L', unitCost: 340 },
      ],
      'Steam button idlis, toss hot in warmed cow ghee, gingelly oil and house idli podi.'
    ),
    makeDish(
      'dsh-4', 'REC-26-0004', 'Chettinad Chicken Pepper Fry', 'Starter', 'Chettinad', 'Non-Veg', 100, 145, 65,
      'Prepared in shared spice kitchen; record-only note.',
      [
        { ingredientId: 'ing-12', ingredientName: 'Dressed Chicken (Boneless)', quantityPerBatch: 14, unit: 'kg', unitCost: 290 },
        { ingredientId: 'ing-7', ingredientName: 'Chettinad Masala Blend', quantityPerBatch: 1.2, unit: 'kg', unitCost: 480 },
        { ingredientId: 'ing-13', ingredientName: 'Cold-Pressed Gingelly Oil', quantityPerBatch: 1, unit: 'L', unitCost: 340 },
      ],
      'Marinate chicken, sear on high heat with cracked peppercorn, shallots and Chettinad spice blend.'
    ),
    makeDish(
      'dsh-5', 'REC-26-0005', 'Paneer Pepper Roast', 'Starter', 'South Indian Veg', 'Veg', 100, 120, 45,
      'Contains dairy (paneer & ghee). Record-only note.',
      [
        { ingredientId: 'ing-4', ingredientName: 'Fresh Malai Paneer', quantityPerBatch: 9, unit: 'kg', unitCost: 390 },
        { ingredientId: 'ing-7', ingredientName: 'Chettinad Masala Blend', quantityPerBatch: 0.8, unit: 'kg', unitCost: 480 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 0.6, unit: 'L', unitCost: 640 },
      ],
      'Cube fresh paneer, glaze with ghee, crushed Tellicherry pepper and curry leaves.'
    ),
    makeDish(
      'dsh-6', 'REC-26-0006', 'Seeraga Samba Veg Biryani', 'Bread / Rice', 'South Indian Veg', 'Veg', 100, 130, 80,
      'Contains dairy (ghee) and tree nuts (cashew). Record-only note.',
      [
        { ingredientId: 'ing-1', ingredientName: 'Seeraga Samba Rice', quantityPerBatch: 12, unit: 'kg', unitCost: 118 },
        { ingredientId: 'ing-10', ingredientName: 'Mixed Seasonal Vegetables', quantityPerBatch: 10, unit: 'kg', unitCost: 58 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 1.8, unit: 'L', unitCost: 640 },
        { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantityPerBatch: 0.8, unit: 'kg', unitCost: 820 },
      ],
      'Dum cook soaked seeraga samba rice with mint, caramelized shallots and roasted cashews.'
    ),
    makeDish(
      'dsh-7', 'REC-26-0007', 'Dindigul Chicken Dum Biryani', 'Bread / Rice', 'South Indian Non-Veg', 'Non-Veg', 100, 195, 95,
      'Contains dairy (ghee/curd). Record-only note.',
      [
        { ingredientId: 'ing-1', ingredientName: 'Seeraga Samba Rice', quantityPerBatch: 12, unit: 'kg', unitCost: 118 },
        { ingredientId: 'ing-12', ingredientName: 'Dressed Chicken (Boneless)', quantityPerBatch: 15, unit: 'kg', unitCost: 290 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 1.6, unit: 'L', unitCost: 640 },
        { ingredientId: 'ing-7', ingredientName: 'Chettinad Masala Blend', quantityPerBatch: 1, unit: 'kg', unitCost: 480 },
      ],
      'Seal handi with dough and slow dum for 35 minutes; rest 15 minutes before opening.'
    ),
    makeDish(
      'dsh-8', 'REC-26-0008', 'Arachuvitta Sambar & Sadham', 'Main Course', 'South Indian Veg', 'Veg', 100, 85, 60,
      'Contains legumes (toor dal) and ghee tempering. Record-only note.',
      [
        { ingredientId: 'ing-2', ingredientName: 'Ponni Raw Rice', quantityPerBatch: 10, unit: 'kg', unitCost: 68 },
        { ingredientId: 'ing-5', ingredientName: 'Toor Dal (Grade A)', quantityPerBatch: 4.5, unit: 'kg', unitCost: 155 },
        { ingredientId: 'ing-10', ingredientName: 'Mixed Seasonal Vegetables', quantityPerBatch: 9, unit: 'kg', unitCost: 58 },
        { ingredientId: 'ing-13', ingredientName: 'Cold-Pressed Gingelly Oil', quantityPerBatch: 0.7, unit: 'L', unitCost: 340 },
      ],
      'Freshly roast coriander seeds, red chillies and coconut; simmer with soft toor dal and drumstick.'
    ),
    makeDish(
      'dsh-9', 'REC-26-0009', 'Vegetable Kurma & Parotta', 'Main Course', 'South Indian Veg', 'Veg', 100, 110, 75,
      'Contains gluten (maida parotta), cashews and dairy. Record-only note.',
      [
        { ingredientId: 'ing-10', ingredientName: 'Mixed Seasonal Vegetables', quantityPerBatch: 11, unit: 'kg', unitCost: 58 },
        { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantityPerBatch: 1, unit: 'kg', unitCost: 820 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 0.8, unit: 'L', unitCost: 640 },
      ],
      'Simmer mixed vegetables in coconut-cashew paste; pair with flaky griddle parottas.'
    ),
    makeDish(
      'dsh-10', 'REC-26-0010', 'Elaneer Payasam', 'Dessert', 'South Indian Veg', 'Veg', 100, 80, 40,
      'Contains dairy (milk) and tree nuts (cashew garnish). Record-only note.',
      [
        { ingredientId: 'ing-8', ingredientName: 'Tender Coconut Water Base', quantityPerBatch: 12, unit: 'L', unitCost: 95 },
        { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantityPerBatch: 0.6, unit: 'kg', unitCost: 820 },
        { ingredientId: 'ing-16', ingredientName: 'Jaggery Powder (Organic)', quantityPerBatch: 2.5, unit: 'kg', unitCost: 110 },
      ],
      'Fold chilled tender coconut pulp into reduced sweet milk base; garnish with toasted cashews.'
    ),
    makeDish(
      'dsh-11', 'REC-26-0011', 'Madurai Jigarthanda Station', 'Live Counter', 'Bakery & Beverages', 'Veg', 100, 90, 50,
      'Contains dairy (milk, ice cream). Record-only note.',
      [
        { ingredientId: 'ing-16', ingredientName: 'Jaggery Powder (Organic)', quantityPerBatch: 3, unit: 'kg', unitCost: 110 },
        { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantityPerBatch: 0.5, unit: 'kg', unitCost: 820 },
      ],
      'Assemble chilled badam pisin, nannari syrup, reduced milk rabri and house basundi scoop live.'
    ),
    makeDish(
      'dsh-12', 'REC-26-0012', 'Kongu Live Ghee Roast Dosa', 'Live Counter', 'South Indian Veg', 'Veg', 100, 95, 45,
      'Contains dairy (ghee) and lentils. Record-only note.',
      [
        { ingredientId: 'ing-2', ingredientName: 'Ponni Raw Rice', quantityPerBatch: 7, unit: 'kg', unitCost: 68 },
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 2, unit: 'L', unitCost: 640 },
      ],
      'Crisp fermented batter live on cast-iron tawa; finish generously with clarified cow ghee.'
    ),
    makeDish(
      'dsh-13', 'REC-26-0013', 'Banana Leaf Sadya Accompaniment Trio', 'Side & Accompaniment', 'South Indian Veg', 'Veg', 100, 75, 55,
      'Contains mustard/sesame tempering. Served on natural banana leaf.',
      [
        { ingredientId: 'ing-9', ingredientName: 'Fresh Banana Leaves (Bundles)', quantityPerBatch: 105, unit: 'pcs', unitCost: 9 },
        { ingredientId: 'ing-10', ingredientName: 'Mixed Seasonal Vegetables', quantityPerBatch: 8, unit: 'kg', unitCost: 58 },
        { ingredientId: 'ing-13', ingredientName: 'Cold-Pressed Gingelly Oil', quantityPerBatch: 0.6, unit: 'L', unitCost: 340 },
      ],
      'Prepare Aviyal, Beans Poriyal and Cabbage Thoran fresh and hold warm in insulated trays.'
    ),
    makeDish(
      'dsh-14', 'REC-26-0014', 'Seasonal Mango Kesari', 'Dessert', 'South Indian Veg', 'Veg', 100, 60, 30,
      'Contains gluten (semolina), dairy (ghee) and cashews. Record-only note.',
      [
        { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantityPerBatch: 1.5, unit: 'L', unitCost: 640 },
        { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantityPerBatch: 0.7, unit: 'kg', unitCost: 820 },
        { ingredientId: 'ing-16', ingredientName: 'Jaggery Powder (Organic)', quantityPerBatch: 2.2, unit: 'kg', unitCost: 110 },
      ],
      'Roast rava in ghee, fold saffron milk and mango pulp until glossy.',
      'Seasonal'
    ),
  ];

  const makeProposal = (
    id: string,
    refId: string,
    eventId: string,
    eventTitle: string,
    mealSlot: StoreData['proposals'][number]['mealSlot'],
    dishIds: string[],
    servings: number,
    pricePerGuest: number,
    serviceCost: number,
    discountPercent: number,
    taxRatePercent: number,
    advancePercent: number,
    status: StoreData['proposals'][number]['status'],
    approvalBy: string,
    approvalDate?: string,
    version = 1
  ): StoreData['proposals'][number] => {
    const selectedDishes = dishIds
      .map((did) => dishes.find((d) => d.id === did))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => ({
        dishId: d.id,
        dishName: d.name,
        category: d.category,
        servings,
        unitCostSnapshot: d.costPerServing,
        unitPriceSnapshot: d.sellingPricePerServing,
        allergenNoteSnapshot: d.allergenNote,
      }));
    const totals = computeProposalTotals({
      servings,
      pricePerGuest,
      serviceCost,
      discountPercent,
      taxRatePercent,
      advancePercent,
    });
    return {
      id,
      refId,
      eventId,
      eventTitle,
      mealSlot,
      selectedDishes,
      servings,
      pricePerGuest,
      serviceCost,
      discountPercent,
      taxRatePercent,
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      advanceAmount: totals.advanceAmount ?? 0,
      validUntil: isoDate(10),
      approvalBy,
      approvalDate,
      version,
      status,
      createdAt: ts(-20),
      updatedAt: ts(-2),
    };
  };

  const proposals: StoreData['proposals'] = [
    makeProposal('prp-1', 'PRP-26-0001', 'ev-1', 'Krishnan–Lakshmi Muhurtham & Feast', 'Lunch', ['dsh-2', 'dsh-3', 'dsh-6', 'dsh-8', 'dsh-13', 'dsh-10'], 480, 560, 28000, 3, 5, 40, 'Approved', 'Ramesh Krishnan', isoDate(-8), 2),
    makeProposal('prp-2', 'PRP-26-0002', 'ev-1', 'Krishnan–Lakshmi Muhurtham & Feast', 'Breakfast', ['dsh-1', 'dsh-3', 'dsh-12'], 480, 240, 12000, 0, 5, 40, 'Approved', 'Ramesh Krishnan', isoDate(-8), 1),
    makeProposal('prp-3', 'PRP-26-0003', 'ev-2', 'Annual Engineering Summit Luncheon', 'Lunch', ['dsh-2', 'dsh-4', 'dsh-5', 'dsh-7', 'dsh-6', 'dsh-10'], 260, 690, 22000, 5, 5, 50, 'Approved', 'Ananya Rao (Zentrik)', isoDate(-6), 1),
    makeProposal('prp-4', 'PRP-26-0004', 'ev-3', 'Balakrishnan Silver Jubilee Reception', 'Dinner', ['dsh-2', 'dsh-5', 'dsh-12', 'dsh-6', 'dsh-9', 'dsh-11'], 350, 620, 25000, 0, 5, 40, 'Approved', 'Dr. Balakrishnan', isoDate(-4), 2),
    makeProposal('prp-5', 'PRP-26-0005', 'ev-4', 'Convocation Day Faculty & Guest Lunch', 'Lunch', ['dsh-8', 'dsh-13', 'dsh-10'], 520, 340, 18000, 4, 5, 30, 'Sent', 'Pending Client', undefined, 1),
    makeProposal('prp-6', 'PRP-26-0006', 'ev-5', 'Besant Nagar Villa Housewarming', 'Morning Tiffin', ['dsh-1', 'dsh-3', 'dsh-12'], 140, 260, 8500, 0, 5, 40, 'Revision Requested', 'Suresh Narayanan', undefined, 1),
    makeProposal('prp-7', 'PRP-26-0007', 'ev-6', 'Year-End Townhall Dinner', 'Dinner', ['dsh-4', 'dsh-5', 'dsh-7', 'dsh-10'], 220, 640, 16000, 0, 5, 40, 'Draft', 'Internal Draft', undefined, 1),
    makeProposal('prp-8', 'PRP-26-0008', 'ev-7', 'Margazhi Family Sangeeth & Dinner', 'Dinner', ['dsh-1', 'dsh-3', 'dsh-6', 'dsh-9', 'dsh-10'], 190, 540, 14000, 2, 5, 40, 'Approved', 'Venkatesh Iyer', isoDate(-15), 1),
    makeProposal('prp-9', 'PRP-26-0009', 'ev-8', 'December Music Season Patron Lunch', 'Lunch', ['dsh-2', 'dsh-8', 'dsh-13', 'dsh-10'], 310, 410, 15000, 0, 5, 50, 'Approved', 'Nandhini Trust Secretary', isoDate(-10), 1),
    makeProposal('prp-10', 'PRP-26-0010', 'ev-9', 'Engagement Luncheon', 'Lunch', ['dsh-4', 'dsh-7', 'dsh-6', 'dsh-11'], 240, 580, 16500, 0, 5, 50, 'Approved', 'Mohan S.', isoDate(-24), 1),
  ];

  const makePO = (
    id: string,
    refId: string,
    supplierId: string,
    supplierName: string,
    branchId: string,
    orderDate: string,
    expectedDate: string,
    lines: StoreData['purchaseOrders'][number]['lines'],
    status: StoreData['purchaseOrders'][number]['status'],
    eventId?: string,
    eventRef?: string
  ): StoreData['purchaseOrders'][number] => {
    const totals = computePurchaseOrderTotals(lines, 5);
    return {
      id, refId, supplierId, supplierName, branchId, orderDate, expectedDate, lines,
      ...totals, taxPercent: 5, status, eventId, eventRef,
      createdAt: ts(-12), updatedAt: ts(-1),
    };
  };

  const purchaseOrders: StoreData['purchaseOrders'] = [
    makePO('po-1', 'PO-26-0001', 'sup-1', 'Cauvery Delta Rice Mills', 'br-chn', isoDate(-8), isoDate(-5), [
      { ingredientId: 'ing-1', ingredientName: 'Seeraga Samba Rice', quantity: 100, unit: 'kg', unitCost: 118, receivedQty: 100 },
      { ingredientId: 'ing-2', ingredientName: 'Ponni Raw Rice', quantity: 150, unit: 'kg', unitCost: 68, receivedQty: 150 },
    ], 'Received', 'ev-1', 'EVT-26-0001'),
    makePO('po-2', 'PO-26-0002', 'sup-2', 'Kongu Fresh Dairy Co-op', 'br-chn', isoDate(-3), isoDate(1), [
      { ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', quantity: 20, unit: 'L', unitCost: 640, receivedQty: 10 },
      { ingredientId: 'ing-4', ingredientName: 'Fresh Malai Paneer', quantity: 16, unit: 'kg', unitCost: 390, receivedQty: 0 },
    ], 'Partially Received', 'ev-1', 'EVT-26-0001'),
    makePO('po-3', 'PO-26-0003', 'sup-4', 'Koyambedu Greens Wholesale', 'br-chn', isoDate(-1), isoDate(1), [
      { ingredientId: 'ing-9', ingredientName: 'Fresh Banana Leaves (Bundles)', quantity: 550, unit: 'pcs', unitCost: 9, receivedQty: 0 },
      { ingredientId: 'ing-10', ingredientName: 'Mixed Seasonal Vegetables', quantity: 110, unit: 'kg', unitCost: 58, receivedQty: 0 },
    ], 'Ordered', 'ev-1', 'EVT-26-0001'),
    makePO('po-4', 'PO-26-0004', 'sup-6', 'Southern Cold Chain Poultry', 'br-cbe', isoDate(0), isoDate(3), [
      { ingredientId: 'ing-12', ingredientName: 'Dressed Chicken (Boneless)', quantity: 45, unit: 'kg', unitCost: 290, receivedQty: 0 },
    ], 'Ordered', 'ev-2', 'EVT-26-0002'),
    makePO('po-5', 'PO-26-0005', 'sup-3', 'Karaikudi Spice Guild', 'br-chn', isoDate(-2), isoDate(2), [
      { ingredientId: 'ing-6', ingredientName: 'Cashew Nuts (W320)', quantity: 12, unit: 'kg', unitCost: 820, receivedQty: 0 },
      { ingredientId: 'ing-7', ingredientName: 'Chettinad Masala Blend', quantity: 10, unit: 'kg', unitCost: 480, receivedQty: 0 },
    ], 'Draft', 'ev-3', 'EVT-26-0003'),
    makePO('po-6', 'PO-26-0006', 'sup-5', 'Marina Eco Pack Supplies', 'br-chn', isoDate(-14), isoDate(-10), [
      { ingredientId: 'ing-15', ingredientName: 'Areca Leaf 10" Plates', quantity: 25, unit: 'pack', unitCost: 240, receivedQty: 25 },
    ], 'Received'),
  ];

  const stockMovements: StoreData['stockMovements'] = [
    { id: 'sm-1', date: isoDate(-5), ingredientId: 'ing-1', ingredientName: 'Seeraga Samba Rice', batchCode: 'SSR-1226-A', type: 'Receipt', quantity: 100, unit: 'kg', referenceType: 'PO', referenceRef: 'PO-26-0001', note: 'Received in good condition', actor: 'Meenakshi Iyer' },
    { id: 'sm-2', date: isoDate(-5), ingredientId: 'ing-2', ingredientName: 'Ponni Raw Rice', batchCode: 'PNR-1226-B', type: 'Receipt', quantity: 150, unit: 'kg', referenceType: 'PO', referenceRef: 'PO-26-0001', note: 'Stocked at Dry Store Rack A2', actor: 'Meenakshi Iyer' },
    { id: 'sm-3', date: isoDate(-3), ingredientId: 'ing-1', ingredientName: 'Seeraga Samba Rice', batchCode: 'SSR-1226-A', type: 'Reservation', quantity: -58, unit: 'kg', referenceType: 'Event', referenceRef: 'EVT-26-0001', note: 'Reserved for Krishnan Muhurtham biryani', actor: 'Karthik Natarajan' },
    { id: 'sm-4', date: isoDate(-2), ingredientId: 'ing-14', ingredientName: 'Thick Curd (Tub)', batchCode: 'CRD-1226-02', type: 'Wastage', quantity: -4, unit: 'L', referenceType: 'Manual', referenceRef: 'ADJ-26-0004', note: 'Batch expired prior to allocation', actor: 'Muruganandam P.' },
    { id: 'sm-5', date: isoDate(-2), ingredientId: 'ing-9', ingredientName: 'Fresh Banana Leaves (Bundles)', batchCode: 'BNL-1226-22', type: 'Consumption', quantity: -310, unit: 'pcs', referenceType: 'Kitchen', referenceRef: 'KTC-26-0009', note: 'Used for Nandhini Patron Lunch', actor: 'Karthik Natarajan' },
    { id: 'sm-6', date: isoDate(-1), ingredientId: 'ing-3', ingredientName: 'Pure Cow Ghee', batchCode: 'PCG-1226-04', type: 'Receipt', quantity: 10, unit: 'L', referenceType: 'PO', referenceRef: 'PO-26-0002', note: 'Partial delivery received', actor: 'Meenakshi Iyer' },
  ];

  const baseChecklist = (checkedAll = false) => [
    { id: 'ck-1', label: 'Ingredients weighed & portioned per batch sheet', checked: checkedAll, checkedBy: checkedAll ? 'Karthik Natarajan' : undefined },
    { id: 'ck-2', label: 'Visual hygiene & utensil cleanliness check (internal log)', checked: checkedAll, checkedBy: checkedAll ? 'Karthik Natarajan' : undefined },
    { id: 'ck-3', label: 'Taste, salt & spice level verified by senior chef', checked: checkedAll, checkedBy: checkedAll ? 'Karthik Natarajan' : undefined },
    { id: 'ck-4', label: 'Hotbox / insulated container sealed & labelled', checked: false },
  ];

  const kitchenTasks: StoreData['kitchenTasks'] = [
    {
      id: 'kt-1', refId: 'KTC-26-0001', eventId: 'ev-1', eventTitle: 'Krishnan–Lakshmi Muhurtham & Feast',
      dishId: 'dsh-6', dishBatch: 'Seeraga Samba Veg Biryani — Batch A', taskTitle: 'Soak rice, cut mirepoix & prepare masala base',
      stage: 'Prep', assignedStaffId: 'st-3', assignedStaffName: 'Karthik Natarajan',
      scheduledStart: isoDateTime(1, '16:00'), scheduledEnd: isoDateTime(1, '20:00'),
      targetCount: 480, preparedCount: 240, transportMode: 'Chafing Truck', vehicleOrTeam: 'TN-09-CE-4410',
      checklist: baseChecklist(false), manualCheckNote: 'Manual internal prep log only; no external food safety certification claimed.', status: 'Prepping', createdAt: ts(-5), updatedAt: ts(0),
    },
    {
      id: 'kt-2', refId: 'KTC-26-0002', eventId: 'ev-1', eventTitle: 'Krishnan–Lakshmi Muhurtham & Feast',
      dishId: 'dsh-3', dishBatch: 'Ghee Podi Mini Idli — Morning Batch', taskTitle: 'Batter fermentation & steam tray staging',
      stage: 'Cooking', assignedStaffId: 'st-7', assignedStaffName: 'Muruganandam P.',
      scheduledStart: isoDateTime(2, '04:00'), scheduledEnd: isoDateTime(2, '06:00'),
      targetCount: 480, preparedCount: 300, transportMode: 'Hotbox Tempo', vehicleOrTeam: 'TN-09-CE-2218',
      checklist: baseChecklist(false), manualCheckNote: 'Verify ghee temperature log before dispatch.', status: 'Cooking', createdAt: ts(-5), updatedAt: ts(0),
    },
    {
      id: 'kt-3', refId: 'KTC-26-0003', eventId: 'ev-1', eventTitle: 'Krishnan–Lakshmi Muhurtham & Feast',
      dishId: 'dsh-10', dishBatch: 'Elaneer Payasam — Chilled Drums', taskTitle: 'Blend coconut pulp & chill in insulated steel cans',
      stage: 'Plating / Packing', assignedStaffId: 'st-3', assignedStaffName: 'Karthik Natarajan',
      scheduledStart: isoDateTime(2, '08:00'), scheduledEnd: isoDateTime(2, '10:00'),
      targetCount: 480, preparedCount: 480, transportMode: 'Insulated Van', vehicleOrTeam: 'TN-09-CE-7712',
      checklist: baseChecklist(true), manualCheckNote: 'Held in chilled drums; internal check complete.', status: 'Quality Checked', createdAt: ts(-4), updatedAt: ts(0),
    },
    {
      id: 'kt-4', refId: 'KTC-26-0004', eventId: 'ev-2', eventTitle: 'Annual Engineering Summit Luncheon',
      dishId: 'dsh-7', dishBatch: 'Dindigul Chicken Dum Biryani', taskTitle: 'Portion spices & schedule cold-chain pickup',
      stage: 'Prep', assignedStaffId: 'st-3', assignedStaffName: 'Karthik Natarajan',
      scheduledStart: isoDateTime(3, '14:00'), scheduledEnd: isoDateTime(3, '17:00'),
      targetCount: 160, preparedCount: 0, transportMode: 'Chafing Truck', vehicleOrTeam: 'TN-09-CE-4410',
      checklist: baseChecklist(false), manualCheckNote: 'Awaiting final poultry batch from PO-26-0004.', status: 'Queued', createdAt: ts(-3), updatedAt: ts(-1),
    },
    {
      id: 'kt-5', refId: 'KTC-26-0005', eventId: 'ev-2', eventTitle: 'Annual Engineering Summit Luncheon',
      dishId: 'dsh-5', dishBatch: 'Paneer Pepper Roast', taskTitle: 'Prep paneer cubes & peppercorn glaze',
      stage: 'Prep', assignedStaffId: 'st-7', assignedStaffName: 'Muruganandam P.',
      scheduledStart: isoDateTime(4, '07:00'), scheduledEnd: isoDateTime(4, '09:30'),
      targetCount: 260, preparedCount: 0, transportMode: 'Hotbox Tempo', vehicleOrTeam: 'TN-09-CE-2218',
      checklist: baseChecklist(false), manualCheckNote: 'Keep veg & non-veg trays segregated.', status: 'Queued', createdAt: ts(-3), updatedAt: ts(-1),
    },
    {
      id: 'kt-6', refId: 'KTC-26-0006', eventId: 'ev-3', eventTitle: 'Balakrishnan Silver Jubilee Reception',
      dishId: 'dsh-12', dishBatch: 'Kongu Live Ghee Roast Counter', taskTitle: 'Stage cast-iron tawas & batter crates',
      stage: 'On-Site Service', assignedStaffId: 'st-6', assignedStaffName: 'Divya Bharathi',
      scheduledStart: isoDateTime(7, '15:30'), scheduledEnd: isoDateTime(7, '18:00'),
      targetCount: 350, preparedCount: 0, transportMode: 'On-Site Live', vehicleOrTeam: 'CBE Live Team A',
      checklist: baseChecklist(false), manualCheckNote: 'Confirm LPG cylinder allocation with venue.', status: 'Queued', createdAt: ts(-2), updatedAt: ts(-1),
    },
    {
      id: 'kt-7', refId: 'KTC-26-0007', eventId: 'ev-8', eventTitle: 'December Music Season Patron Lunch',
      dishId: 'dsh-8', dishBatch: 'Arachuvitta Sambar & Sadham', taskTitle: 'Final packing & dispatch to Alwarpet Pavilion',
      stage: 'Dispatch', assignedStaffId: 'st-3', assignedStaffName: 'Karthik Natarajan',
      scheduledStart: isoDateTime(-2, '10:30'), scheduledEnd: isoDateTime(-2, '12:00'),
      targetCount: 310, preparedCount: 310, transportMode: 'Chafing Truck', vehicleOrTeam: 'TN-09-CE-4410',
      checklist: baseChecklist(true).map((c) => ({ ...c, checked: true, checkedBy: 'Karthik Natarajan' })),
      manualCheckNote: 'Delivered on schedule; leaf bundles handed over.', status: 'Dispatched', createdAt: ts(-8), updatedAt: ts(-2),
    },
    {
      id: 'kt-8', refId: 'KTC-26-0008', eventId: 'ev-7', eventTitle: 'Margazhi Family Sangeeth & Dinner',
      dishId: 'dsh-9', dishBatch: 'Vegetable Kurma & Parotta', taskTitle: 'Complete service & return chafing gear',
      stage: 'On-Site Service', assignedStaffId: 'st-2', assignedStaffName: 'Priya Venkatesh',
      scheduledStart: isoDateTime(-6, '17:30'), scheduledEnd: isoDateTime(-6, '22:00'),
      targetCount: 190, preparedCount: 190, transportMode: 'Hotbox Tempo', vehicleOrTeam: 'TN-09-CE-2218',
      checklist: baseChecklist(true).map((c) => ({ ...c, checked: true, checkedBy: 'Priya Venkatesh' })),
      manualCheckNote: 'Service complete; zero leftover complaints.', status: 'Served', createdAt: ts(-12), updatedAt: ts(-6),
    },
    {
      id: 'kt-9', refId: 'KTC-26-0009', eventId: 'ev-8', eventTitle: 'December Music Season Patron Lunch',
      dishId: 'dsh-13', dishBatch: 'Banana Leaf Sadya Trio', taskTitle: 'Hotbox loading & handoff',
      stage: 'Plating / Packing', assignedStaffId: 'st-7', assignedStaffName: 'Muruganandam P.',
      scheduledStart: isoDateTime(-2, '09:00'), scheduledEnd: isoDateTime(-2, '10:30'),
      targetCount: 310, preparedCount: 310, transportMode: 'Insulated Van', vehicleOrTeam: 'TN-09-CE-7712',
      checklist: baseChecklist(true).map((c) => ({ ...c, checked: true, checkedBy: 'Muruganandam P.' })),
      manualCheckNote: 'Packed 12 insulated carriers.', status: 'Packed', createdAt: ts(-8), updatedAt: ts(-2),
    },
    {
      id: 'kt-10', refId: 'KTC-26-0010', eventId: 'ev-9', eventTitle: 'Engagement Luncheon',
      dishId: 'dsh-7', dishBatch: 'Madurai Mutton & Veg Biryani', taskTitle: 'On-site buffet service complete',
      stage: 'On-Site Service', assignedStaffId: 'st-7', assignedStaffName: 'Muruganandam P.',
      scheduledStart: isoDateTime(-14, '10:30'), scheduledEnd: isoDateTime(-14, '15:00'),
      targetCount: 240, preparedCount: 240, transportMode: 'Chafing Truck', vehicleOrTeam: 'TN-58-AE-9012',
      checklist: baseChecklist(true).map((c) => ({ ...c, checked: true, checkedBy: 'Muruganandam P.' })),
      manualCheckNote: 'Served all 240 guests smoothly.', status: 'Served', createdAt: ts(-20), updatedAt: ts(-14),
    },
  ];

  const makeInvoice = (
    id: string,
    refId: string,
    eventId: string,
    eventTitle: string,
    clientId: string,
    clientName: string,
    branchId: string,
    issueDate: string,
    dueDate: string,
    contractedAmount: number,
    extras: StoreData['invoices'][number]['extras'],
    purchaseCosts: number,
    discountAmount: number,
    taxRatePercent: number,
    payments: StoreData['invoices'][number]['payments'],
    baseStatus: StoreData['invoices'][number]['status'] = 'Issued',
    proposalId?: string,
    proposalRef?: string
  ): StoreData['invoices'][number] => {
    const totals = computeInvoiceTotals({ contractedAmount, extras, discountAmount, taxRatePercent, payments });
    const status = deriveInvoiceStatus(
      { status: baseStatus, totalPayable: totals.totalPayable, paidAmount: totals.paidAmount, dueDate },
      isoDate(0)
    );
    return {
      id, refId, eventId, eventTitle, clientId, clientName, proposalId, proposalRef, branchId,
      issueDate, dueDate, contractedAmount, extras, extrasTotal: totals.extrasTotal,
      purchaseCosts, discountAmount, taxRatePercent, taxAmount: totals.taxAmount,
      totalPayable: totals.totalPayable, depositAmount: totals.depositAmount,
      paidAmount: totals.paidAmount, balanceAmount: totals.balanceAmount, payments, status,
      createdAt: ts(-15), updatedAt: ts(-1),
    };
  };

  const invoices: StoreData['invoices'] = [
    makeInvoice(
      'inv-1', 'INV-26-0001', 'ev-1', 'Krishnan–Lakshmi Muhurtham & Feast', 'cl-1', 'Ramesh & Shanthi Krishnan', 'br-chn',
      isoDate(-6), isoDate(5), 424000,
      [{ id: 'ex-1', description: 'Additional 30 guests (final RSVP revision)', quantity: 30, rate: 560, amount: 16800 }, { id: 'ex-2', description: 'Separate Jain counter setup', quantity: 1, rate: 12000, amount: 12000 }],
      218000, 8000, 5,
      [
        { id: 'pay-1', refId: 'PAY-26-0001', date: isoDate(-12), amount: 175000, method: 'NEFT / RTGS (Simulated)', reference: 'DEMO-NEFT-4401', type: 'Deposit', note: 'Booking advance (demo)', recordedBy: 'Senthil Kumar' },
        { id: 'pay-2', refId: 'PAY-26-0002', date: isoDate(-2), amount: 120000, method: 'UPI (Simulated)', reference: 'DEMO-UPI-8912', type: 'Payment', note: 'Pre-event installment (demo)', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-1', 'PRP-26-0001'
    ),
    makeInvoice(
      'inv-2', 'INV-26-0002', 'ev-2', 'Annual Engineering Summit Luncheon', 'cl-2', 'Zentrik Tech Solutions', 'br-chn',
      isoDate(-4), isoDate(12), 201400,
      [{ id: 'ex-3', description: 'Executive low-sugar dessert tray', quantity: 1, rate: 6500, amount: 6500 }],
      108000, 5000, 5,
      [
        { id: 'pay-3', refId: 'PAY-26-0003', date: isoDate(-4), amount: 100000, method: 'NEFT / RTGS (Simulated)', reference: 'DEMO-NEFT-5520', type: 'Deposit', note: '50% PO advance', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-3', 'PRP-26-0003'
    ),
    makeInvoice(
      'inv-3', 'INV-26-0003', 'ev-3', 'Balakrishnan Silver Jubilee Reception', 'cl-3', 'Dr. Balakrishnan Family', 'br-cbe',
      isoDate(-2), isoDate(14), 242000,
      [],
      124000, 0, 5,
      [
        { id: 'pay-4', refId: 'PAY-26-0004', date: isoDate(-3), amount: 95000, method: 'UPI (Simulated)', reference: 'DEMO-UPI-3318', type: 'Deposit', note: 'Initial deposit', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-4', 'PRP-26-0004'
    ),
    makeInvoice(
      'inv-4', 'INV-26-0004', 'ev-7', 'Margazhi Family Sangeeth & Dinner', 'cl-7', 'Padma & Venkatesh Iyer', 'br-chn',
      isoDate(-12), isoDate(-2), 116600,
      [{ id: 'ex-4', description: 'Extra brass coffee servers (2 staff)', quantity: 2, rate: 1800, amount: 3600 }],
      62500, 2000, 5,
      [
        { id: 'pay-5', refId: 'PAY-26-0005', date: isoDate(-15), amount: 50000, method: 'Card (Simulated)', reference: 'DEMO-CRD-7721', type: 'Deposit', note: 'Advance payment', recordedBy: 'Senthil Kumar' },
        { id: 'pay-6', refId: 'PAY-26-0006', date: isoDate(-5), amount: 74130, method: 'NEFT / RTGS (Simulated)', reference: 'DEMO-NEFT-7790', type: 'Payment', note: 'Final settlement', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-8', 'PRP-26-0008'
    ),
    makeInvoice(
      'inv-5', 'INV-26-0005', 'ev-8', 'December Music Season Patron Lunch', 'cl-8', 'Nandhini Cultural Trust', 'br-chn',
      isoDate(-10), isoDate(-3), 142100,
      [],
      71000, 0, 5,
      [
        { id: 'pay-7', refId: 'PAY-26-0007', date: isoDate(-10), amount: 70000, method: 'Cheque', reference: 'CHQ-009481', type: 'Deposit', note: 'Trust cheque cleared (demo)', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-9', 'PRP-26-0009'
    ),
    makeInvoice(
      'inv-6', 'INV-26-0006', 'ev-9', 'Engagement Luncheon', 'cl-9', 'Vijayalakshmi & Mohan', 'br-mdu',
      isoDate(-20), isoDate(-10), 155700,
      [],
      84000, 0, 5,
      [
        { id: 'pay-8', refId: 'PAY-26-0008', date: isoDate(-22), amount: 80000, method: 'Cash', reference: 'RCPT-MDU-102', type: 'Deposit', note: 'Cash advance', recordedBy: 'Senthil Kumar' },
        { id: 'pay-9', refId: 'PAY-26-0009', date: isoDate(-13), amount: 83485, method: 'UPI (Simulated)', reference: 'DEMO-UPI-9941', type: 'Payment', note: 'Balance cleared', recordedBy: 'Senthil Kumar' },
      ],
      'Issued', 'prp-10', 'PRP-26-0010'
    ),
    makeInvoice(
      'inv-7', 'INV-26-0007', 'ev-4', 'Convocation Day Faculty & Guest Lunch', 'cl-4', 'Meenakshi Engineering College', 'br-mdu',
      isoDate(-1), isoDate(15), 194800,
      [],
      98000, 0, 5,
      [],
      'Draft', 'prp-5', 'PRP-26-0005'
    ),
    makeInvoice(
      'inv-8', 'INV-26-0008', 'ev-10', 'Q4 Board Retreat Brunch', 'cl-10', 'FinEdge Advisory LLP', 'br-chn',
      isoDate(-14), isoDate(-5), 32000,
      [],
      0, 0, 5,
      [
        { id: 'pay-10', refId: 'PAY-26-0010', date: isoDate(-14), amount: 15000, method: 'NEFT / RTGS (Simulated)', reference: 'DEMO-NEFT-1122', type: 'Deposit', note: 'Initial hold', recordedBy: 'Senthil Kumar' },
        { id: 'pay-11', refId: 'PAY-26-0011', date: isoDate(-4), amount: 15000, method: 'NEFT / RTGS (Simulated)', reference: 'DEMO-REF-1122', type: 'Refund', note: 'Refunded on cancellation', recordedBy: 'Senthil Kumar' },
      ],
      'Void'
    ),
  ];

  const activityLog: StoreData['activityLog'] = [
    { id: 'act-1', timestamp: subDays(new Date(), 0).toISOString(), actor: 'Priya Venkatesh', role: 'coordinator', module: 'events', action: 'Guest Count Updated', entityRef: 'EVT-26-0001', summary: 'Revised guest count from 450 to 480 for Krishnan–Lakshmi Muhurtham & Feast.' },
    { id: 'act-2', timestamp: subDays(new Date(), 1).toISOString(), actor: 'Meenakshi Iyer', role: 'purchasing', module: 'ingredients', action: 'PO Placed', entityRef: 'PO-26-0003', summary: 'Ordered 550 banana leaves & 110 kg vegetables from Koyambedu Greens.' },
    { id: 'act-3', timestamp: subDays(new Date(), 2).toISOString(), actor: 'Karthik Natarajan', role: 'chef', module: 'kitchen', action: 'Task Dispatched', entityRef: 'KTC-26-0007', summary: 'Dispatched 310 portions of Arachuvitta Sambar & Sadham to Alwarpet Pavilion.' },
    { id: 'act-4', timestamp: subDays(new Date(), 2).toISOString(), actor: 'Senthil Kumar', role: 'billing', module: 'invoices', action: 'Payment Recorded', entityRef: 'INV-26-0001', summary: 'Recorded simulated UPI installment of ₹1,20,000.' },
    { id: 'act-5', timestamp: subDays(new Date(), 4).toISOString(), actor: 'Divya Bharathi', role: 'coordinator', module: 'proposals', action: 'Proposal Approved', entityRef: 'PRP-26-0004', summary: 'Dr. Balakrishnan approved Silver Jubilee Reception dinner menu.' },
    { id: 'act-6', timestamp: subDays(new Date(), 6).toISOString(), actor: 'Aravind Sundaram', role: 'owner', module: 'system', action: 'Demo Initialized', entityRef: 'SYSTEM', summary: 'Loaded LEO CaterPro fictional Tamil Nadu catering dataset.' },
  ];

  const settings: StoreData['settings'] = {
    businessName: 'LEO CaterPro Demo Kitchens',
    tagline: 'Where Innovation Meets Excellence',
    gstinDemo: '33AAACL0123D1Z5 (DEMO)',
    phone: '+91 44 2621 4010',
    email: 'ops@leocaterpro-demo.example',
    address: '42, 2nd Avenue, Anna Nagar East',
    city: 'Chennai',
    state: 'Tamil Nadu',
    defaultTaxRate: 5,
    defaultAdvancePercent: 40,
    defaultCurrency: 'INR',
    dateFormat: 'DD MMM YYYY',
    operatingHours: '05:30 AM – 11:00 PM IST',
    holidayDates: ['2026-01-14', '2026-01-15', '2026-01-26', '2026-08-15', '2026-10-02'],
    refPrefixes: {
      client: 'CLT',
      event: 'EVT',
      dish: 'REC',
      proposal: 'PRP',
      ingredient: 'ING',
      po: 'PO',
      kitchen: 'KTC',
      invoice: 'INV',
    },
    lowStockThresholdDays: 5,
    expiryWarningDays: 7,
    theme: 'light',
    activeRole: 'owner',
    activeBranchId: 'all',
    language: 'en-IN',
    notificationsEnabled: true,
    demoDisclaimerAccepted: true,
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    clients,
    events,
    dishes,
    proposals,
    ingredients,
    stockMovements,
    purchaseOrders,
    kitchenTasks,
    invoices,
    branches,
    staff,
    suppliers,
    activityLog,
    settings,
  };
}
