export type RoleId =
  | 'owner'
  | 'coordinator'
  | 'chef'
  | 'purchasing'
  | 'billing';

export type ModuleKey =
  | 'dashboard'
  | 'events'
  | 'menus'
  | 'proposals'
  | 'ingredients'
  | 'kitchen'
  | 'invoices'
  | 'reports'
  | 'settings';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'approve'
  | 'archive'
  | 'export';

export type RolePermissions = Record<ModuleKey, Record<PermissionAction, boolean>>;

export type EventStatus =
  | 'Inquiry'
  | 'Quoted'
  | 'Confirmed'
  | 'In Prep'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export type MealSlot =
  | 'Breakfast'
  | 'Morning Tiffin'
  | 'Lunch'
  | 'High Tea'
  | 'Dinner'
  | 'Late Night Snack';

export type MenuCategory =
  | 'Welcome Drink'
  | 'Starter'
  | 'Main Course'
  | 'Bread / Rice'
  | 'Side & Accompaniment'
  | 'Dessert'
  | 'Live Counter';

export type DishStatus = 'Active' | 'Seasonal' | 'Draft' | 'Archived';

export type ProposalStatus =
  | 'Draft'
  | 'Sent'
  | 'Revision Requested'
  | 'Approved'
  | 'Rejected'
  | 'Superseded';

export type IngredientStatus =
  | 'In Stock'
  | 'Low Stock'
  | 'Expiring Soon'
  | 'Expired'
  | 'Ordered';

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled';

export type KitchenTaskStatus =
  | 'Queued'
  | 'Prepping'
  | 'Cooking'
  | 'Quality Checked'
  | 'Packed'
  | 'Dispatched'
  | 'Served'
  | 'Cancelled';

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Void';

export interface BaseEntity {
  id: string;
  refId: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  active: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  role: RoleId;
  title: string;
  phone: string;
  branchId: string;
  active: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  specialty: string;
}

export interface Client extends BaseEntity {
  name: string;
  company?: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  clientType: 'Wedding / Family' | 'Corporate' | 'Institutional' | 'Social';
  notes?: string;
}

export interface CateringEvent extends BaseEntity {
  clientId: string;
  clientName: string; // snapshot/display cache
  title: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venue: string;
  city: string;
  branchId: string;
  guestCount: number;
  initialGuestCount: number;
  guestRevisions: GuestRevision[];
  mealSlots: MealSlot[];
  dietaryRequests: string;
  eventType: 'Wedding' | 'Reception' | 'Corporate' | 'Housewarming' | 'Conference' | 'Birthday' | 'Festival';
  coordinatorId: string;
  status: EventStatus;
  notes?: string;
}

export interface GuestRevision {
  id: string;
  date: string;
  previousCount: number;
  newCount: number;
  reason: string;
  updatedBy: string;
}

export interface RecipeIngredientLine {
  ingredientId: string;
  ingredientName: string;
  quantityPerBatch: number; // quantity for `baseServings`
  unit: string;
  unitCost: number;
}

export interface DishRecipe extends BaseEntity {
  name: string;
  category: MenuCategory;
  cuisine: 'South Indian Veg' | 'South Indian Non-Veg' | 'North Indian' | 'Indo-Chinese' | 'Continental' | 'Chettinad' | 'Bakery & Beverages';
  baseServings: number;
  vegType: 'Veg' | 'Non-Veg' | 'Egg';
  ingredients: RecipeIngredientLine[];
  allergenNote: string; // record-only, no guarantee disclaimer
  prepMinutes: number;
  sellingPricePerServing: number;
  costPerServing: number; // derived from ingredients / baseServings
  instructions: string;
  status: DishStatus;
}

export interface ProposalLineItem {
  dishId: string;
  dishName: string;
  category: MenuCategory;
  servings: number;
  unitCostSnapshot: number;
  unitPriceSnapshot: number;
  allergenNoteSnapshot: string;
}

export interface MenuProposal extends BaseEntity {
  eventId: string;
  eventTitle: string;
  mealSlot: MealSlot;
  selectedDishes: ProposalLineItem[];
  servings: number;
  pricePerGuest: number;
  serviceCost: number;
  discountPercent: number;
  taxRatePercent: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  advanceAmount: number;
  validUntil: string;
  approvalBy: string;
  approvalDate?: string;
  approvalNote?: string;
  version: number;
  status: ProposalStatus;
  notes?: string;
}

