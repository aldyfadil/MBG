import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine,
  History, Settings, Bell, Search, Sun, Moon, Plus, Edit2,
  Trash2, AlertTriangle, FileDown, CheckCircle2, X
} from 'lucide-react';

// --- MOCK DATA ---
const initialItems = [
  { id: 1, sku: 'ITM-001', name: 'MacBook Pro M2', category: 'Elektronik', stock: 15, unit: 'Unit' },
  { id: 2, sku: 'ITM-002', name: 'Ergonomic Chair', category: 'Furniture', stock: 4, unit: 'Pcs' },
  { id: 3, sku: 'ITM-003', name: 'Mechanical Keyboard', category: 'Elektronik', stock: 8, unit: 'Pcs' },
  { id: 4, sku: 'ITM-004', name: 'A4 Paper 80gsm', category: 'ATK', stock: 120, unit: 'Rim' },
];

const initialTransactions = [
  { id: 1, date: '2023-10-25', type: 'IN', itemId: 1, qty: 20, ref: 'Apple Inc', notes: 'Restock bulanan' },
  { id: 2, date: '2023-10-26', type: 'OUT', itemId: 1, qty: 5, ref: 'Tim IT', notes: 'Fasilitas karyawan baru' },
  { id: 3, date: '2023-10-27', type: 'IN', itemId: 2, qty: 10, ref: 'IKEA', notes: 'Pembelian aset' },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // States
  const [items, setItems] = useState(initialItems);
  const [transactions, setTransactions] = useState(initialTransactions);

  // Modals & Forms State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Show Toast Notification
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- DERIVED DATA FOR DASHBOARD ---
  const lowStockItems = useMemo(() => items.filter(i => i.stock <= 5), [items]);
  const totalIn = useMemo(() => transactions.filter(t => t.type === 'IN').reduce((acc, curr) => acc + curr.qty, 0), [transactions]);
  const totalOut = useMemo(() => transactions.filter(t => t.type === 'OUT').reduce((acc, curr) => acc + curr.qty, 0), [transactions]);

  // --- CRUD BARANG ---
  const handleSaveItem = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newItem = {
      id: editingItem ? editingItem.id : Date.now(),
      sku: formData.get('sku'),
      name: formData.get('name'),
      category: formData.get('category'),
      stock: parseInt(formData.get('stock')),
      unit: formData.get('unit'),
    };

    if (editingItem) {
      setItems(items.map(i => i.id === editingItem.id ? newItem : i));
      showToast('Barang berhasil diupdate!');
    } else {
      setItems([newItem, ...items]);
      showToast('Barang baru berhasil ditambahkan!');
    }
    setIsItemModalOpen(false);
    setEditingItem(null);
  };

  const handleDeleteItem = (id) => {
    if (window.confirm('Yakin ingin menghapus barang ini? Data transaksi terkait mungkin akan terpengaruh.')) {
      setItems(items.filter(i => i.id !== id));
      showToast('Barang berhasil dihapus!', 'error');
    }
  };

  // --- TRANSAKSI (MASUK / KELUAR) ---
  const handleTransaction = (e, type) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const itemId = parseInt(formData.get('itemId'));
    const qty = parseInt(formData.get('qty'));
    const targetItem = items.find(i => i.id === itemId);

    if (!targetItem) return alert('Barang tidak ditemukan!');

    // Validasi Stok Keluar
    if (type === 'OUT' && qty > targetItem.stock) {
      alert(`Gagal! Stok tidak cukup. Sisa stok ${targetItem.name} saat ini adalah ${targetItem.stock}.`);
      return;
    }

    const newTransaction = {
      id: Date.now(),
      date: formData.get('date'),
      type: type,
      itemId: itemId,
      qty: qty,
      ref: formData.get('ref'),
      notes: formData.get('notes'),
    };

    // Update Stock
    setItems(items.map(i => {
      if (i.id === itemId) {
        return { ...i, stock: type === 'IN' ? i.stock + qty : i.stock - qty };
      }
      return i;
    }));

    setTransactions([newTransaction, ...transactions]);
    showToast(`Barang ${type === 'IN' ? 'Masuk' : 'Keluar'} berhasil dicatat!`);
    e.target.reset();
  };


  // --- RENDERERS ---
  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Barang</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-1">{items.length}</h3>
          </div>
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center">
            <Package size={24} />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Barang Masuk</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-1">{totalIn}</h3>
          </div>
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
            <ArrowDownToLine size={24} />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Barang Keluar</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-1">{totalOut}</h3>
          </div>
          <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-xl flex items-center justify-center">
            <ArrowUpFromLine size={24} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Chart Mockup */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Aktivitas Inventaris (Minggu Ini)</h3>
          <div className="h-64 flex items-end justify-between gap-2">
            {[40, 70, 45, 90, 65, 30, 85].map((val, i) => (
              <div key={i} className="w-full flex flex-col justify-end items-center gap-2 group">
                <div className="w-full bg-blue-100 dark:bg-slate-700 rounded-t-md relative h-full flex items-end">
                  <div
                    className="w-full bg-blue-600 dark:bg-blue-500 rounded-t-md transition-all duration-500 group-hover:bg-blue-500"
                    style={{ height: `${val}%` }}
                  ></div>
                </div>
                <span className="text-xs text-slate-400">H-{i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-6">
            <AlertTriangle className="text-red-500" size={20} />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Stok Menipis</h3>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Semua stok barang aman.</p>
          ) : (
            <div className="space-y-4">
              {lowStockItems.map(item => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.sku}</p>
                  </div>
                  <span className="px-2 py-1 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold">
                    Sisa {item.stock} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderItems = () => (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden animate-in fade-in duration-500">
      <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Cari barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-all"
          />
        </div>
        <button
          onClick={() => { setEditingItem(null); setIsItemModalOpen(true); }}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-600/20"
        >
          <Plus size={18} /> Tambah Barang
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
              <th className="p-4 font-medium">Kode (SKU)</th>
              <th className="p-4 font-medium">Nama Barang</th>
              <th className="p-4 font-medium">Kategori</th>
              <th className="p-4 font-medium">Stok</th>
              <th className="p-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()) || i.sku.toLowerCase().includes(searchQuery.toLowerCase())).map(item => (
              <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <td className="p-4 text-sm font-medium text-slate-800 dark:text-slate-200">{item.sku}</td>
                <td className="p-4 text-sm text-slate-600 dark:text-slate-300">{item.name}</td>
                <td className="p-4 text-sm text-slate-600 dark:text-slate-300">
                  <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-xs">{item.category}</span>
                </td>
                <td className="p-4 text-sm font-bold">
                  <span className={item.stock <= 5 ? 'text-red-500' : 'text-emerald-500'}>
                    {item.stock} {item.unit}
                  </span>
                </td>
                <td className="p-4 flex justify-end gap-2">
                  <button onClick={() => { setEditingItem(item); setIsItemModalOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDeleteItem(item.id)} className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTransactionForm = (type) => (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-6 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-700">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${type === 'IN' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30' : 'bg-orange-50 text-orange-600 dark:bg-orange-900/30'}`}>
          {type === 'IN' ? <ArrowDownToLine size={20} /> : <ArrowUpFromLine size={20} />}
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Form Barang {type === 'IN' ? 'Masuk' : 'Keluar'}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Catat pergerakan {type === 'IN' ? 'penambahan' : 'pengurangan'} stok barang.</p>
        </div>
      </div>

      <form onSubmit={(e) => handleTransaction(e, type)} className="space-y-5">
        <div className="grid grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Tanggal</label>
            <input type="date" name="date" required defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Pilih Barang</label>
            <select name="itemId" required className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white outline-none">
              <option value="">-- Pilih Barang --</option>
              {items.map(item => (
                <option key={item.id} value={item.id}>{item.sku} - {item.name} (Stok: {item.stock})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Jumlah</label>
            <input type="number" name="qty" min="1" required placeholder="0" className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{type === 'IN' ? 'Supplier / Asal' : 'Tujuan / Pemakai'}</label>
            <input type="text" name="ref" required placeholder={type === 'IN' ? 'Nama Supplier...' : 'Nama Divisi/Orang...'} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Keterangan</label>
          <textarea name="notes" rows="3" placeholder="Tambahkan catatan opsional..." className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white outline-none"></textarea>
        </div>

        <button type="submit" className={`w-full py-3 rounded-xl font-bold text-white transition-all shadow-lg ${type === 'IN' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/20'}`}>
          Simpan Transaksi
        </button>
      </form>
    </div>
  );

  const renderHistory = () => (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden animate-in fade-in duration-500">
      <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Riwayat Transaksi</h2>
        <button className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-4 py-2 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
          <FileDown size={16} /> Export
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
              <th className="p-4 font-medium">Tanggal</th>
              <th className="p-4 font-medium">Tipe</th>
              <th className="p-4 font-medium">Barang</th>
              <th className="p-4 font-medium">Jumlah</th>
              <th className="p-4 font-medium">Referensi</th>
              <th className="p-4 font-medium">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {transactions.map(t => {
              const item = items.find(i => i.id === t.itemId) || { name: 'Unknown', unit: '' };
              return (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-300">{t.date}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${t.type === 'IN' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'}`}>
                      {t.type === 'IN' ? 'MASUK' : 'KELUAR'}
                    </span>
                  </td>
                  <td className="p-4 text-sm font-medium text-slate-800 dark:text-slate-200">{item.name}</td>
                  <td className="p-4 text-sm font-bold text-slate-800 dark:text-slate-200">{t.qty} {item.unit}</td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-300">{t.ref}</td>
                  <td className="p-4 text-sm text-slate-500 dark:text-slate-400 italic max-w-xs truncate">{t.notes}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-sans flex transition-colors duration-300">

        {/* SIDEBAR */}
        <aside className="w-64 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 hidden md:flex flex-col sticky top-0 h-screen">
          <div className="h-20 flex items-center px-8 border-b border-slate-100 dark:border-slate-700">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
              <Package className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">Invent<span className="text-blue-600 dark:text-blue-500">Sync</span></h1>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-2">
            <p className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Menu Utama</p>
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
              { id: 'items', icon: Package, label: 'Data Barang' },
              { id: 'in', icon: ArrowDownToLine, label: 'Barang Masuk' },
              { id: 'out', icon: ArrowUpFromLine, label: 'Barang Keluar' },
              { id: 'history', icon: History, label: 'Riwayat' },
            ].map(menu => (
              <button
                key={menu.id}
                onClick={() => setActiveTab(menu.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === menu.id ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 font-semibold' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-700/50'}`}
              >
                <menu.icon size={20} />
                {menu.label}
              </button>
            ))}
          </nav>

          <div className="p-4">
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold">AD</div>
                <div className="text-left">
                  <p className="text-sm font-bold text-slate-800 dark:text-white">Admin</p>
                  <p className="text-xs text-slate-500">Warehouse</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
          {/* TOPBAR */}
          <header className="h-20 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-700 sticky top-0 z-30 flex items-center justify-between px-8">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white capitalize">
              {activeTab === 'in' ? 'Barang Masuk' : activeTab === 'out' ? 'Barang Keluar' : activeTab}
            </h2>
            <div className="flex items-center gap-4">
              <button className="p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors relative">
                <Bell size={20} />
                {lowStockItems.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>}
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
          </header>

          <div className="p-8 pb-24">
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'items' && renderItems()}
            {activeTab === 'in' && renderTransactionForm('IN')}
            {activeTab === 'out' && renderTransactionForm('OUT')}
            {activeTab === 'history' && renderHistory()}
          </div>
        </main>

        {/* MODAL TAMBAH/EDIT BARANG */}
        {isItemModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">{editingItem ? 'Edit Barang' : 'Tambah Barang Baru'}</h3>
                <button onClick={() => setIsItemModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSaveItem} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kode (SKU)</label>
                    <input type="text" name="sku" required defaultValue={editingItem?.sku || `ITM-${Math.floor(Math.random() * 1000)}`} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                    <input type="text" name="category" required defaultValue={editingItem?.category} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Barang</label>
                  <input type="text" name="name" required defaultValue={editingItem?.name} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{editingItem ? 'Stok Saat Ini' : 'Stok Awal'}</label>
                    <input type="number" name="stock" required min="0" defaultValue={editingItem?.stock || 0} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Satuan</label>
                    <select name="unit" required defaultValue={editingItem?.unit || 'Pcs'} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none">
                      <option value="Pcs">Pcs</option>
                      <option value="Unit">Unit</option>
                      <option value="Kg">Kg</option>
                      <option value="Box">Box</option>
                      <option value="Rim">Rim</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsItemModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">Batal</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20">Simpan</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TOAST NOTIFICATION */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5">
            <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl border ${toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/80 dark:border-red-800 dark:text-red-200' : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/80 dark:border-emerald-800 dark:text-emerald-200'}`}>
              {toast.type === 'error' ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
              <p className="font-medium text-sm">{toast.msg}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}