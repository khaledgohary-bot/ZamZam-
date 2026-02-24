
import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import Fuse from 'fuse.js';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { WarehouseType, TransactionType, StockItem, Transaction, AppState, Supplier } from './types';
import { WAREHOUSES, INITIAL_DATA, SUGGESTED_UNITS } from './constants';
import { getInventoryInsights } from './services/geminiService';

// مكون رأس الصفحة الاحترافي
const Header: React.FC<{ 
  title: string; 
  onBack?: () => void; 
  showSearch?: boolean; 
  searchValue?: string; 
  onSearchChange?: (v: string) => void;
  onScanClick?: () => void;
}> = ({ title, onBack, showSearch, searchValue, onSearchChange, onScanClick }) => (
  <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3 shadow-sm">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-3">
        {onBack ? (
          <button onClick={onBack} className="p-2 -mr-2 text-slate-600 hover:bg-slate-100 rounded-full transition-transform active:scale-90">
            <svg className="w-6 h-6 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
          </button>
        ) : (
          <div className="w-12 h-12 bg-white rounded-2xl shadow-md border border-slate-100 flex items-center justify-center overflow-hidden p-1">
            <img src="https://i.ibb.co/v4S0X0Y/zamzam-logo.png" className="w-full h-full object-contain" alt="Logo" referrerPolicy="no-referrer" />
          </div>
        )}
        <div>
          <h1 className="text-lg font-black text-slate-800 tracking-tight leading-none">{title}</h1>
          <div className="mt-1 flex flex-col">
            <p className="text-[9px] text-blue-600 font-bold tracking-widest uppercase">ZamZam for Industry Engineering</p>
            <p className="text-[7px] text-slate-400 font-bold tracking-tight uppercase leading-none mt-0.5">Dev: Khaled El Gohary</p>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="text-left hidden xs:block">
          <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tighter">مدير المستودعات</p>
          <p className="text-[11px] font-black text-slate-700">أحمد محمود</p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-white font-black text-sm shadow-[0_4px_12px_rgba(0,0,0,0.3)] border-2 border-white">
          AM
        </div>
      </div>
    </div>
    {showSearch && (
      <div className="relative mt-2 flex gap-2">
        <div className="relative flex-1">
          <input 
            type="text" 
            placeholder="ابحث بالكود، الاسم، أو المنتج..." 
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="w-full bg-slate-100 border-none rounded-2xl py-3 pr-10 pl-4 text-xs font-bold focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
          />
          <svg className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <button 
          onClick={onScanClick}
          className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg shadow-blue-500/30 active:scale-90 transition-transform flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
          </svg>
        </button>
      </div>
    )}
  </header>
);

// شريط التنقل السفلي
const BottomNav: React.FC<{ activeTab: string; setActiveTab: (tab: string) => void }> = ({ activeTab, setActiveTab }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-3 flex justify-between items-center z-50 safe-area-bottom shadow-[0_-8px_30px_rgb(0,0,0,0.06)] overflow-x-auto no-scrollbar">
    <NavItem icon="📊" label="الرئيسية" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
    <NavItem icon="🏢" label="المخازن" active={activeTab === 'warehouses'} onClick={() => setActiveTab('warehouses')} />
    <NavItem icon="🤝" label="الموردين" active={activeTab === 'suppliers'} onClick={() => setActiveTab('suppliers')} />
    <NavItem icon="🔍" label="بحث" active={activeTab === 'search'} onClick={() => setActiveTab('search')} />
    <NavItem icon="📋" label="الجرد" active={activeTab === 'audit'} onClick={() => setActiveTab('audit')} />
    <NavItem icon="📜" label="السجل" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
    <NavItem icon="🤖" label="الذكاء" active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} />
  </nav>
);

const NavItem: React.FC<{ icon: string; label: string; active: boolean; onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>
    <span className={`text-xl transition-all duration-300 ${active ? 'scale-125 transform -translate-y-1 drop-shadow-lg' : ''}`}>{icon}</span>
    <span className={`text-[9px] font-black ${active ? 'opacity-100' : 'opacity-70'}`}>{label}</span>
  </button>
);

