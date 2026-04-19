import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Menu,
  X,
  Download,
  Settings,
  LogOut,
  Loader2
} from 'lucide-react';

// --- FIREBASE IMPORTS (Digunakan untuk penyimpanan bawaan platform ini) ---
// Jika nanti dipindah ke Supabase, Anda bisa menghapus import ini dan menggantinya dengan Supabase Client
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';

// --- INITIALIZE DATABASE CONNECTION ---
let app, auth, db, appId;
try {
  if (typeof __firebase_config !== 'undefined') {
    const firebaseConfig = JSON.parse(__firebase_config);
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
  }
} catch (error) {
  console.warn("Berjalan secara lokal, menggunakan state di memori.", error);
}

// --- DATA DUMMY (Fallback jika DB kosong / offline) ---
const fallbackItems = [
  { id: 'ITM001', code: 'AQ-600', name: 'Aqua Botol 600ml', category: 'Minuman', unit: 'Dus', initialStock: 50, currentStock: 70, minStock: 10 },
  { id: 'ITM002', code: 'IND-GRG', name: 'Indomie Goreng', category: 'Makanan', unit: 'Dus', initialStock: 100, currentStock: 5, minStock: 20 },
];

const fallbackTransactions = [
  { id: 'TRX001', date: '2026-04-10', itemId: 'ITM001', type: 'in', qty: 50, note: 'Restock mingguan', reference: 'Supplier A' },
  { id: 'TRX002', date: '2026-04-12', itemId: 'ITM001', type: 'out', qty: 30, note: 'Kirim ke Toko Cabang', reference: 'Tujuan 1' },
];

