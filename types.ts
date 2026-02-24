
export enum WarehouseType {
  ALUMINUM = 'الالومنيوم',
  PRODUCTION_SUPPLIES = 'مستلزمات الإنتاج',
  GALVANIZED_SHEET = 'الصاج المجلفن',
  BLACK_SHEET = 'الصاج الاسود',
  STAINLESS = 'الاستنلس',
  PAINT_CHEMICALS = 'بودرة الدهان والكيماويات',
  MAINTENANCE = 'الصيانة',
  TOOLS = 'العدد والالات',
  ADMIN_AFFAIRS = 'الشئون الادارية'
}

export enum TransactionType {
  ADD = 'إضافة',
  ISSUE = 'صرف',
  RETURN_TO_WH = 'ارتجاع للمخزن',
  RETURN_TO_SUPPLIER = 'ارتجاع للمورد'
}

export interface StockItem {
  id: string;
  code: string;
  name: string;
  warehouse: WarehouseType;
  quantity: number;
  unit: string;
  reorderPoint: number;
  price: number; // For ERP Valuation
  productUsage?: string;
  dateAdded: number;
  lastUpdated: number;
  supplierId?: string;
}

export interface Transaction {
  id: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  warehouse: WarehouseType;
  type: TransactionType;
  quantity: number;
  priceAtTime: number;
  purchasePrice?: number; // سعر الشراء الفعلي من المورد
  date: number;
  notes?: string;
  user: string;
  receiptNumber?: string;
  voucherNumber?: string; // رقم إذن الصرف
  purchaseOrderNumber?: string;
  supplierName?: string;
  invoiceNumber?: string;
}

export interface AppState {
  inventory: StockItem[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  category: string;
  rating: number; // 1-5
  notes?: string;
}

export interface AdvancedFilters {
  warehouse: string;
  minQty: string;
  maxQty: string;
  minPrice: string;
  maxPrice: string;
}