// مكون ماسح الباركود
const BarcodeScanner: React.FC<{ onScan: (decodedText: string) => void; onClose: () => void }> = ({ onScan, onClose }) => {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );

    scanner.render(
      (decodedText) => {
        onScan(decodedText);
        scanner.clear();
      },
      (error) => {
        // console.warn(error);
      }
    );

    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] overflow-hidden shadow-2xl relative">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-black text-slate-800">ماسح الباركود</h2>
          <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div id="reader" className="w-full aspect-square bg-slate-100"></div>
        <div className="p-6 bg-slate-50 text-center">
          <p className="text-xs font-bold text-slate-500">وجه الكاميرا نحو الباركود الخاص بالصنف</p>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseType | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showNewItemForm, setShowNewItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [activeTransactionType, setActiveTransactionType] = useState<TransactionType>(TransactionType.ADD);
  const [globalSearch, setGlobalSearch] = useState('');
  
  // حفظ البيانات محلياً
  const [inventory, setInventory] = useState<StockItem[]>(() => {
    const saved = localStorage.getItem('erp_v2_inventory');
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  });
  
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('erp_v2_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('erp_v2_suppliers');
    return saved ? JSON.parse(saved) : [];
  });

  const [aiInsights, setAiInsights] = useState<string>('جاري تحليل المؤشرات الاستراتيجية للمخزون...');

  useEffect(() => {
    localStorage.setItem('erp_v2_inventory', JSON.stringify(inventory));
    localStorage.setItem('erp_v2_transactions', JSON.stringify(transactions));
    localStorage.setItem('erp_v2_suppliers', JSON.stringify(suppliers));
  }, [inventory, transactions, suppliers]);

  useEffect(() => {
    if (activeTab === 'ai') {
      getInventoryInsights({ inventory, transactions, suppliers }).then(setAiInsights);
    }
  }, [activeTab, inventory, transactions]);

  const handleTransaction = (data: Partial<Transaction> & { itemId: string; quantity: number; type: TransactionType; id?: string }) => {
    setInventory(prevInventory => {
      // إذا كان تعديلاً لحركة سابقة، يجب أولاً عكس تأثير الحركة القديمة
      let currentInventory = [...prevInventory];
      if (data.id) {
        const oldTrans = transactions.find(t => t.id === data.id);
        if (oldTrans) {
          const revertQty = (oldTrans.type === TransactionType.ADD || oldTrans.type === TransactionType.RETURN_TO_WH) ? -oldTrans.quantity : oldTrans.quantity;
          currentInventory = currentInventory.map(i => 
            i.id === oldTrans.itemId ? { ...i, quantity: Math.max(0, i.quantity + revertQty) } : i
          );
        }
      }

      const item = currentInventory.find(i => i.id === data.itemId);
      if (!item) return prevInventory;

      const qtyChange = (data.type === TransactionType.ADD || data.type === TransactionType.RETURN_TO_WH) ? data.quantity : -data.quantity;
      
      const transactionToSave: Transaction = {
        id: data.id || Math.random().toString(36).substr(2, 9),
        itemId: item.id,
        itemCode: item.code,
        itemName: item.name,
        warehouse: item.warehouse,
        type: data.type,
        quantity: data.quantity,
        priceAtTime: item.price,
        purchasePrice: data.purchasePrice,
        date: data.id ? (transactions.find(t => t.id === data.id)?.date || Date.now()) : Date.now(),
        notes: data.notes || '',
        user: 'أحمد محمود',
        receiptNumber: data.receiptNumber,
        voucherNumber: data.voucherNumber,
        purchaseOrderNumber: data.purchaseOrderNumber,
        supplierName: data.supplierName,
        invoiceNumber: data.invoiceNumber
      };

      if (data.id) {
        setTransactions(prevTransactions => prevTransactions.map(t => t.id === data.id ? transactionToSave : t));
      } else {
        setTransactions(prevTransactions => [transactionToSave, ...prevTransactions]);
      }

      return currentInventory.map(i => 
        i.id === item.id ? { ...i, quantity: Math.max(0, i.quantity + qtyChange), lastUpdated: Date.now() } : i
      );
    });
    
    setShowTransactionForm(false);
    setEditingTransaction(null);
  };

  const handleCreateNewItem = (data: Omit<StockItem, 'id' | 'lastUpdated'> & { id?: string }) => {
    if (data.id) {
      setInventory(prev => prev.map(item => item.id === data.id ? { ...item, ...data, lastUpdated: Date.now() } : item));
      setShowNewItemForm(false);
      setEditingItem(null);
      return;
    }

    const newItem: StockItem = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      lastUpdated: Date.now()
    };

    setInventory([...inventory, newItem]);
    
    if (data.quantity > 0) {
      const initialTrans: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        itemId: newItem.id,
        itemCode: newItem.code,
        itemName: newItem.name,
        warehouse: newItem.warehouse,
        type: TransactionType.ADD,
        quantity: data.quantity,
        priceAtTime: data.price,
        date: Date.now(),
        notes: 'رصيد افتتاحي (تأسيس صنف)',
        user: 'أحمد محمود'
      };
      setTransactions([initialTrans, ...transactions]);
    }
    setShowNewItemForm(false);
  };

  const handleImportItems = (items: Omit<StockItem, 'id' | 'lastUpdated'>[]) => {
    const newItems: StockItem[] = items.map(item => ({
      ...item,
      id: Math.random().toString(36).substr(2, 9),
      dateAdded: item.dateAdded || Date.now(),
      lastUpdated: Date.now()
    }));

    setInventory(prev => [...prev, ...newItems]);
    
    const newTransactions: Transaction[] = newItems
      .filter(item => item.quantity > 0)
      .map(item => ({
        id: Math.random().toString(36).substr(2, 9),
        itemId: item.id,
        itemCode: item.code,
        itemName: item.name,
        warehouse: item.warehouse,
        type: TransactionType.ADD,
        quantity: item.quantity,
        priceAtTime: item.price,
        date: Date.now(),
        notes: 'رصيد افتتاحي (استيراد من اكسيل)',
        user: 'أحمد محمود'
      }));
    
    if (newTransactions.length > 0) {
      setTransactions(prev => [...newTransactions, ...prev]);
    }
    setShowNewItemForm(false);
  };

  const filteredInventory = useMemo(() => {
    if (!globalSearch) return inventory;
    
    const fuse = new Fuse(inventory, {
      keys: ['name', 'code', 'warehouse', 'productUsage'],
      threshold: 0.3, // Adjust this for more or less "fuzziness"
      distance: 100,
      includeScore: true
    });

    const results = fuse.search(globalSearch);
    return results.map(result => result.item);
  }, [inventory, globalSearch]);

  const renderContent = () => {
    if (showNewItemForm || editingItem) return <NewItemForm 
      onSubmit={handleCreateNewItem} 
      onImport={handleImportItems} 
      onCancel={() => { setShowNewItemForm(false); setEditingItem(null); }} 
      existingCodes={inventory.map(i => i.code)} 
      initialWarehouse={selectedWarehouse || WarehouseType.ALUMINUM} 
      suppliers={suppliers}
      item={editingItem || undefined}
    />;

    if (showTransactionForm || editingTransaction) return <TransactionForm 
      onSubmit={handleTransaction} 
      onCancel={() => { setShowTransactionForm(false); setEditingTransaction(null); }} 
      initialType={activeTransactionType} 
      inventory={inventory} 
      selectedWarehouse={selectedWarehouse}
      initialData={editingTransaction || undefined}
    />;
    
    if (selectedItemId) {
        const item = inventory.find(i => i.id === selectedItemId);
        const itemTransactions = transactions.filter(t => t.itemId === selectedItemId);
        return <StockCard 
          item={item!} 
          transactions={itemTransactions} 
          onBack={() => setSelectedItemId(null)} 
          suppliers={suppliers} 
          onEdit={() => setEditingItem(item!)}
        />;
    }

    if (selectedWarehouse) return <WarehouseDetail 
      warehouse={selectedWarehouse} 
      items={filteredInventory.filter(i => i.warehouse === selectedWarehouse)} 
      onBack={() => setSelectedWarehouse(null)}
      onAction={(type) => { setActiveTransactionType(type); setShowTransactionForm(true); }}
      onAddNew={() => setShowNewItemForm(true)}
      onSelectItem={setSelectedItemId}
    />;

    switch (activeTab) {
      case 'home': return <Dashboard state={{ inventory, transactions, suppliers } as AppState} onQuickAction={(type) => { setActiveTransactionType(type); setShowTransactionForm(true); }} onAddNew={() => setShowNewItemForm(true)} onSelectItem={setSelectedItemId} />;
      case 'warehouses': return <WarehouseGrid onSelect={setSelectedWarehouse} inventory={inventory} />;
      case 'suppliers': return <SupplierManagement suppliers={suppliers} setSuppliers={setSuppliers} inventory={inventory} />;
      case 'search': return <AdvancedSearch inventory={inventory} onSelectItem={setSelectedItemId} />;
      case 'audit': return <InventoryAudit inventory={inventory} transactions={transactions} />;
      case 'history': return <TransactionHistory transactions={transactions} onEdit={setEditingTransaction} />;
      case 'ai': return <AiInsights content={aiInsights} />;
      default: return <Dashboard state={{ inventory, transactions }} onQuickAction={() => {}} onAddNew={() => {}} onSelectItem={setSelectedItemId} />;
    }
  };

  return (
    <div className="min-h-screen pb-24 bg-slate-50 overflow-x-hidden font-['Tajawal'] relative">
      {/* خلفية مائية بشعار الشركة */}
      <div 
        className="fixed inset-0 z-0 opacity-[0.04] pointer-events-none flex items-center justify-center p-20"
        style={{ 
          backgroundImage: `url('https://i.ibb.co/v4S0X0Y/zamzam-logo.png')`, 
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'contain'
        }}
      />
      
      <div className="relative z-10">
        <Header 
          title={selectedItemId ? 'كارت الصنف' : selectedWarehouse ? selectedWarehouse : showTransactionForm ? 'سند حركة مخزنية' : showNewItemForm ? 'إضافة صنف جديد' : 'مخزن الخامات'} 
          onBack={selectedItemId || selectedWarehouse || showTransactionForm || showNewItemForm ? () => { setSelectedItemId(null); setSelectedWarehouse(null); setShowTransactionForm(false); setShowNewItemForm(false); } : undefined}
          showSearch={!showTransactionForm && !showNewItemForm && !selectedItemId}
          searchValue={globalSearch}
          onSearchChange={setGlobalSearch}
          onScanClick={() => setShowScanner(true)}
        />
        <main className="p-4 space-y-4 max-w-md mx-auto">
          {renderContent()}
        </main>
        {!(showTransactionForm || showNewItemForm || editingItem || editingTransaction) && <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />}
        {showScanner && (
          <BarcodeScanner 
            onScan={(code) => {
              setGlobalSearch(code);
              setShowScanner(false);
            }} 
            onClose={() => setShowScanner(false)} 
          />
        )}
      </div>
    </div>
  );
}