export interface IngredientBatch extends BaseEntity {
  name: string;
  category: 'Grains & Pulses' | 'Spices & Masala' | 'Dairy & Ghee' | 'Produce' | 'Meat & Seafood' | 'Oils & Condiments' | 'Packaging & Disposables' | 'Beverages';
  unit: 'kg' | 'g' | 'L' | 'ml' | 'pcs' | 'pack' | 'box';
  batchCode: string;
  expiryDate: string; // YYYY-MM-DD
  onHandQty: number;
  reservedQty: number;
  reorderLevel: number;
  unitCost: number;
  supplierId: string;
  branchId: string;
  storageLocation: string;
  status: IngredientStatus;
}

export interface StockMovement {
  id: string;
  date: string;
  ingredientId: string;
  ingredientName: string;
  batchCode: string;
  type: 'Receipt' | 'Reservation' | 'Release' | 'Consumption' | 'Adjustment' | 'Wastage';
  quantity: number; // signed: + in, - out
  unit: string;
  referenceType: 'PO' | 'Event' | 'Kitchen' | 'Manual';
  referenceRef: string;
  note: string;
  actor: string;
}

export interface PurchaseOrder extends BaseEntity {
  supplierId: string;
  supplierName: string;
  eventId?: string;
  eventRef?: string;
  branchId: string;
  orderDate: string;
  expectedDate: string;
  lines: PurchaseOrderLine[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  status: PurchaseOrderStatus;
  notes?: string;
}

export interface PurchaseOrderLine {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  receivedQty: number;
}

export interface KitchenChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  checkedBy?: string;
  checkedAt?: string;
}

export interface KitchenTask extends BaseEntity {
  eventId: string;
  eventTitle: string;
  dishId?: string;
  dishBatch: string;
  taskTitle: string;
  stage: 'Prep' | 'Cooking' | 'Plating / Packing' | 'Dispatch' | 'On-Site Service';
  assignedStaffId: string;
  assignedStaffName: string;
  scheduledStart: string; // YYYY-MM-DDTHH:mm
  scheduledEnd: string; // YYYY-MM-DDTHH:mm
  targetCount: number;
  preparedCount: number;
  transportMode: 'Insulated Van' | 'Chafing Truck' | 'Hotbox Tempo' | 'On-Site Live' | 'Client Pickup';
  vehicleOrTeam: string;
  checklist: KitchenChecklistItem[];
  manualCheckNote: string; // no food safety certification claim
  status: KitchenTaskStatus;
}

export interface InvoiceExtraLine {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface PaymentEntry {
  id: string;
  refId: string;
  date: string;
  amount: number;
  method: 'UPI (Simulated)' | 'NEFT / RTGS (Simulated)' | 'Card (Simulated)' | 'Cash' | 'Cheque';
  reference: string;
  type: 'Deposit' | 'Payment' | 'Refund';
  note: string;
  recordedBy: string;
}

export interface Invoice extends BaseEntity {
  eventId: string;
  eventTitle: string;
  clientId: string;
  clientName: string;
  proposalId?: string;
  proposalRef?: string;
  branchId: string;
  issueDate: string;
  dueDate: string;
  contractedAmount: number;
  extras: InvoiceExtraLine[];
  extrasTotal: number;
  purchaseCosts: number;
  discountAmount: number;
  taxRatePercent: number;
  taxAmount: number;
  totalPayable: number;
  depositAmount: number;
  paidAmount: number;
  balanceAmount: number;
  payments: PaymentEntry[];
  status: InvoiceStatus;
  notes?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  role: RoleId;
  module: ModuleKey | 'system';
  action: string;
  entityRef: string;
  summary: string;
}

export interface AppSettings {
  businessName: string;
  tagline: string;
  gstinDemo: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  defaultTaxRate: number;
  defaultAdvancePercent: number;
  defaultCurrency: 'INR';
  dateFormat: 'DD/MM/YYYY' | 'DD MMM YYYY' | 'YYYY-MM-DD';
  operatingHours: string;
  holidayDates: string[];
  refPrefixes: {
    client: string;
    event: string;
    dish: string;
    proposal: string;
    ingredient: string;
    po: string;
    kitchen: string;
    invoice: string;
  };
  lowStockThresholdDays: number;
  expiryWarningDays: number;
  theme: 'light' | 'dark';
  activeRole: RoleId;
  activeBranchId: string | 'all';
  language: 'en-IN' | 'ta-IN';
  notificationsEnabled: boolean;
  demoDisclaimerAccepted: boolean;
}

export interface StoreData {
  schemaVersion: number;
  clients: Client[];
  events: CateringEvent[];
  dishes: DishRecipe[];
  proposals: MenuProposal[];
  ingredients: IngredientBatch[];
  stockMovements: StockMovement[];
  purchaseOrders: PurchaseOrder[];
  kitchenTasks: KitchenTask[];
  invoices: Invoice[];
  branches: Branch[];
  staff: StaffMember[];
  suppliers: Supplier[];
  activityLog: ActivityLog[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
