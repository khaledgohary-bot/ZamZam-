
import { WarehouseType, StockItem } from './types';

export const WAREHOUSES = [
  { id: '1', name: WarehouseType.ALUMINUM, icon: '🏭', color: 'bg-gradient-to-br from-blue-500 to-blue-700 shadow-blue-500/40' },
  { id: '2', name: WarehouseType.PRODUCTION_SUPPLIES, icon: '📦', color: 'bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-indigo-500/40' },
  { id: '3', name: WarehouseType.GALVANIZED_SHEET, icon: '🛡️', color: 'bg-gradient-to-br from-slate-500 to-slate-700 shadow-slate-500/40' },
  { id: '4', name: WarehouseType.BLACK_SHEET, icon: '🌑', color: 'bg-gradient-to-br from-zinc-700 to-zinc-900 shadow-zinc-900/40' },
  { id: '5', name: WarehouseType.STAINLESS, icon: '💎', color: 'bg-gradient-to-br from-gray-300 to-gray-500 shadow-gray-400/40' },
  { id: '6', name: WarehouseType.PAINT_CHEMICALS, icon: '⚗️', color: 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-500/40' },
  { id: '7', name: WarehouseType.MAINTENANCE, icon: '⚙️', color: 'bg-gradient-to-br from-amber-500 to-amber-700 shadow-amber-500/40' },
  { id: '8', name: WarehouseType.TOOLS, icon: '⚒️', color: 'bg-gradient-to-br from-orange-500 to-orange-700 shadow-orange-500/40' },
  { id: '9', name: WarehouseType.ADMIN_AFFAIRS, icon: '🏛️', color: 'bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-emerald-500/40' },
];

export const SUGGESTED_UNITS = ['قطعة', 'متر', 'لوح', 'كيلو', 'لتر', 'طقم', 'كرتونة', 'جالون'];

export const INITIAL_DATA: StockItem[] = [
  { id: 'i1', code: 'ALU-001', name: 'قطاع ألومنيوم 4سم', warehouse: WarehouseType.ALUMINUM, quantity: 150, unit: 'متر', reorderPoint: 20, price: 450, dateAdded: Date.now(), lastUpdated: Date.now() },
  { id: 'i2', code: 'SUP-001', name: 'براغي تجميع صاج', warehouse: WarehouseType.PRODUCTION_SUPPLIES, quantity: 5000, unit: 'قطعة', reorderPoint: 500, price: 0.75, dateAdded: Date.now(), lastUpdated: Date.now() },
  { id: 'i3', code: 'GAL-001', name: 'لوح صاج مجلفن 1.5مم', warehouse: WarehouseType.GALVANIZED_SHEET, quantity: 45, unit: 'لوح', reorderPoint: 10, price: 1200, dateAdded: Date.now(), lastUpdated: Date.now() },
];