// لوحة التحكم المركزية
const Dashboard: React.FC<{ state: AppState; onQuickAction: (t: TransactionType) => void; onAddNew: () => void; onSelectItem: (id: string) => void }> = ({ state, onQuickAction, onAddNew, onSelectItem }) => {
  const totalValue = state.inventory.reduce((acc, curr) => acc + (curr.quantity * curr.price), 0);
  const lowStockItems = state.inventory.filter(i => i.quantity <= i.reorderPoint);
  
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* الوضع المالي للمخزون */}
      <section className="relative overflow-hidden bg-slate-900 rounded-[2.5rem] p-6 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/30 blur-[70px] rounded-full -mr-10 -mt-10" />
        {/* إضافة الشعار كخلفية خفيفة للكارت */}
        <img 
          src="https://i.ibb.co/v4S0X0Y/zamzam-logo.png" 
          className="absolute -left-10 -bottom-10 w-40 h-40 opacity-10 pointer-events-none rotate-12"
          alt=""
          referrerPolicy="no-referrer"
        />
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <div>
              <p className="text-blue-300 text-[9px] font-black uppercase tracking-widest opacity-80">إجمالي قيمة الأصول المخزنية</p>
              <h2 className="text-3xl font-black mt-1 tracking-tight">
                {totalValue.toLocaleString('ar-EG')} <span className="text-xs font-bold opacity-50">ج.م</span>
              </h2>
            </div>
            <button onClick={onAddNew} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl backdrop-blur-md border border-white/10 shadow-lg transition-colors">
              <span className="text-sm">➕ صنف</span>
            </button>
          </div>
          
          <div className="grid grid-cols-4 gap-2">
            <StatBox label="الأصناف" value={state.inventory.length} color="text-white" />
            <StatBox label="النواقص" value={lowStockItems.length} color="text-rose-400" />
            <StatBox label="الموردين" value={state.suppliers.length} color="text-emerald-400" />
            <StatBox label="عمليات" value={state.transactions.filter(t => new Date(t.date).toDateString() === new Date().toDateString()).length} color="text-blue-300" />
          </div>
        </div>
      </section>

      {/* أزرار الإجراءات الاستراتيجية */}
      <div className="grid grid-cols-4 gap-3 px-1">
        <ActionBtn icon="📥" label="إضافة" onClick={() => onQuickAction(TransactionType.ADD)} color="bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-blue-500/30" />
        <ActionBtn icon="📤" label="صرف" onClick={() => onQuickAction(TransactionType.ISSUE)} color="bg-gradient-to-b from-slate-700 to-slate-900 text-white shadow-slate-900/30" />
        <ActionBtn icon="🔙" label="مرتجع م" onClick={() => onQuickAction(TransactionType.RETURN_TO_WH)} color="bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-emerald-500/30" />
        <ActionBtn icon="🚛" label="مرتجع و" onClick={() => onQuickAction(TransactionType.RETURN_TO_SUPPLIER)} color="bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-rose-500/30" />
      </div>

      {/* التنبيهات الذكية */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">مؤشرات النواقص (Alerts)</h3>
          <span className="text-[10px] bg-rose-50 text-rose-600 px-3 py-1 rounded-full font-black animate-pulse">{lowStockItems.length} تنبيه حرج</span>
        </div>
        <div className="space-y-2">
          {lowStockItems.length > 0 ? lowStockItems.slice(0, 3).map(item => (
            <div key={item.id} onClick={() => onSelectItem(item.id)} className="bg-white p-4 rounded-2xl shadow-sm border-r-4 border-rose-500 flex items-center gap-4 transition-transform active:scale-[0.98]">
              <div className="flex-1">
                <p className="text-xs font-black text-slate-800">{item.name}</p>
                <div className="flex gap-2 items-center mt-1">
                  <span className="text-[9px] font-mono font-bold text-slate-400">{item.code}</span>
                  <span className="text-[9px] text-slate-500 font-bold">• {item.warehouse}</span>
                </div>
              </div>
              <div className="text-left bg-rose-50 px-3 py-2 rounded-xl">
                <p className="text-sm font-black text-rose-600 leading-none">{item.quantity}</p>
                <p className="text-[8px] font-bold text-rose-400 mt-1">حد: {item.reorderPoint}</p>
              </div>
            </div>
          )) : (
            <div className="bg-emerald-50 p-6 rounded-[2rem] text-center border border-emerald-100 flex flex-col items-center shadow-inner">
               <span className="text-2xl drop-shadow-md">✅</span>
               <p className="text-xs font-black text-emerald-700 mt-2">كافة مستويات المخزون ضمن نطاق الأمان</p>
            </div>
          )}
        </div>
      </section>

      {/* تذييل المبرمج */}
      <section className="pt-6 pb-2 text-center opacity-40">
        <div className="h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent w-full mb-4" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Designed & Developed By</p>
        <p className="text-xs font-bold text-blue-700 mt-1">Khaled El Gohary</p>
      </section>
    </div>
  );
};

// كارت الصنف التفصيلي
const StockCard: React.FC<{ item: StockItem; transactions: Transaction[]; onBack: () => void; suppliers?: Supplier[] }> = ({ item, transactions, onBack, suppliers }) => {
    const itemSupplier = suppliers?.find(s => s.id === item.supplierId);
    const stats = useMemo(() => {
        const opening = transactions.find(t => t.notes?.includes('رصيد'))?.quantity || 0;
        const adds = transactions.filter(t => t.type === TransactionType.ADD && !t.notes?.includes('رصيد')).reduce((a, b) => a + b.quantity, 0);
        const issues = transactions.filter(t => t.type === TransactionType.ISSUE).reduce((a, b) => a + b.quantity, 0);
        const retWh = transactions.filter(t => t.type === TransactionType.RETURN_TO_WH).reduce((a, b) => a + b.quantity, 0);
        const retSupp = transactions.filter(t => t.type === TransactionType.RETURN_TO_SUPPLIER).reduce((a, b) => a + b.quantity, 0);
        
        return { opening, adds, issues, retWh, retSupp, current: (opening + adds + retWh) - (issues + retSupp) };
    }, [transactions]);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header Info */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center text-white text-2xl shadow-xl drop-shadow-md">📦</div>
                    <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-black text-slate-800">{item.name}</h2>
                            {item.quantity <= item.reorderPoint && (
                                <span className="bg-rose-100 text-rose-600 text-[8px] font-black px-2 py-1 rounded-full animate-pulse border border-rose-200">نقص مخزون ⚠️</span>
                            )}
                        </div>
                        <p className="text-[10px] font-mono font-bold text-slate-400 tracking-widest">{item.code}</p>
                        {itemSupplier && (
                            <p className="text-[9px] font-black text-blue-600 mt-1 flex items-center gap-1">
                                <span>🤝 المورد:</span>
                                <span>{itemSupplier.name}</span>
                            </p>
                        )}
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                    <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase">المخزن</p>
                        <p className="text-xs font-black text-slate-700">{item.warehouse}</p>
                    </div>
                    <div className="text-left">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">حد الطلب</p>
                        <p className="text-xs font-black text-rose-600">{item.reorderPoint} {item.unit}</p>
                    </div>
                </div>
                <div className="pt-4 border-t border-slate-50 flex justify-between items-center">
                    <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase">تاريخ الإضافة</p>
                        <p className="text-[10px] font-black text-slate-600">{new Date(item.dateAdded).toLocaleDateString('ar-EG')}</p>
                    </div>
                    <div className="text-left">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">آخر تحديث</p>
                        <p className="text-[10px] font-black text-slate-600">{new Date(item.lastUpdated).toLocaleDateString('ar-EG')}</p>
                    </div>
                </div>
            </div>

            {/* Calculations Grid */}
            <div className="grid grid-cols-2 gap-3">
                <CardMetric label="رصيد افتتاح" value={stats.opening} unit={item.unit} color="text-slate-600" />
                <CardMetric 
                    label="الرصيد الحالى" 
                    value={stats.current} 
                    unit={item.unit} 
                    color={item.quantity <= item.reorderPoint ? "text-rose-700 font-black bg-rose-50 border-rose-200" : "text-blue-700 font-black bg-blue-50"} 
                />
                <CardMetric label="إجمالي الإضافات" value={stats.adds} unit={item.unit} color="text-emerald-600" />
                <CardMetric label="إجمالي الصرفيات" value={stats.issues} unit={item.unit} color="text-orange-600" />
                <CardMetric label="مرتجع للمخزن" value={stats.retWh} unit={item.unit} color="text-blue-500" />
                <CardMetric label="مرتجع للمورد" value={stats.retSupp} unit={item.unit} color="text-rose-500" />
            </div>

            {/* Recent Ledger */}
            <div className="bg-white rounded-[2rem] p-5 shadow-sm border border-slate-100">
                <h3 className="text-xs font-black text-slate-400 mb-4 uppercase tracking-widest">تاريخ الحركات</h3>
                <div className="space-y-4">
                    {transactions.map(t => (
                        <div key={t.id} className="flex justify-between items-center border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                            <div>
                                <p className="text-xs font-black text-slate-700">{t.type}</p>
                                <p className="text-[9px] text-slate-400">{new Date(t.date).toLocaleDateString('ar-EG')}</p>
                                {t.purchasePrice && (
                                  <p className="text-[8px] font-bold text-blue-600 mt-0.5">سعر الشراء: {t.purchasePrice} ج</p>
                                )}
                            </div>
                            <div className="text-left">
                                <p className="text-sm font-black text-slate-800">{t.quantity}</p>
                                <p className="text-[8px] text-slate-400">{t.user}</p>
                            </div>
                        </div>
                    ))}
                    {transactions.length === 0 && <p className="text-center py-4 text-xs text-slate-300">لا يوجد سجل حركات</p>}
                </div>
            </div>
        </div>
    );
};

const CardMetric: React.FC<{ label: string; value: number; unit: string; color: string }> = ({ label, value, unit, color }) => (
    <div className={`p-4 rounded-2xl border border-slate-100 bg-white shadow-sm flex flex-col items-center justify-center text-center ${color.includes('bg-') ? color : ''}`}>
        <p className="text-[9px] font-bold text-slate-400 mb-1">{label}</p>
        <p className={`text-xl font-black ${color.split(' ').find(c => c.startsWith('text-'))}`}>{value}</p>
        <p className="text-[8px] font-bold opacity-40">{unit}</p>
    </div>
);