export default function App() {
  // --- STATE MANAGEMENT ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);

  // Data States
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Modal & Form States
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemForm, setItemForm] = useState({ code: '', name: '', category: '', unit: '', initialStock: 0, minStock: 10 });
  const [trxForm, setTrxForm] = useState({ date: new Date().toISOString().split('T')[0], itemId: '', qty: 1, note: '', reference: '' });

  // --- DATABASE & AUTHENTICATION EFFECTS ---

  // 1. Inisialisasi Auth
  useEffect(() => {
    if (!auth) {
      // Jika berjalan di luar platform tanpa config DB, gunakan data fallback
      setItems(fallbackItems);
      setTransactions(fallbackTransactions);
      setLoading(false);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error("Auth error:", e);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch Data secara Real-time (Bisa diganti dengan Supabase select nantinya)
  useEffect(() => {
    if (!auth || !user) return;

    const itemsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'items');
    const trxRef = collection(db, 'artifacts', appId, 'users', user.uid, 'transactions');

    // Subscribe ke koleksi Barang
    const unsubItems = onSnapshot(itemsRef, (snapshot) => {
      const loadedItems = [];
      snapshot.forEach(doc => loadedItems.push({ id: doc.id, ...doc.data() }));
      setItems(loadedItems);
      // Jika kosong (pertama kali), bisa masukkan data awal opsional di sini
    }, (error) => console.error("Error fetching items:", error));

    // Subscribe ke koleksi Transaksi
    const unsubTrx = onSnapshot(trxRef, (snapshot) => {
      const loadedTrx = [];
      snapshot.forEach(doc => loadedTrx.push({ id: doc.id, ...doc.data() }));
      // Urutkan berdasarkan tanggal terbaru
      loadedTrx.sort((a, b) => new Date(b.date) - new Date(a.date));
      setTransactions(loadedTrx);
      setLoading(false);
    }, (error) => console.error("Error fetching transactions:", error));

    return () => {
      unsubItems();
      unsubTrx();
    };
  }, [user]);

  // --- HELPER FUNCTIONS ---
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const generateId = (prefix) => `${prefix}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

  // --- ASYNC HANDLERS (Siap disesuaikan ke Supabase) ---

  const handleAddItem = async (e) => {
    e.preventDefault();
    const newItemId = generateId('ITM');
    const newItemData = {
      ...itemForm,
      initialStock: parseInt(itemForm.initialStock),
      currentStock: parseInt(itemForm.initialStock),
      minStock: parseInt(itemForm.minStock)
    };

    try {
      if (auth && user) {
        // Simpan ke Firestore (Nanti ganti dengan Supabase Insert)
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'items', newItemId), newItemData);
      } else {
        // Fallback lokal
        setItems([...items, { id: newItemId, ...newItemData }]);
      }
      setIsItemModalOpen(false);
      setItemForm({ code: '', name: '', category: '', unit: '', initialStock: 0, minStock: 10 });
      showNotification('Barang berhasil ditambahkan!');
    } catch (error) {
      showNotification('Gagal menambahkan barang', 'error');
      console.error(error);
    }
  };

  const handleDeleteItem = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus barang ini?')) {
      try {
        if (auth && user) {
          // Hapus dari Firestore (Nanti ganti dengan Supabase Delete)
          await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'items', id));
        } else {
          setItems(items.filter(item => item.id !== id));
        }
        showNotification('Barang dihapus.');
      } catch (error) {
        showNotification('Gagal menghapus barang', 'error');
      }
    }
  };

  const handleTransaction = async (e, type) => {
    e.preventDefault();
    const itemIndex = items.findIndex(i => i.id === trxForm.itemId);
    if (itemIndex === -1) {
      showNotification('Pilih barang terlebih dahulu!', 'error');
      return;
    }

    const item = items[itemIndex];
    const qty = parseInt(trxForm.qty);

    if (type === 'out' && item.currentStock < qty) {
      showNotification(`Stok tidak cukup! Sisa stok: ${item.currentStock}`, 'error');
      return;
    }

    // Persiapkan data yang diupdate
    const updatedItem = { ...item };
    if (type === 'in') {
      updatedItem.currentStock += qty;
    } else {
      updatedItem.currentStock -= qty;
    }

    const newTrxId = generateId('TRX');
    const newTrxData = {
      type,
      ...trxForm,
      qty: qty
    };

    try {
      if (auth && user) {
        // 1. Update stok barang di DB
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'items', item.id), updatedItem);
        // 2. Catat transaksi di DB
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', newTrxId), newTrxData);
      } else {
        // Fallback Lokal
        const newItemsList = [...items];
        newItemsList[itemIndex] = updatedItem;
        setItems(newItemsList);
        setTransactions([{ id: newTrxId, ...newTrxData }, ...transactions]);
      }

      setTrxForm({ date: new Date().toISOString().split('T')[0], itemId: '', qty: 1, note: '', reference: '' });
      showNotification(`Barang ${type === 'in' ? 'Masuk' : 'Keluar'} berhasil dicatat!`);
    } catch (error) {
      showNotification('Gagal memproses transaksi', 'error');
      console.error(error);
    }
  };

  const exportToCSV = () => {
    const headers = ['Tanggal', 'Kode Barang', 'Nama Barang', 'Tipe', 'Jumlah', 'Keterangan'];
    const rows = transactions.map(trx => {
      const item = items.find(i => i.id === trx.itemId);
      return [
        trx.date,
        item?.code || '-',
        item?.name || 'Barang Dihapus',
        trx.type === 'in' ? 'Masuk' : 'Keluar',
        trx.qty,
        trx.note
      ].join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "riwayat_transaksi_mbg.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- DERIVED DATA (DASHBOARD) ---
  const totalItems = items.length;
  const totalStock = items.reduce((acc, curr) => acc + curr.currentStock, 0);
  const lowStockItems = items.filter(item => item.currentStock <= item.minStock && item.currentStock > 0);
  const outOfStockItems = items.filter(item => item.currentStock === 0);

  const totalInThisMonth = transactions.filter(t => t.type === 'in').reduce((acc, curr) => acc + curr.qty, 0);
  const totalOutThisMonth = transactions.filter(t => t.type === 'out').reduce((acc, curr) => acc + curr.qty, 0);

  // --- COMPONENTS ---
  const Sidebar = () => (
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white transition-transform transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static md:inset-auto flex flex-col`}>
      <div className="flex items-center justify-between p-6 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-lg">M</div>
          <span className="text-xl font-bold tracking-wide">MBG System</span>
        </div>
        <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-gray-400 hover:text-white">
          <X size={24} />
        </button>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <SidebarItem icon={<LayoutDashboard size={20} />} label="Dashboard" id="dashboard" />
        <SidebarItem icon={<Package size={20} />} label="Master Barang" id="master" />
        <SidebarItem icon={<ArrowDownToLine size={20} />} label="Barang Masuk" id="masuk" />
        <SidebarItem icon={<ArrowUpFromLine size={20} />} label="Barang Keluar" id="keluar" />
        <SidebarItem icon={<History size={20} />} label="Riwayat Transaksi" id="riwayat" />
      </nav>
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-800">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold">A</div>
          <div>
            <p className="text-sm font-medium">Admin Gudang</p>
            <p className="text-xs text-gray-400">Tersambung ke DB</p>
          </div>
        </div>
      </div>
    </aside>
  );

  const SidebarItem = ({ icon, label, id }) => (
    <button
      onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left ${activeTab === id ? 'bg-blue-600 text-white font-medium shadow-md' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  // Jika sedang memuat data database
  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="animate-spin text-blue-500" size={32} />
          <p className="font-medium animate-pulse">Menghubungkan ke Database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900 overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 sm:px-6 z-10 flex-shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-semibold capitalize hidden sm:block">
              {activeTab.replace('-', ' ')}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {outOfStockItems.length > 0 && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-full text-sm font-medium border border-red-100">
                <AlertTriangle size={16} />
                <span className="hidden sm:inline">{outOfStockItems.length} Stok Habis</span>
              </div>
            )}
          </div>
        </header>

        {/* Notification Toast */}
        {notification && (
          <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white animate-fade-in-down ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
            {notification.type === 'error' ? <XCircle size={20} /> : <CheckCircle2 size={20} />}
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 pb-24">
          <div className="max-w-7xl mx-auto space-y-6">

            {/* === TAB: DASHBOARD === */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Package size={24} /></div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium">Total Barang</p>
                      <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><LayoutDashboard size={24} /></div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium">Total Stok Aktif</p>
                      <p className="text-2xl font-bold text-gray-900">{totalStock}</p>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-green-50 text-green-600 rounded-lg"><ArrowDownToLine size={24} /></div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium">Masuk (Total)</p>
                      <p className="text-2xl font-bold text-gray-900">{totalInThisMonth}</p>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-orange-50 text-orange-600 rounded-lg"><ArrowUpFromLine size={24} /></div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium">Keluar (Total)</p>
                      <p className="text-2xl font-bold text-gray-900">{totalOutThisMonth}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Alert Section */}
                  <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5">
                      <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <AlertTriangle className="text-orange-500" size={20} />
                        Peringatan Stok
                      </h3>
                      <div className="space-y-3">
                        {outOfStockItems.map(item => (
                          <div key={item.id} className="flex justify-between items-center p-3 bg-red-50 rounded-lg border border-red-100">
                            <div>
                              <p className="font-medium text-red-800 text-sm">{item.name}</p>
                              <p className="text-xs text-red-600">Kode: {item.code}</p>
                            </div>
                            <span className="bg-red-200 text-red-800 text-xs px-2 py-1 rounded font-bold">Habis</span>
                          </div>
                        ))}
                        {lowStockItems.map(item => (
                          <div key={item.id} className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-100">
                            <div>
                              <p className="font-medium text-orange-800 text-sm">{item.name}</p>
                              <p className="text-xs text-orange-600">Sisa: {item.currentStock} {item.unit}</p>
                            </div>
                            <span className="bg-orange-200 text-orange-800 text-xs px-2 py-1 rounded font-bold">Menipis</span>
                          </div>
                        ))}
                        {lowStockItems.length === 0 && outOfStockItems.length === 0 && (
                          <div className="text-center p-4 text-sm text-gray-500 bg-gray-50 rounded-lg border border-gray-100">
                            Semua stok dalam keadaan aman.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Simple Mock Chart (In vs Out) */}
                  <div className="lg:col-span-2 bg-white border border-gray-100 shadow-sm rounded-xl p-6">
                    <h3 className="font-semibold text-gray-800 mb-6">Ringkasan Aktivitas</h3>
                    <div className="flex h-48 items-end gap-4 justify-around relative">
                      {/* Y Axis Mock */}
                      <div className="absolute left-0 top-0 bottom-0 w-8 flex flex-col justify-between text-xs text-gray-400 pb-6">
                        <span>150</span><span>100</span><span>50</span><span>0</span>
                      </div>
                      <div className="w-full h-full border-b border-gray-200 absolute bottom-6 left-8 right-0"></div>

                      {/* Mock Bars */}
                      <div className="flex flex-col items-center gap-2 z-10">
                        <div className="flex items-end gap-2 h-40">
                          <div className="w-8 sm:w-12 bg-blue-500 rounded-t-sm" style={{ height: '40%' }}></div>
                          <div className="w-8 sm:w-12 bg-gray-800 rounded-t-sm" style={{ height: '20%' }}></div>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">Minggu 1</span>
                      </div>
                      <div className="flex flex-col items-center gap-2 z-10">
                        <div className="flex items-end gap-2 h-40">
                          <div className="w-8 sm:w-12 bg-blue-500 rounded-t-sm" style={{ height: '60%' }}></div>
                          <div className="w-8 sm:w-12 bg-gray-800 rounded-t-sm" style={{ height: '35%' }}></div>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">Minggu 2</span>
                      </div>
                      <div className="flex flex-col items-center gap-2 z-10">
                        <div className="flex items-end gap-2 h-40">
                          <div className="w-8 sm:w-12 bg-blue-500 rounded-t-sm" style={{ height: '80%' }}></div>
                          <div className="w-8 sm:w-12 bg-gray-800 rounded-t-sm" style={{ height: '90%' }}></div>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">Minggu 3</span>
                      </div>
                    </div>
                    <div className="flex justify-center gap-6 mt-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600"><span className="w-3 h-3 bg-blue-500 rounded-full"></span> Barang Masuk</div>
                      <div className="flex items-center gap-2 text-sm text-gray-600"><span className="w-3 h-3 bg-gray-800 rounded-full"></span> Barang Keluar</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* === TAB: MASTER BARANG === */}
            {activeTab === 'master' && (
              <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
                <div className="p-4 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-gray-800">Daftar Barang</h2>
                  <button onClick={() => setIsItemModalOpen(true)} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors w-full sm:w-auto">
                    <Plus size={18} /> Tambah Barang
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                        <th className="px-6 py-4 font-medium">Kode</th>
                        <th className="px-6 py-4 font-medium">Nama Barang</th>
                        <th className="px-6 py-4 font-medium">Kategori</th>
                        <th className="px-6 py-4 font-medium text-center">Stok</th>
                        <th className="px-6 py-4 font-medium text-center">Status</th>
                        <th className="px-6 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map(item => (
                        <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.code}</td>
                          <td className="px-6 py-4 text-sm text-gray-800">{item.name}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{item.category}</td>
                          <td className="px-6 py-4 text-sm text-center font-semibold">{item.currentStock} <span className="text-xs font-normal text-gray-400">{item.unit}</span></td>
                          <td className="px-6 py-4 text-center">
                            {item.currentStock === 0 ? (
                              <span className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded-md text-xs font-medium">Habis</span>
                            ) : item.currentStock <= item.minStock ? (
                              <span className="inline-block px-2 py-1 bg-orange-100 text-orange-700 rounded-md text-xs font-medium">Menipis</span>
                            ) : (
                              <span className="inline-block px-2 py-1 bg-green-100 text-green-700 rounded-md text-xs font-medium">Aman</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">Hapus</button>
                          </td>
                        </tr>
                      ))}
                      {items.length === 0 && (
                        <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Belum ada data barang.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* === TAB: BARANG MASUK === */}
            {activeTab === 'masuk' && (
              <div className="max-w-2xl mx-auto bg-white border border-gray-100 shadow-sm rounded-xl p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><ArrowDownToLine size={24} /></div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Input Barang Masuk</h2>
                    <p className="text-sm text-gray-500">Tambahkan stok ke gudang</p>
                  </div>
                </div>
                <form onSubmit={(e) => handleTransaction(e, 'in')} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
                      <input type="date" required value={trxForm.date} onChange={(e) => setTrxForm({ ...trxForm, date: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Barang</label>
                      <select required value={trxForm.itemId} onChange={(e) => setTrxForm({ ...trxForm, itemId: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white">
                        <option value="">-- Pilih Barang --</option>
                        {items.map(item => (
                          <option key={item.id} value={item.id}>{item.code} - {item.name} (Stok: {item.currentStock})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Masuk</label>
                    <input type="number" min="1" required value={trxForm.qty} onChange={(e) => setTrxForm({ ...trxForm, qty: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Supplier (Opsional)</label>
                    <input type="text" placeholder="Nama Supplier" value={trxForm.reference} onChange={(e) => setTrxForm({ ...trxForm, reference: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                    <textarea rows="3" placeholder="Keterangan tambahan..." value={trxForm.note} onChange={(e) => setTrxForm({ ...trxForm, note: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"></textarea>
                  </div>
                  <div className="pt-4">
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors shadow-md hover:shadow-lg">
                      Simpan Barang Masuk
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* === TAB: BARANG KELUAR === */}
            {activeTab === 'keluar' && (
              <div className="max-w-2xl mx-auto bg-white border border-gray-100 shadow-sm rounded-xl p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
                  <div className="p-3 bg-gray-800 text-white rounded-lg"><ArrowUpFromLine size={24} /></div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Input Barang Keluar</h2>
                    <p className="text-sm text-gray-500">Catat pengeluaran stok dari gudang</p>
                  </div>
                </div>
                <form onSubmit={(e) => handleTransaction(e, 'out')} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
                      <input type="date" required value={trxForm.date} onChange={(e) => setTrxForm({ ...trxForm, date: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-gray-800 outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Barang</label>
                      <select required value={trxForm.itemId} onChange={(e) => setTrxForm({ ...trxForm, itemId: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-gray-800 outline-none transition-all bg-white">
                        <option value="">-- Pilih Barang --</option>
                        {items.map(item => (
                          <option key={item.id} value={item.id} disabled={item.currentStock === 0}>
                            {item.code} - {item.name} (Sisa: {item.currentStock})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Keluar</label>
                    <input type="number" min="1" required value={trxForm.qty} onChange={(e) => setTrxForm({ ...trxForm, qty: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-gray-800 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tujuan (Opsional)</label>
                    <input type="text" placeholder="Toko Cabang, Customer, dll" value={trxForm.reference} onChange={(e) => setTrxForm({ ...trxForm, reference: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-gray-800 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                    <textarea rows="3" placeholder="Keterangan tambahan..." value={trxForm.note} onChange={(e) => setTrxForm({ ...trxForm, note: e.target.value })} className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-gray-800 outline-none transition-all"></textarea>
                  </div>
                  <div className="pt-4">
                    <button type="submit" className="w-full bg-gray-900 hover:bg-black text-white font-medium py-3 rounded-lg transition-colors shadow-md hover:shadow-lg">
                      Simpan Barang Keluar
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* === TAB: RIWAYAT TRANSAKSI === */}
            {activeTab === 'riwayat' && (
              <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
                <div className="p-4 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-gray-800">Riwayat Pergerakan Stok</h2>
                  <button onClick={exportToCSV} className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                    <Download size={16} /> Export CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                        <th className="px-6 py-4 font-medium">Tanggal</th>
                        <th className="px-6 py-4 font-medium">Barang</th>
                        <th className="px-6 py-4 font-medium">Tipe</th>
                        <th className="px-6 py-4 font-medium text-center">Jumlah</th>
                        <th className="px-6 py-4 font-medium">Referensi / Tujuan</th>
                        <th className="px-6 py-4 font-medium">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {transactions.map(trx => {
                        const item = items.find(i => i.id === trx.itemId);
                        return (
                          <tr key={trx.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">{trx.date}</td>
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{item ? item.name : <span className="text-gray-400 italic">Barang Dihapus</span>}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${trx.type === 'in' ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-800'}`}>
                                {trx.type === 'in' ? <ArrowDownToLine size={12} /> : <ArrowUpFromLine size={12} />}
                                {trx.type === 'in' ? 'Masuk' : 'Keluar'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-center font-bold">
                              <span className={trx.type === 'in' ? 'text-blue-600' : 'text-gray-900'}>
                                {trx.type === 'in' ? '+' : '-'}{trx.qty}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">{trx.reference || '-'}</td>
                            <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{trx.note || '-'}</td>
                          </tr>
                        );
                      })}
                      {transactions.length === 0 && (
                        <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Belum ada riwayat transaksi.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>

      {/* --- MODAL TAMBAH BARANG --- */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Tambah Master Barang</h3>
              <button onClick={() => setIsItemModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddItem} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kode Barang *</label>
                  <input type="text" required placeholder="Contoh: AQ-600" value={itemForm.code} onChange={e => setItemForm({ ...itemForm, code: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <input type="text" placeholder="Contoh: Minuman" value={itemForm.category} onChange={e => setItemForm({ ...itemForm, category: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Barang *</label>
                <input type="text" required placeholder="Contoh: Aqua Botol 600ml" value={itemForm.name} onChange={e => setItemForm({ ...itemForm, name: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Satuan *</label>
                  <input type="text" required placeholder="Pcs, Dus..." value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stok Awal</label>
                  <input type="number" min="0" required value={itemForm.initialStock} onChange={e => setItemForm({ ...itemForm, initialStock: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min. Stok (Alert)</label>
                  <input type="number" min="0" required value={itemForm.minStock} onChange={e => setItemForm({ ...itemForm, minStock: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsItemModalOpen(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">Batal</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global CSS for basic animations */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-down { animation: fadeInDown 0.3s ease-out forwards; }
        .animate-slide-up { animation: slideUp 0.3s ease-out forwards; }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
      `}} />
    </div>
  );
}