// مكون الجرد السنوي
const InventoryAudit: React.FC<{ inventory: StockItem[]; transactions: Transaction[] }> = ({ inventory, transactions }) => {
  const currentYear = new Date().getFullYear();
  const startOfYear = new Date(currentYear, 0, 1).getTime();
  const [warehouseFilter, setWarehouseFilter] = useState<string>('الكل');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'current'>('name');

  const auditData = useMemo(() => {
    let data = inventory.map(item => {
      const itemTransactions = transactions.filter(t => t.itemId === item.id && t.date >= startOfYear);
      
      const opening = transactions.find(t => t.itemId === item.id && t.notes?.includes('رصيد'))?.quantity || 0;
      const adds = itemTransactions.filter(t => t.type === TransactionType.ADD && !t.notes?.includes('رصيد')).reduce((a, b) => a + b.quantity, 0);
      const issues = itemTransactions.filter(t => t.type === TransactionType.ISSUE).reduce((a, b) => a + b.quantity, 0);
      const retWh = itemTransactions.filter(t => t.type === TransactionType.RETURN_TO_WH).reduce((a, b) => a + b.quantity, 0);
      const retSupp = itemTransactions.filter(t => t.type === TransactionType.RETURN_TO_SUPPLIER).reduce((a, b) => a + b.quantity, 0);
      
      return {
        code: item.code,
        name: item.name,
        warehouse: item.warehouse,
        unit: item.unit,
        opening,
        adds,
        issues,
        retWh,
        retSupp,
        current: (opening + adds + retWh) - (issues + retSupp)
      };
    });

    // Filtering
    if (warehouseFilter !== 'الكل') {
      data = data.filter(d => d.warehouse === warehouseFilter);
    }

    // Sorting
    data.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
      if (sortBy === 'code') return a.code.localeCompare(b.code);
      if (sortBy === 'current') return b.current - a.current;
      return 0;
    });

    return data;
  }, [inventory, transactions, startOfYear, warehouseFilter, sortBy]);

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(auditData.map(d => ({
      'كود الصنف': d.code,
      'اسم الصنف': d.name,
      'المخزن': d.warehouse,
      'الوحدة': d.unit,
      'رصيد أول المدة': d.opening,
      'إجمالي الإضافات': d.adds,
      'إجمالي الصرفيات': d.issues,
      'مرتجع للمخزن': d.retWh,
      'مرتجع للمورد': d.retSupp,
      'الرصيد الحالي': d.current
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "تقرير الجرد");
    XLSX.writeFile(wb, `تقرير_الجرد_${currentYear}.xlsx`);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-sm font-black text-slate-800">تقرير الجرد السنوي</h2>
            <p className="text-[10px] font-bold text-slate-400">من 1 يناير {currentYear} حتى اليوم</p>
          </div>
          <button 
            onClick={exportToExcel}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-lg shadow-emerald-500/30 active:scale-95 transition-all flex items-center gap-2"
          >
            <span>📊 Excel</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1">تصفية بالمخزن</label>
            <select 
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black focus:ring-2 focus:ring-blue-500"
            >
              <option value="الكل">كل المخازن</option>
              {Object.values(WarehouseType).map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1">ترتيب حسب</label>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black focus:ring-2 focus:ring-blue-500"
            >
              <option value="name">الاسم</option>
              <option value="code">الكود</option>
              <option value="current">الكمية الحالية</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {auditData.length > 0 ? auditData.map((item, idx) => (
          <div key={idx} className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 space-y-3">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="text-[10px] font-mono font-bold text-slate-400">{item.code}</p>
                <h3 className="text-xs font-black text-slate-800 leading-tight">{item.name}</h3>
              </div>
              <span className="text-[9px] bg-blue-50 text-blue-600 px-2 py-1 rounded-lg font-black shrink-0">{item.warehouse}</span>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <AuditStat label="رصيد أول" value={item.opening} color="text-slate-500" />
              <AuditStat label="إضافات" value={item.adds} color="text-emerald-600" />
              <AuditStat label="صرفيات" value={item.issues} color="text-orange-600" />
              <AuditStat label="مرتجع م" value={item.retWh} color="text-blue-500" />
              <AuditStat label="مرتجع و" value={item.retSupp} color="text-rose-500" />
              <AuditStat label="الحالي" value={item.current} color="text-blue-700 font-black" bg="bg-blue-50" />
            </div>
          </div>
        )) : (
          <div className="bg-white p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
            <p className="text-slate-300 font-black text-xs">لا توجد بيانات مطابقة للبحث</p>
          </div>
        )}
      </div>
    </div>
  );
};

const AuditStat: React.FC<{ label: string; value: number; color: string; bg?: string }> = ({ label, value, color, bg }) => (
  <div className={`p-2 rounded-xl text-center ${bg || 'bg-slate-50'}`}>
    <p className="text-[8px] font-bold text-slate-400 uppercase mb-0.5">{label}</p>
    <p className={`text-[10px] font-black ${color}`}>{value}</p>
  </div>
);

// مكونات صغيرة للوحة التحكم
const StatBox: React.FC<{ label: string; value: number | string; color: string }> = ({ label, value, color }) => (
  <div className="bg-white/5 p-3 rounded-2xl backdrop-blur-sm border border-white/5 text-center shadow-inner">
    <p className="text-[8px] font-bold opacity-60 uppercase mb-1 truncate">{label}</p>
    <p className={`text-lg font-black ${color} drop-shadow-sm`}>{value}</p>
  </div>
);

const ActionBtn: React.FC<{ icon: string; label: string; onClick: () => void; color: string }> = ({ icon, label, onClick, color }) => (
  <button onClick={onClick} className={`${color} flex flex-col items-center justify-center p-4 rounded-3xl gap-2 transition-all active:scale-90 shadow-xl group overflow-hidden relative`}>
    <span className="text-2xl transition-transform group-hover:scale-110 drop-shadow-md z-10">{icon}</span>
    <span className="text-[9px] font-black tracking-tighter uppercase whitespace-nowrap z-10">{label}</span>
  </button>
);

// شبكة المخازن
const WarehouseGrid: React.FC<{ onSelect: (w: WarehouseType) => void; inventory: StockItem[] }> = ({ onSelect, inventory }) => {
  const [search, setSearch] = useState('');

  const filteredWarehouses = useMemo(() => {
    if (!search) return WAREHOUSES;
    return WAREHOUSES.filter(w => 
      w.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-10">
      <div className="relative">
        <input 
          type="text" 
          placeholder="ابحث عن مخزن..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-2xl py-3 pr-10 pl-4 text-xs font-bold focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
        />
        <svg className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {filteredWarehouses.map(w => {
          const warehouseItems = inventory.filter(i => i.warehouse === w.name);
          const val = warehouseItems.reduce((a, b) => a + (b.quantity * b.price), 0);
          return (
            <button 
              key={w.id} 
              onClick={() => onSelect(w.name as WarehouseType)}
              className="bg-white p-5 rounded-[2.5rem] shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100 text-right flex flex-col gap-5 active:ring-4 active:ring-blue-100 transition-all hover:translate-y-[-4px] hover:shadow-xl group"
            >
              <div className={`${w.color} w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-xl shadow-current/30 text-white transition-transform group-hover:scale-110 drop-shadow-lg`}>
                {w.icon}
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-800 leading-tight">{w.name}</h4>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span>أصناف:</span>
                    <span className="text-slate-700">{warehouseItems.length}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-black text-blue-600">
                    <span>القيمة:</span>
                    <span>{val > 1000 ? `${(val/1000).toFixed(1)}k` : val} ج</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      
      {filteredWarehouses.length === 0 && (
        <div className="bg-white p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
          <p className="text-slate-300 font-black text-xs">لا يوجد مخازن تطابق بحثك</p>
        </div>
      )}
    </div>
  );
};

// تفاصيل المخزن المختار
const WarehouseDetail: React.FC<{ warehouse: WarehouseType; items: StockItem[]; onBack: () => void; onAction: (t: TransactionType) => void; onAddNew: () => void; onSelectItem: (id: string) => void }> = ({ items, onAction, onAddNew, onSelectItem }) => (
  <div className="space-y-5 animate-in slide-in-from-left-4 duration-300">
    <div className="flex gap-3">
      <button onClick={() => onAction(TransactionType.ADD)} className="flex-1 bg-gradient-to-br from-blue-500 to-blue-700 text-white p-5 rounded-2xl text-xs font-black shadow-xl shadow-blue-500/30 active:scale-95 transition-transform">توريد مخزني +</button>
      <button onClick={() => onAction(TransactionType.ISSUE)} className="flex-1 bg-gradient-to-br from-slate-700 to-slate-900 text-white p-5 rounded-2xl text-xs font-black shadow-xl shadow-slate-900/30 active:scale-95 transition-transform">أمر صرف -</button>
    </div>
    
    <div className="flex justify-between items-center px-2">
      <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">قائمة الجرد الحالية</h3>
      <button onClick={onAddNew} className="text-blue-600 text-[10px] font-black bg-blue-50 px-4 py-2 rounded-full hover:bg-blue-100 transition-colors shadow-sm">+ صنف جديد</button>
    </div>

    <div className="space-y-3 pb-20">
      {items.length > 0 ? items.map(item => (
        <div key={item.id} onClick={() => onSelectItem(item.id)} className="bg-white p-5 rounded-[2rem] shadow-[0_4px_12px_rgba(0,0,0,0.02)] border border-slate-100 flex justify-between items-center group transition-all hover:shadow-md cursor-pointer active:scale-[0.98]">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg font-mono font-bold tracking-tight">{item.code}</span>
              <p className="font-black text-slate-800 text-sm leading-tight">{item.name}</p>
              {item.quantity <= item.reorderPoint && (
                <span className="text-[7px] bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded-md font-black animate-pulse">نقص مخزون</span>
              )}
            </div>
            <div className="flex gap-4 items-center mt-2">
               {item.productUsage && <p className="text-[9px] text-blue-500 font-bold bg-blue-50 px-2 py-0.5 rounded-full">استخدام: {item.productUsage}</p>}
               <p className="text-[9px] text-slate-400 font-bold">التكلفة: <span className="text-slate-600">{item.price} ج</span></p>
            </div>
          </div>
          <div className="text-left shrink-0 pl-4 border-r border-slate-100 ml-4">
            <p className={`text-2xl font-black ${item.quantity <= item.reorderPoint ? 'text-rose-600' : 'text-slate-800'}`}>{item.quantity}</p>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-tighter">{item.unit}</p>
          </div>
        </div>
      )) : (
        <div className="bg-white p-16 rounded-[3rem] border-2 border-dashed border-slate-200 text-center space-y-3 shadow-inner">
          <div className="text-4xl drop-shadow-lg">📭</div>
          <p className="text-slate-400 font-black text-sm">المخزن فارغ تماماً</p>
          <button onClick={onAddNew} className="text-blue-600 font-bold text-[10px] underline">إضافة أول صنف لهذا المخزن</button>
        </div>
      )}
    </div>
  </div>
);

// مكون البحث المتقدم
const AdvancedSearch: React.FC<{ inventory: StockItem[]; onSelectItem: (id: string) => void }> = ({ inventory, onSelectItem }) => {
  const [filters, setFilters] = useState({
    query: '',
    warehouse: 'الكل',
    minQty: '',
    maxQty: '',
    minPrice: '',
    maxPrice: ''
  });

  const filteredResults = useMemo(() => {
    return inventory.filter(item => {
      const matchesQuery = !filters.query || 
        item.name.includes(filters.query) || 
        item.code.includes(filters.query) || 
        item.productUsage?.includes(filters.query);
      
      const matchesWarehouse = filters.warehouse === 'الكل' || item.warehouse === filters.warehouse;
      
      const matchesQty = (!filters.minQty || item.quantity >= Number(filters.minQty)) &&
                         (!filters.maxQty || item.quantity <= Number(filters.maxQty));
      
      const matchesPrice = (!filters.minPrice || item.price >= Number(filters.minPrice)) &&
                          (!filters.maxPrice || item.price <= Number(filters.maxPrice));
      
      return matchesQuery && matchesWarehouse && matchesQty && matchesPrice;
    });
  }, [inventory, filters]);

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-20">
      {/* لوحة الفلاتر */}
      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
        <div className="relative">
          <input 
            type="text" 
            placeholder="ابحث بالاسم أو الكود..." 
            value={filters.query}
            onChange={(e) => setFilters({...filters, query: e.target.value})}
            className="w-full bg-slate-50 border-none rounded-2xl py-3 pr-10 pl-4 text-xs font-bold focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
          />
          <svg className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">المخزن</label>
            <select 
              value={filters.warehouse}
              onChange={(e) => setFilters({...filters, warehouse: e.target.value})}
              className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black focus:ring-2 focus:ring-blue-500"
            >
              <option value="الكل">كل المخازن</option>
              {Object.values(WarehouseType).map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">الكمية (من - إلى)</label>
            <div className="flex gap-2">
              <input 
                type="number" 
                placeholder="من" 
                value={filters.minQty}
                onChange={(e) => setFilters({...filters, minQty: e.target.value})}
                className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black text-center"
              />
              <input 
                type="number" 
                placeholder="إلى" 
                value={filters.maxQty}
                onChange={(e) => setFilters({...filters, maxQty: e.target.value})}
                className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black text-center"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">السعر (من - إلى)</label>
            <div className="flex gap-2">
              <input 
                type="number" 
                placeholder="من" 
                value={filters.minPrice}
                onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
                className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black text-center"
              />
              <input 
                type="number" 
                placeholder="إلى" 
                value={filters.maxPrice}
                onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black text-center"
              />
            </div>
          </div>
        </div>
      </div>

      {/* النتائج */}
      <div className="space-y-3">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">نتائج البحث ({filteredResults.length})</h3>
          <button 
            onClick={() => setFilters({ query: '', warehouse: 'الكل', minQty: '', maxQty: '', minPrice: '', maxPrice: '' })}
            className="text-[9px] font-black text-rose-500"
          >
            إعادة تعيين
          </button>
        </div>
        
        {filteredResults.length > 0 ? filteredResults.map(item => (
          <div key={item.id} onClick={() => onSelectItem(item.id)} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 flex justify-between items-center transition-all active:scale-[0.98]">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg font-mono font-bold">{item.code}</span>
                <p className="font-black text-slate-800 text-sm leading-tight">{item.name}</p>
              </div>
              <div className="flex gap-3 items-center mt-2">
                <span className="text-[8px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-black">{item.warehouse}</span>
                <p className="text-[9px] text-slate-400 font-bold">السعر: <span className="text-slate-700">{item.price} ج</span></p>
              </div>
            </div>
            <div className="text-left shrink-0 pl-4 border-r border-slate-50 ml-4">
              <p className="text-xl font-black text-slate-800 leading-none">{item.quantity}</p>
              <p className="text-[9px] text-slate-400 font-black uppercase">{item.unit}</p>
            </div>
          </div>
        )) : (
          <div className="bg-white p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
            <p className="text-slate-300 font-black text-xs">لا توجد نتائج تطابق هذه الفلاتر</p>
          </div>
        )}
      </div>
    </div>
  );
};

// سجل العمليات
const TransactionHistory: React.FC<{ transactions: Transaction[] }> = ({ transactions }) => {
  const [filters, setFilters] = useState({
    query: '',
    type: 'الكل',
    warehouse: 'الكل',
    startDate: '',
    endDate: ''
  });

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesQuery = !filters.query || t.itemName.toLowerCase().includes(filters.query.toLowerCase()) || t.itemCode.toLowerCase().includes(filters.query.toLowerCase());
      const matchesType = filters.type === 'الكل' || t.type === filters.type;
      const matchesWarehouse = filters.warehouse === 'الكل' || t.warehouse === filters.warehouse;
      
      const transactionDate = new Date(t.date).getTime();
      const start = filters.startDate ? new Date(filters.startDate).getTime() : 0;
      const end = filters.endDate ? new Date(filters.endDate).getTime() + 86400000 : Infinity; // +1 day to include the end date
      
      const matchesDate = transactionDate >= start && transactionDate <= end;

      return matchesQuery && matchesType && matchesWarehouse && matchesDate;
    });
  }, [transactions, filters]);

  return (
    <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 pb-20">
      {/* إحصائيات سريعة */}
      <div className="bg-slate-900 p-6 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full -mb-10 -mr-10" />
        <p className="text-[10px] font-black opacity-80 uppercase tracking-widest mb-1">إحصائيات السجل</p>
        <div className="flex justify-between items-end mt-2 relative z-10">
           <div>
              <p className="text-3xl font-black tracking-tight">{filteredTransactions.length}</p>
              <p className="text-[10px] font-bold opacity-70">حركة مطابقة</p>
           </div>
           <div className="flex gap-4">
             <div className="text-left">
                <p className="text-xl font-black text-blue-400">{filteredTransactions.filter(t => t.type === TransactionType.ADD).length}</p>
                <p className="text-[9px] font-bold opacity-70">وارد</p>
             </div>
             <div className="text-left">
                <p className="text-xl font-black text-orange-400">{filteredTransactions.filter(t => t.type === TransactionType.ISSUE).length}</p>
                <p className="text-[9px] font-bold opacity-70">صادر</p>
             </div>
           </div>
        </div>
      </div>

      {/* لوحة الفلاتر */}
      <div className="bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
        <div className="relative">
          <input 
            type="text" 
            placeholder="ابحث بالاسم أو الكود..." 
            value={filters.query}
            onChange={(e) => setFilters({...filters, query: e.target.value})}
            className="w-full bg-slate-50 border-none rounded-2xl py-3 pr-10 pl-4 text-xs font-bold focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
          />
          <svg className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">نوع الحركة</label>
            <select 
              value={filters.type}
              onChange={(e) => setFilters({...filters, type: e.target.value})}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black focus:ring-2 focus:ring-blue-500"
            >
              <option value="الكل">الكل</option>
              {Object.values(TransactionType).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">المخزن</label>
            <select 
              value={filters.warehouse}
              onChange={(e) => setFilters({...filters, warehouse: e.target.value})}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black focus:ring-2 focus:ring-blue-500"
            >
              <option value="الكل">الكل</option>
              {Object.values(WarehouseType).map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">من تاريخ</label>
            <input 
              type="date" 
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 mr-1 uppercase">إلى تاريخ</label>
            <input 
              type="date" 
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              className="w-full p-2 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
          </div>
        </div>
        
        <button 
          onClick={() => setFilters({ query: '', type: 'الكل', warehouse: 'الكل', startDate: '', endDate: '' })}
          className="w-full py-2 text-[9px] font-black text-rose-500 bg-rose-50 rounded-xl hover:bg-rose-100 transition-colors"
        >
          إعادة تعيين الفلاتر
        </button>
      </div>
      
      <div className="space-y-3">
        {filteredTransactions.length > 0 ? filteredTransactions.map(t => (
          <div key={t.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 flex items-center gap-5 transition-all hover:shadow-md">
            <div className={`w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center text-xl shadow-inner drop-shadow-sm ${
              t.type === TransactionType.ADD ? 'bg-blue-50 text-blue-600' : 
              t.type === TransactionType.ISSUE ? 'bg-slate-100 text-slate-800' : 
              'bg-emerald-50 text-emerald-600'
            }`}>
              {t.type === TransactionType.ADD ? '📥' : t.type === TransactionType.ISSUE ? '📤' : '↩️'}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <h5 className="font-black text-slate-800 text-sm leading-none">{t.itemName}</h5>
                <span className="text-[9px] font-bold text-slate-400">{new Date(t.date).toLocaleDateString('ar-EG')}</span>
              </div>
              {t.voucherNumber && <p className="text-[9px] font-black text-blue-600 mt-1">إذن صرف رقم: {t.voucherNumber}</p>}
              {t.receiptNumber && <p className="text-[9px] font-black text-emerald-600 mt-1">إذن إضافة رقم: {t.receiptNumber}</p>}
              <div className="flex justify-between items-end mt-2">
                <div>
                  <p className="text-[10px] text-slate-500 font-bold">{t.warehouse}</p>
                  <p className="text-[8px] text-slate-400 font-black mt-1">بواسطة: {t.user}</p>
                  {t.purchasePrice && <p className="text-[9px] font-black text-blue-700 mt-1">سعر الشراء: {t.purchasePrice} ج</p>}
                </div>
                <div className="text-left">
                  <p className="text-lg font-black text-slate-700 leading-none">{t.quantity}</p>
                  <p className={`text-[9px] font-black mt-1 ${
                    t.type === TransactionType.ADD ? 'text-blue-500' : 'text-slate-500'
                  }`}>{t.type}</p>
                </div>
              </div>
            </div>
          </div>
        )) : (
          <div className="bg-white p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
            <p className="text-slate-300 font-black text-xs">لا توجد حركات تطابق هذه الفلاتر</p>
          </div>
        )}
      </div>
    </div>
  );
};

// نموذج تسجيل حركة (إضافة/صرف) - محدث ليدعم صرف أصناف متعددة ورقم إذن الصرف
const TransactionForm: React.FC<{ onSubmit: (data: any) => void; onCancel: () => void; initialType: TransactionType; inventory: StockItem[]; selectedWarehouse: WarehouseType | null; }> = ({ onSubmit, onCancel, initialType, inventory, selectedWarehouse }) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [voucherNumber, setVoucherNumber] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ itemCode: '', itemName: '', quantity: '', itemId: '', purchasePrice: '' }]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleAddItem = () => {
    setItems([...items, { itemCode: '', itemName: '', quantity: '', itemId: '', purchasePrice: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = [...items];
    (newItems[index] as any)[field] = value;

    if (field === 'itemCode') {
      const found = inventory.find(i => i.code.toUpperCase() === value.toUpperCase());
      if (found) {
        newItems[index].itemName = found.name;
        newItems[index].itemId = found.id;
      } else {
        newItems[index].itemName = '';
        newItems[index].itemId = '';
      }
    }
    setItems(newItems);
    setErrors([]);
  };

  const handleSubmit = () => {
    const newErrors: string[] = [];
    const validItems = items.filter(item => item.itemId && item.quantity);
    
    if (validItems.length === 0) {
      newErrors.push('يرجى إضافة صنف واحد على الأقل ببيانات صحيحة');
    }

    if (type === TransactionType.ADD && !receiptNumber) {
      newErrors.push('يرجى إدخال رقم إذن الإضافة');
    }

    if (type === TransactionType.ISSUE && !voucherNumber) {
      newErrors.push('يرجى إدخال رقم إذن الصرف');
    }

    // التحقق من الرصيد المتاح عند الصرف
    if (type === TransactionType.ISSUE || type === TransactionType.RETURN_TO_SUPPLIER) {
      for (const item of validItems) {
        const stockItem = inventory.find(i => i.id === item.itemId);
        if (stockItem && Number(item.quantity) > stockItem.quantity) {
          newErrors.push(`الكمية المطلوبة للصنف (${item.itemName}) تتجاوز الرصيد المتاح (${stockItem.quantity})`);
        }
      }
    }

    if (newErrors.length > 0) {
      setErrors(newErrors);
      return;
    }

    // إرسال كل صنف كحركة منفصلة مرتبطة بنفس الإذن
    for (const item of validItems) {
      onSubmit({
        itemId: item.itemId,
        itemCode: item.itemCode,
        quantity: Number(item.quantity),
        type: type,
        notes: notes,
        receiptNumber: receiptNumber,
        voucherNumber: voucherNumber,
        purchasePrice: item.purchasePrice ? Number(item.purchasePrice) : undefined
      });
    }

    setIsSuccess(true);
    setTimeout(() => {
      onCancel();
    }, 1500);
  };

  if (isSuccess) {
    return (
      <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-emerald-100 text-center animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner">✅</div>
        <h2 className="text-xl font-black text-slate-800">تم اعتماد السند بنجاح</h2>
        <p className="text-xs font-bold text-slate-400 mt-2">جاري تحديث الأرصدة في قاعدة البيانات...</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl border border-slate-100 space-y-4 animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[85vh] no-scrollbar">
      <div className="text-center pb-2">
        <h2 className="text-xl font-black text-slate-800 tracking-tight">سند حركة مستودع</h2>
        <p className="text-[10px] text-blue-600 font-black tracking-widest uppercase mt-1">تحديث الأرصدة والعمليات</p>
      </div>

      {errors.length > 0 && (
        <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl space-y-1">
          {errors.map((err, i) => (
            <p key={i} className="text-[10px] font-black text-rose-600 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-rose-600 rounded-full"></span>
              {err}
            </p>
          ))}
        </div>
      )}

      {/* اختيار نوع الحركة */}
      <div className="grid grid-cols-2 gap-2">
        {Object.values(TransactionType).map(t => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`p-3 rounded-xl text-[10px] font-black transition-all ${type === t ? 'bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg scale-105 z-10' : 'bg-slate-50 text-slate-400'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-4 pt-2">
        {/* أرقام الأذونات */}
        <div className="grid grid-cols-1 gap-3">
          {type === TransactionType.ADD ? (
            <div className="space-y-1">
              <label className="text-[9px] font-black text-blue-600 mr-1">رقم إذن الإضافة (يدوي)*</label>
              <input 
                type="text" 
                value={receiptNumber} 
                onChange={e => setReceiptNumber(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border-2 border-blue-100 focus:border-blue-500 font-black text-xs"
                placeholder="رقم الإذن..."
              />
            </div>
          ) : type === TransactionType.ISSUE ? (
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-800 mr-1">رقم إذن الصرف (يدوي)*</label>
              <input 
                type="text" 
                value={voucherNumber} 
                onChange={e => setVoucherNumber(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-slate-800 font-black text-xs"
                placeholder="رقم إذن الصرف..."
              />
            </div>
          ) : null}
        </div>

        {/* قائمة الأصناف */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-[10px] font-black text-slate-500 uppercase">الأصناف المطلوبة</h3>
            <button onClick={handleAddItem} className="text-blue-600 text-[10px] font-black bg-blue-50 px-3 py-1 rounded-lg">+ إضافة صنف</button>
          </div>
          
          {items.map((item, index) => (
            <div key={index} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 relative">
              {items.length > 1 && (
                <button onClick={() => handleRemoveItem(index)} className="absolute top-2 left-2 text-rose-500 text-lg">×</button>
              )}
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-400">كود الصنف</label>
                  <input 
                    type="text"
                    value={item.itemCode}
                    onChange={e => updateItem(index, 'itemCode', e.target.value.toUpperCase())}
                    className="w-full p-2 rounded-lg bg-white border border-slate-200 font-mono font-black text-[10px]"
                    placeholder="الكود..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-400">الكمية</label>
                  <input 
                    type="number"
                    value={item.quantity}
                    onChange={e => updateItem(index, 'quantity', e.target.value)}
                    className="w-full p-2 rounded-lg bg-white border border-slate-200 font-black text-[10px]"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="bg-white/50 p-2 rounded-lg border border-dashed border-slate-200">
                <p className="text-[8px] font-bold text-slate-400">اسم الصنف:</p>
                <p className="text-[10px] font-black text-slate-700">{item.itemName || '---'}</p>
              </div>

              {type === TransactionType.ADD && (
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-400">سعر الشراء (اختياري)</label>
                  <input 
                    type="number"
                    value={item.purchasePrice}
                    onChange={e => updateItem(index, 'purchasePrice', e.target.value)}
                    className="w-full p-2 rounded-lg bg-white border border-slate-200 font-black text-[10px]"
                    placeholder="0.00"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <label className="text-[9px] font-black text-slate-500 mr-1">ملاحظات إضافية</label>
          <textarea 
            value={notes} 
            onChange={e => setNotes(e.target.value)}
            className="w-full p-4 rounded-2xl bg-slate-50 border-none font-bold text-xs shadow-inner h-20"
            placeholder="أدخل أي تفاصيل إضافية هنا..."
          />
        </div>

        <div className="pt-4 flex gap-3">
          <button onClick={handleSubmit} className="flex-[2] bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl active:scale-95 transition-all">اعتماد السند</button>
          <button onClick={onCancel} className="flex-1 bg-slate-100 text-slate-500 py-4 rounded-2xl font-black active:scale-95 transition-all">إلغاء</button>
        </div>
      </div>
    </div>
  );
};

// نموذج إضافة صنف جديد
const NewItemForm: React.FC<{ onSubmit: (data: any) => void; onImport: (items: any[]) => void; onCancel: () => void; existingCodes: string[]; initialWarehouse: WarehouseType; suppliers?: Supplier[]; }> = ({ onSubmit, onImport, onCancel, existingCodes, initialWarehouse, suppliers }) => {
  const [formData, setFormData] = useState({ 
    code: '', 
    name: '', 
    warehouse: initialWarehouse, 
    reorderPoint: '', 
    quantity: '', 
    unit: 'قطعة', 
    productUsage: '', 
    price: '',
    dateAdded: new Date().toISOString().split('T')[0],
    supplierId: ''
  });
  const [errors, setErrors] = useState<{code?: string; name?: string; reorder?: string}>({});
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const e: any = {};
    if (!formData.code) e.code = 'كود الصنف مطلوب إجبارياً';
    else if (existingCodes.includes(formData.code.trim().toUpperCase())) e.code = 'هذا الكود مستخدم بالفعل لصنف آخر';
    
    if (!formData.name) e.name = 'اسم الصنف حقل إجباري';
    if (!formData.reorderPoint) e.reorder = 'يجب تحديد حد الطلب لتنبيهات النظام';
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSubmit({
        ...formData, 
        code: formData.code.trim().toUpperCase(), 
        price: Number(formData.price || 0), 
        reorderPoint: Number(formData.reorderPoint), 
        quantity: Number(formData.quantity || 0), 
        dateAdded: new Date(formData.dateAdded).getTime()
      });
      setIsSuccess(true);
      setTimeout(() => {
        onCancel();
      }, 1500);
    }
  };

  if (isSuccess) {
    return (
      <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-blue-100 text-center animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner">📦</div>
        <h2 className="text-xl font-black text-slate-800">تم تعريف الصنف بنجاح</h2>
        <p className="text-xs font-bold text-slate-400 mt-2">تم إنشاء بطاقة الصنف وإضافتها للمخزن...</p>
      </div>
    );
  }

  const handleExportTemplate = () => {
    const template = [
      {
        'الكود': 'ITEM-001',
        'الاسم': 'اسم الصنف التجريبي',
        'المخزن': WarehouseType.ALUMINUM,
        'الكمية': 100,
        'الوحدة': 'قطعة',
        'حد الطلب': 10,
        'السعر': 50,
        'الاستخدام': 'وصف الاستخدام',
        'تاريخ الإضافة': new Date().toISOString().split('T')[0]
      }
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'Inventory_Template.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const importedItems = data.map((row: any) => ({
        code: String(row['الكود'] || '').toUpperCase(),
        name: String(row['الاسم'] || ''),
        warehouse: (row['المخزن'] as WarehouseType) || WarehouseType.ALUMINUM,
        quantity: Number(row['الكمية'] || 0),
        unit: String(row['الوحدة'] || 'قطعة'),
        reorderPoint: Number(row['حد الطلب'] || 0),
        price: Number(row['السعر'] || 0),
        productUsage: String(row['الاستخدام'] || ''),
        dateAdded: row['تاريخ الإضافة'] ? new Date(row['تاريخ الإضافة']).getTime() : Date.now()
      })).filter(item => item.code && item.name);

      if (importedItems.length > 0) {
        if (confirm(`هل أنت متأكد من استيراد ${importedItems.length} صنف؟`)) {
          onImport(importedItems);
        }
      } else {
        alert('لم يتم العثور على بيانات صالحة في الملف. يرجى استخدام القالب الصحيح.');
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="bg-white p-7 rounded-[3rem] shadow-2xl border border-slate-100 space-y-4 animate-in slide-in-from-bottom-20 duration-500 pb-10">
      <div className="text-center mb-4">
        <h2 className="text-xl font-black text-slate-800 tracking-tight">تعريف بطاقة صنف</h2>
        <p className="text-[10px] text-blue-600 font-black tracking-widest uppercase mt-1">إنشاء سجل تقني جديد في المخازن</p>
      </div>

      {/* Excel Actions */}
      <div className="flex gap-2 mb-4">
        <button 
          onClick={handleExportTemplate}
          className="flex-1 bg-emerald-50 text-emerald-700 p-3 rounded-2xl text-[10px] font-black border border-emerald-100 flex items-center justify-center gap-2 hover:bg-emerald-100 transition-colors"
        >
          <span>📥</span> تحميل قالب اكسيل
        </button>
        <label className="flex-1 bg-blue-50 text-blue-700 p-3 rounded-2xl text-[10px] font-black border border-blue-100 flex items-center justify-center gap-2 hover:bg-blue-100 transition-colors cursor-pointer">
          <span>📤</span> استيراد من اكسيل
          <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-500 mr-2 flex items-center gap-1 uppercase">كود الصنف*</label>
          <input 
            type="text"
            value={formData.code}
            onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})}
            className={`w-full p-4 rounded-2xl bg-slate-50 border-2 font-mono font-black text-xs shadow-inner transition-all ${errors.code ? 'border-rose-400 bg-rose-50 ring-4 ring-rose-100' : 'border-transparent focus:border-blue-500'}`}
            placeholder="ITEM-XXX"
          />
          {errors.code && <p className="text-[8px] text-rose-500 font-bold px-1">{errors.code}</p>}
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-500 mr-2 uppercase">تاريخ الإضافة</label>
          <input 
            type="date"
            value={formData.dateAdded}
            onChange={e => setFormData({...formData, dateAdded: e.target.value})}
            className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-xs shadow-inner focus:ring-4 focus:ring-blue-100 transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-500 mr-2 uppercase">المخزن</label>
          <select 
            value={formData.warehouse}
            onChange={e => setFormData({...formData, warehouse: e.target.value as WarehouseType})}
            className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-[10px] focus:ring-4 focus:ring-blue-100 transition-all shadow-inner"
          >
            {WAREHOUSES.map(w => <option key={w.id} value={w.name}>{w.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-500 mr-2 uppercase">المورد</label>
          <select 
            value={formData.supplierId}
            onChange={e => setFormData({...formData, supplierId: e.target.value})}
            className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-[10px] focus:ring-4 focus:ring-blue-100 transition-all shadow-inner"
          >
            <option value="">اختر مورد (اختياري)</option>
            {suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] font-black text-slate-500 mr-2 flex items-center gap-1 uppercase">اسم الصنف*</label>
        <input 
          type="text"
          value={formData.name}
          onChange={e => setFormData({...formData, name: e.target.value})}
          className={`w-full p-4 rounded-2xl bg-slate-50 border-2 font-black text-xs shadow-inner transition-all ${errors.name ? 'border-rose-400 bg-rose-50' : 'border-transparent focus:border-blue-500'}`}
          placeholder="أدخل اسم الصنف..."
        />
        {errors.name && <p className="text-[8px] text-rose-500 font-bold px-1">{errors.name}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[9px] font-black text-slate-500 mr-2">حد الطلب*</label>
          <input 
            type="number" 
            value={formData.reorderPoint} 
            onChange={e => setFormData({...formData, reorderPoint: e.target.value})} 
            className={`w-full p-4 rounded-2xl bg-slate-50 border-2 font-black text-xs shadow-inner transition-all ${errors.reorder ? 'border-rose-400 bg-rose-50' : 'border-transparent focus:border-blue-500'}`}
            placeholder="0" 
          />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-black text-slate-500 mr-2">رصيد أول المدة</label>
          <input 
            type="number" 
            value={formData.quantity} 
            onChange={e => setFormData({...formData, quantity: e.target.value})} 
            className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-xs shadow-inner" 
            placeholder="0" 
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[9px] font-black text-slate-500 mr-2 uppercase">تكلفة الوحدة (ERP)</label>
        <input 
          type="number" 
          value={formData.price} 
          onChange={e => setFormData({...formData, price: e.target.value})} 
          className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-xs shadow-inner" 
          placeholder="0.00 ج.م" 
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-500 mr-2 flex items-center gap-1 uppercase">وحدة القياس</label>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_UNITS.map(u => (
            <button key={u} onClick={() => setFormData({...formData, unit: u})} className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${formData.unit === u ? 'bg-blue-600 text-white shadow-lg drop-shadow-md' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>{u}</button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] font-black text-slate-500 mr-2 flex items-center gap-1 uppercase">ارتباط المنتج</label>
        <input 
          type="text" 
          value={formData.productUsage} 
          onChange={e => setFormData({...formData, productUsage: e.target.value})} 
          className="w-full p-4 rounded-2xl bg-slate-50 border-none font-black text-xs shadow-inner focus:ring-4 focus:ring-blue-100 transition-all" 
          placeholder="إلى أي قطاع/منتج ينتمي..." 
        />
      </div>

      <div className="pt-6 flex gap-4">
        <button onClick={handleSubmit} className="flex-[2] bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-5 px-8 rounded-2xl font-black shadow-2xl shadow-blue-900/40 active:scale-95 transition-all">اعتماد بطاقة الصنف</button>
        <button onClick={onCancel} className="flex-1 bg-slate-100 text-slate-600 py-5 rounded-2xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
      </div>
    </div>
  );
};

// مكون إدارة الموردين
const SupplierManagement: React.FC<{ suppliers: Supplier[]; setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>; inventory: StockItem[] }> = ({ suppliers, setSuppliers, inventory }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSupplier, setNewSupplier] = useState<Partial<Supplier>>({ name: '', contactPerson: '', phone: '', category: '', rating: 5 });

  const handleAddSupplier = () => {
    if (!newSupplier.name || !newSupplier.phone) {
      alert('يرجى إدخال اسم المورد ورقم الهاتف');
      return;
    }
    const supplier: Supplier = {
      id: Math.random().toString(36).substr(2, 9),
      name: newSupplier.name!,
      contactPerson: newSupplier.contactPerson || '',
      phone: newSupplier.phone!,
      email: newSupplier.email,
      address: newSupplier.address,
      category: newSupplier.category || 'عام',
      rating: newSupplier.rating || 5,
      notes: newSupplier.notes
    };
    setSuppliers([...suppliers, supplier]);
    setShowAddForm(false);
    setNewSupplier({ name: '', contactPerson: '', phone: '', category: '', rating: 5 });
  };

  const deleteSupplier = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا المورد؟')) {
      setSuppliers(suppliers.filter(s => s.id !== id));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex justify-between items-center bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-100">
        <div>
          <h2 className="text-sm font-black text-slate-800">إدارة الموردين</h2>
          <p className="text-[10px] font-bold text-slate-400">قائمة شركاء العمل والتوريد</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-lg shadow-blue-500/30 active:scale-95 transition-all"
        >
          + مورد جديد
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-blue-100 space-y-4 animate-in zoom-in-95 duration-300">
          <h3 className="text-sm font-black text-slate-800 text-center">إضافة مورد جديد</h3>
          <div className="grid grid-cols-2 gap-3">
            <input 
              type="text" 
              placeholder="اسم المورد*" 
              value={newSupplier.name}
              onChange={e => setNewSupplier({...newSupplier, name: e.target.value})}
              className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
            <input 
              type="text" 
              placeholder="المسؤول" 
              value={newSupplier.contactPerson}
              onChange={e => setNewSupplier({...newSupplier, contactPerson: e.target.value})}
              className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input 
              type="text" 
              placeholder="رقم الهاتف*" 
              value={newSupplier.phone}
              onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})}
              className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
            <input 
              type="text" 
              placeholder="التصنيف" 
              value={newSupplier.category}
              onChange={e => setNewSupplier({...newSupplier, category: e.target.value})}
              className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black"
            />
          </div>
          <textarea 
            placeholder="ملاحظات إضافية..." 
            value={newSupplier.notes}
            onChange={e => setNewSupplier({...newSupplier, notes: e.target.value})}
            className="w-full p-3 rounded-xl bg-slate-50 border-none text-[10px] font-black min-h-[80px]"
          />
          <div className="flex gap-3">
            <button onClick={handleAddSupplier} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-black text-[10px]">حفظ المورد</button>
            <button onClick={() => setShowAddForm(false)} className="flex-1 bg-slate-100 text-slate-500 py-3 rounded-xl font-black text-[10px]">إلغاء</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {suppliers.length > 0 ? suppliers.map(s => {
          const suppliedItems = inventory.filter(i => i.supplierId === s.id);
          return (
            <div key={s.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl shadow-inner">🤝</div>
                  <div>
                    <h4 className="text-xs font-black text-slate-800">{s.name}</h4>
                    <p className="text-[9px] font-bold text-slate-400">{s.category} • {s.contactPerson}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(star => (
                    <span key={star} className={`text-[10px] ${star <= s.rating ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-between items-center pt-3 border-t border-slate-50">
                <div className="flex gap-4">
                  <div className="text-center">
                    <p className="text-[8px] font-black text-slate-400 uppercase">الأصناف</p>
                    <p className="text-xs font-black text-slate-700">{suppliedItems.length}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[8px] font-black text-slate-400 uppercase">الهاتف</p>
                    <p className="text-[10px] font-black text-blue-600">{s.phone}</p>
                  </div>
                </div>
                <button onClick={() => deleteSupplier(s.id)} className="text-rose-500 text-[10px] font-black p-2">حذف</button>
              </div>

              {suppliedItems.length > 0 && (
                <div className="bg-slate-50 p-3 rounded-xl space-y-1">
                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">الأصناف الموردة:</p>
                  <div className="flex flex-wrap gap-1">
                    {suppliedItems.map(i => (
                      <span key={i.id} className="text-[8px] bg-white border border-slate-100 px-2 py-0.5 rounded-md font-bold text-slate-600">{i.name}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        }) : (
          <div className="bg-white p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
            <p className="text-slate-300 font-black text-xs">لا يوجد موردين مسجلين حالياً</p>
          </div>
        )}
      </div>
    </div>
  );
};

// شاشة تحليل الذكاء الاصطناعي
const AiInsights: React.FC<{ content: string }> = ({ content }) => (
  <div className="space-y-6 animate-in fade-in duration-700 pb-20">
    <div className="bg-slate-900 p-8 rounded-[3rem] text-white relative overflow-hidden shadow-2xl border border-white/5">
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[90px] rounded-full -mt-20 -mr-20" />
      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 rounded-[1.5rem] bg-blue-600/30 flex items-center justify-center text-white text-3xl shadow-2xl backdrop-blur-xl border border-white/10 animate-pulse drop-shadow-md">✨</div>
          <div>
            <h2 className="text-xl font-black tracking-tight">مساعد اللوجستيات الذكي</h2>
            <p className="text-[10px] text-blue-300 font-black tracking-widest uppercase mt-1">مدعوم بتقنية Gemini AI Pro</p>
          </div>
        </div>
        <div className="text-blue-50/90 leading-relaxed text-sm whitespace-pre-wrap font-medium bg-white/5 p-6 rounded-[2.5rem] border border-white/5 backdrop-blur-sm shadow-inner italic">
          {content}
        </div>
      </div>
    </div>
    
    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm text-center">
      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2">كيف يعمل التحليل؟</p>
      <p className="text-[11px] text-slate-600 font-bold px-4 leading-relaxed">يقوم المحرك برصد معدلات الاستهلاك التاريخية ومقارنتها بالرصيد الحالي لتقديم توصيات الشراء وتحسين كفاءة المستودعات.</p>
    </div>
  </div>
);
