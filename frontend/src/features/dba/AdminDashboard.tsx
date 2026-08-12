import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Shield, UserCircle, Save, Key, Eye, EyeOff, GraduationCap, FileText, Clock, ShieldCheck } from 'lucide-react';
import { User, Order, College, AssignmentPricing, OrderStatus, Application, SalaryLog, UserRole, SystemSettings, ChatMessage } from '../../../../shared/types';
import SettingsPanel from './SettingsPanel';
import AnalyticsBoard from './AnalyticsBoard';
import API from '../../services/api';
import SalaryManager from './SalaryManager';
import CouponManager from './CouponManager';
import AnnouncementManager from './AnnouncementManager';
import OfferManager from './OfferManager';
import PricingManager from './PricingManager';
import { WriterSalaryView } from '../writer/WriterSalaryView';
import { WriterPaymentForm } from '../writer/WriterPaymentForm';
import { WriterPaymentDetails } from '../../../../shared/types';
import { OrderChatView } from '../../components/chat/OrderChatView';
import { WriterCommunityChatView } from '../../components/chat/WriterCommunityChatView';

interface AdminDashboardProps {
  admin: User;
  orders: Order[];
  colleges: College[];
  pricing: AssignmentPricing;
  applications: Application[];
  salaries: SalaryLog[];
  upiId: string;
  qrCode: string;
  commissionPct: number;
  websiteName: string;
  maintenanceMode: boolean;
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  setColleges: React.Dispatch<React.SetStateAction<College[]>>;
  setPricing: (p: AssignmentPricing) => void;
  setGlobalUpi: (u: string) => void;
  setGlobalQr: (q: string) => void;
  setCommissionPct: (p: number) => void;
  setWebsiteName: (n: string) => void;
  setMaintenanceMode: (m: boolean) => void;
  setAdminUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setSalaries: React.Dispatch<React.SetStateAction<SalaryLog[]>>;
  setApplications: React.Dispatch<React.SetStateAction<Application[]>>;
  onLogout: () => void;
  setView: (v: string) => void;
  updateOrderStatus: (id: string, status: OrderStatus, extra?: Partial<Order>) => void;
  acceptOrder: (id: string) => void;
  rejectOrder: (id: string, reason?: string) => void;
  completeOrder: (id: string) => void;
  onApproveApp: (id: string) => void;
  onRejectApp: (id: string) => void;
  onApproveCollege: (id: string) => void;
  onUpdateAdminPassword: (uid: string, pass: string) => void;
  onUpdateDob: (uid: string, dob: string) => void;
  onResetAdmin: (uid: string) => void;
  onUpdateBankDetails: (d: string) => void;
  activeTab: string;
  adminUsers: User[];
  addChatMessage: (text: string) => void;
  addOrderMessage: (orderId: string, text: string, sender: User) => void;
  onRefresh: () => void;
  maintenanceLogs?: any[];
  refreshState?: () => Promise<void>;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  admin, orders, colleges, pricing, applications, salaries, settings, setSettings, updateOrderStatus, 
  acceptOrder, rejectOrder, completeOrder,
  onApproveApp, onRejectApp, onLogout, activeTab, adminUsers, setColleges, onUpdateAdminPassword, setPricing, addChatMessage,
  setAdminUsers, setOrders, setApplications, setSalaries, onApproveCollege, addOrderMessage, onUpdateDob, onResetAdmin, setView, onRefresh, maintenanceLogs = [], refreshState
}) => {
  const isMain = admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId);
  const [chatInput, setChatInput] = useState('');
  const [orderChatInput, setOrderChatInput] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState<'LIST' | 'DETAILS'>('LIST');
  const [viewWritersCollege, setViewWritersCollege] = useState<College | null>(null);
  const [writerSearchQuery, setWriterSearchQuery] = useState('');
  const [reasonModal, setReasonModal] = useState<{orderId: string, action: 'CANCEL' | 'LEAVE' | 'REJECT'} | null>(null);
  const [reasonText, setReasonText] = useState("");
  const [writerPaymentView, setWriterPaymentView] = useState<'VIEW' | 'UPDATE'>('VIEW');
  const [writerPaymentDetails, setWriterPaymentDetails] = useState<WriterPaymentDetails | null>(null);

  useEffect(() => {
    if (admin.role === UserRole.WRITER) {
      const token = localStorage.getItem('token');
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      fetch('/api/v1/salaries/writer/payment-details', { headers, credentials: 'include' })
        .then(r => r.json())
        .then(data => setWriterPaymentDetails(data.id ? data : null))
        .catch(console.error);
    }
  }, [admin.id, admin.role]);

  const getWritersForCollege = useCallback((c: College) => {
    const writersMap = new Map<string, {
      id: string;
      writerId: string;
      name: string;
      email: string;
      phone?: string;
      dob?: string;
      status: string;
      role: string;
      department?: string;
    }>();

    // 1. From adminUsers (Registered Writer accounts)
    adminUsers.forEach(u => {
      const isWriterRole = u.role === UserRole.WRITER || (u.role as string) === 'WRITER';
      if (!isWriterRole) return;

      const userCollegeId = String(u.collegeId || '').trim().toLowerCase();
      const userCollegeName = String((u as any).collegeName || (u as any).college || '').trim().toLowerCase();
      const targetId = String(c.id || '').trim().toLowerCase();
      const targetShort = String(c.shortName || '').trim().toLowerCase();
      const targetName = String(c.name || '').trim().toLowerCase();

      const matches = (
        (userCollegeId && (userCollegeId === targetId || userCollegeId === targetShort || userCollegeId === targetName)) ||
        (userCollegeName && (userCollegeName === targetName || userCollegeName === targetId || userCollegeName === targetShort))
      );

      if (matches) {
        const key = (u.email || u.id).trim().toLowerCase();
        writersMap.set(key, {
          id: u.id,
          writerId: u.adminId || u.id,
          name: u.name || 'Writer',
          email: u.email || '',
          phone: u.phone || u.mobile || 'N/A',
          dob: u.dob || 'N/A',
          status: u.accountStatus || u.status || 'ACTIVE',
          role: 'WRITER',
          department: (u as any).department
        });
      }
    });

    // 2. From approved applications
    applications.forEach(app => {
      if (app.status !== 'APPROVED') return;

      const appCollege = String(app.college || '').trim().toLowerCase();
      const targetId = String(c.id || '').trim().toLowerCase();
      const targetShort = String(c.shortName || '').trim().toLowerCase();
      const targetName = String(c.name || '').trim().toLowerCase();

      const matches = (
        appCollege === targetName || appCollege === targetId || appCollege === targetShort
      );

      if (matches) {
        const key = (app.email || app.id).trim().toLowerCase();
        if (!writersMap.has(key)) {
          writersMap.set(key, {
            id: app.id,
            writerId: app.adminId || `WR-${app.id.substring(0, 6).toUpperCase()}`,
            name: app.name || 'Writer Applicant',
            email: app.email || '',
            phone: app.contact || app.phone || app.mobile || 'N/A',
            dob: app.dob || 'N/A',
            status: 'APPROVED',
            role: 'WRITER',
            department: app.department
          });
        }
      }
    });

    return Array.from(writersMap.values());
  }, [adminUsers, applications]);

  const selectedOrder = useMemo(() => orders.find(o => o.id === selectedOrderId), [orders, selectedOrderId]);
  const selectedApp = useMemo(() => applications.find(a => a.id === selectedAppId), [applications, selectedAppId]);
  const [showToast, setShowToast] = useState(false);

  const triggerToast = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  useEffect(() => {
    if (activeTab === 'SUPPORT_ADMIN') {
      fetch('/api/tickets').then(r => r.json()).then(setSupportTickets).catch(console.error);
    }
  }, [activeTab]);

  const handleResolveTicket = async (ticketId: string) => {
    try {
      await fetch(`/api/tickets/${ticketId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'RESOLVED' }) });
      setSupportTickets(supportTickets.map(t => t.id === ticketId ? { ...t, status: 'RESOLVED' } : t));
    } catch(e) { console.error('Failed to resolve ticket', e); }
  };

  const [profileForm, setProfileForm] = useState({
    dob: admin.dob || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPass, setShowPass] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const orderChatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [settings?.chat?.messages, activeTab]);

  useEffect(() => {
    orderChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [orders, selectedOrderId]);

  const isSameCollegeFE = (c1Input?: string, c2Input?: string, allColleges: College[] = []) => {
    if (!c1Input || !c2Input) return false;
    const c1 = String(c1Input).trim().toLowerCase();
    const c2 = String(c2Input).trim().toLowerCase();
    if (c1 === c2) return true;
    if ((c1 === '1' && c2 === 'srmap') || (c1 === 'srmap' && c2 === '1')) return true;
    if ((c1 === '2' && c2 === 'vit') || (c1 === 'vit' && c2 === '2')) return true;

    const f1 = allColleges.find(c => String(c.id).toLowerCase() === c1 || String(c.name||'').toLowerCase() === c1 || (c.shortName && String(c.shortName).toLowerCase() === c1));
    const f2 = allColleges.find(c => String(c.id).toLowerCase() === c2 || String(c.name||'').toLowerCase() === c2 || (c.shortName && String(c.shortName).toLowerCase() === c2));
    if (f1 && f2) return String(f1.id) === String(f2.id);
    if (f1) return String(f1.id).toLowerCase() === c2 || String(f1.name||'').toLowerCase() === c2 || (f1.shortName && String(f1.shortName).toLowerCase() === c2);
    if (f2) return String(f2.id).toLowerCase() === c1 || String(f2.name||'').toLowerCase() === c1 || (f2.shortName && String(f2.shortName).toLowerCase() === c1);
    return false;
  };

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (admin.hiddenOrders && admin.hiddenOrders.length > 0) {
      list = list.filter(o => !admin.hiddenOrders?.includes(o.id));
    }

    if (admin.role === UserRole.WRITER) {
      list = list.filter(o => {
        const sameCollege = isSameCollegeFE(o.collegeId, admin.collegeId, colleges);
        if (!sameCollege) return false;
        
        if (o.currentOwnerId === admin.id || o.writerId === admin.id) return true;
        if (o.currentOwnerId && o.currentOwnerId !== admin.id) return false;
        if (o.writerId && o.writerId !== admin.id) return false;
        
        const isSRM = isSameCollegeFE(o.collegeId, '1', colleges);
        const isPoolStatus = isSRM 
          ? (o.status === OrderStatus.ORDER_ACCEPTED)
          : (o.status === OrderStatus.ORDER_ACCEPTED || o.status === OrderStatus.PENDING_PAYMENT);
        
        return isPoolStatus && !o.rejectedBy?.includes(admin.id);
      });
    }
    return list;
  }, [orders, admin, colleges]);

  const handleHideOrder = (orderId: string) => {
    if (confirm("Hide this order from your view? (This will not delete the order)")) {
      setAdminUsers(prev => prev.map(u => 
        u.id === admin.id 
          ? { ...u, hiddenOrders: [...(u.hiddenOrders || []), orderId] }
          : u
      ));
    }
  };

  const handleReassign = (orderId: string) => {
    const writerId = prompt("Enter the ID of the writer to reassign to (must be in your college):");
    if (!writerId) return;
    
    const targetWriter = adminUsers.find(u => (u.id === writerId || u.adminId === writerId) && u.role === UserRole.WRITER && u.collegeId === admin.collegeId);
    if (!targetWriter) {
      alert("Invalid writer ID or writer not in your college.");
      return;
    }

    if (confirm(`Reassign this order to ${targetWriter.name}?`)) {
      updateOrderStatus(orderId, OrderStatus.WRITER_ASSIGNED, { writerId: targetWriter.id });
      alert("Order reassigned successfully.");
    }
  };

  const handleChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    addChatMessage(chatInput);
    setChatInput('');
  };

  const handleRemoveCollege = (id: string) => {
    if (confirm("Are you sure you want to remove this college?")) {
      setColleges(prev => prev.filter(c => c.id !== id));
    }
  };

  const handleAddCollege = () => {
    const name = prompt("Enter College Name:");
    if (!name) return;
    const shortName = prompt("Enter College Short Name (e.g. SRMAP):");
    if (!shortName) return;
    const adminEmail = prompt("Enter Admin Email (optional):") || "";
    const newCollege: College = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      shortName,
      adminName: "Manual Entry",
      adminEmail,
      status: 'active',
      addedDate: new Date().toISOString(),
      isApproved: true,
      isFrozen: false
    };
    setColleges(prev => [...prev, newCollege]);
  };

  const exportToCSV = () => {
    const headers = ['Order ID', 'Date', 'Customer', 'Phone', 'College', 'Service', 'Amount', 'Status'];
    const rows = filteredOrders.map(o => [
      o.id,
      new Date(o.createdAt).toLocaleDateString(),
      o.userName,
      o.userPhone || 'N/A',
      o.collegeName,
      o.assignmentType,
      o.subject,
      o.amount,
      o.status
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Orders_Report_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4'); // landscape
    doc.setFontSize(22);
    doc.text(`${settings?.general?.websiteName || 'AssignServiceHub'} - Comprehensive Order Report`, 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated by: ${admin.name} (${admin.role}) | ${new Date().toLocaleString()}`, 14, 28);
    
    const tableData = filteredOrders.map(o => [
      o.id,
      new Date(o.createdAt).toLocaleDateString(),
      o.userName,
      o.userPhone || 'N/A',
      o.collegeName,
      o.assignmentType,
      `Rs. ${o.amount}`,
      (o.status ?? "").replace(/_/g, ' ')
    ]);

    autoTable(doc, {
      startY: 35,
      head: [['ID', 'Date', 'Customer', 'Phone', 'College', 'Service', 'Amount', 'Status']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 20 },
        2: { cellWidth: 30 },
        6: { cellWidth: 40 }
      }
    });

    doc.save(`Complete_Report_${new Date().getTime()}.pdf`);
  };

  const collegeOrders = useMemo(() => orders.filter(o => isSameCollegeFE(o.collegeId, admin.collegeId, colleges)), [orders, admin.collegeId, colleges]);
  const activeCollegeOrders = useMemo(() => {
    let list = collegeOrders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
    if (admin.role === UserRole.WRITER) {
      list = list.filter(o => {
        // Show if I own it
        if (o.currentOwnerId === admin.id || o.writerId === admin.id) return true;
        // Hide if someone else owns it
        if (o.currentOwnerId || o.writerId) return false;
        // Show if it's in pool
        return true;
      });
    }
    return list;
  }, [collegeOrders, admin]);

  const renderCustomerChart = () => (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-8 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Customer Chart & Order Activity</h3>
          <p className="text-xs text-slate-500 font-medium">Real-time updates for {colleges.find(c => c.id === admin.collegeId)?.name || 'Your College'}</p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase">{activeCollegeOrders.length} Private Chats</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeCollegeOrders.map(o => (
          <div key={o.id} className="group p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer" onClick={() => { setSelectedOrderId(o.id); setView('ORDERS'); }}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{o.id}</p>
                <h4 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{o.userName}</h4>
              </div>
              <span className={`badge ${o.status === OrderStatus.WRITER_ASSIGNED ? 'badge-success' : 'badge-info'}`}>{(o.status ?? "").replace(/_/g, ' ')}</span>
            </div>
            
            <p className="text-xs text-slate-500 line-clamp-2 mb-4 h-8">{o.description}</p>
            
            <div className="flex items-center justify-between pt-4 border-t border-slate-200/50">
               <div className="flex -space-x-2">
                 {o.files?.slice(0, 3).map((f, i) => (
                   <div key={i} className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
                     <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                   </div>
                 ))}
                 {(o.files?.length || 0) > 3 && <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500">+{o.files!.length - 3}</div>}
               </div>
               <div className="flex items-center gap-1.5 text-blue-600 text-[10px] font-bold uppercase">
                 Chat Now
                 <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
               </div>
            </div>
          </div>
        ))}
        {activeCollegeOrders.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 italic text-sm">No active customer orders for this college.</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-10 pb-20 relative">
      {/* Saved Successfully Floating Toast */}
      {showToast && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-green-600 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-green-500/20 flex items-center gap-3 border border-green-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/></svg>
            <span className="font-bold text-sm">Saved Successfully</span>
          </div>
        </div>
      )}

      {((admin.role === UserRole.DBA && !!admin.collegeId) || admin.role === UserRole.WRITER) && activeTab === 'DASHBOARD' && renderCustomerChart()}
      {activeTab === 'COUPONS' && isMain && <CouponManager />}
      {activeTab === 'ANNOUNCEMENTS' && isMain && <AnnouncementManager settings={settings} setSettings={setSettings} />}
      {activeTab === 'COUNTDOWN' && isMain && <OfferManager settings={settings} setSettings={setSettings} />}
      {activeTab === 'PRICING_ENGINE' && isMain && <PricingManager settings={settings} setSettings={setSettings} refreshState={refreshState} />}
      {activeTab === 'CHAT' && <WriterCommunityChatView currentUser={admin} />}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
            {activeTab === 'DASHBOARD' ? (admin.role === UserRole.DBA ? 'DBA Dashboard' : 'Writer Dashboard') : activeTab === 'CHAT' ? (admin.role === UserRole.DBA ? 'DBA Chat' : 'Writer Chat') : activeTab === 'APPS' ? 'Applications' : activeTab === 'ORDERS' ? 'Orders' : activeTab === 'COLLEGES' ? 'Colleges' : activeTab === 'ADMIN_PAYMENTS' ? 'Writer Payouts' : activeTab === 'MY_PAYMENTS' ? 'My Earnings' : activeTab === 'COUPONS' ? 'Coupons' : activeTab === 'ANNOUNCEMENTS' ? 'Announcements' : activeTab === 'COUNTDOWN' ? 'Countdown Banners' : activeTab === 'PRICING_ENGINE' ? 'Pricing Engine' : activeTab === 'PROFILE' ? 'My Profile' : activeTab}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-sm text-slate-500 font-medium capitalize">{admin.name} • {admin.role?.toLowerCase()?.replace('_', ' ') || ""}</p>
            {admin.adminId && <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-black uppercase tracking-widest">{admin.adminId}</span>}
          </div>
        </div>
        <div className="flex gap-3">
          {activeTab === 'COLLEGES' && isMain && (
            <button 
              onClick={handleAddCollege}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-blue-700 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
              Add College
            </button>
          )}
          {activeTab === 'DASHBOARD' && (
            <div className="flex gap-2">
              <button 
                onClick={exportToCSV}
                className="px-6 py-2.5 bg-white text-slate-900 border-2 border-slate-900 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 17v-2a2 2 0 012-2h2a2 2 0 012 2v2m-6 0h6"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>
                CSV Export
              </button>
              <button 
                onClick={exportToPDF}
                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-black transition-all flex items-center gap-2 shadow-lg shadow-slate-900/10"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                PDF Report
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'ORDERS' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <div className={`${selectedOrderId ? 'xl:col-span-2' : 'xl:col-span-3'} bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-5">OrderID</th>
                    <th className="px-6 py-5">ServiceType</th>
                    
                    <th className="px-6 py-5">DueDate</th>
                    <th className="px-6 py-5">Urgency</th>
                    <th className="px-6 py-5">Amount</th>
                    <th className="px-6 py-5">Status</th>
                    <th className="px-6 py-5">Action</th>
                    <th className="px-6 py-5 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.length === 0 ? (
                    <tr><td colSpan={9} className="py-20 text-center text-slate-300 italic">No orders found.</td></tr>
                  ) : (
                    filteredOrders.map(o => (
                      <tr key={o.id} className={`hover:bg-slate-50/50 transition-all cursor-pointer ${selectedOrderId === o.id ? 'bg-blue-50/30' : ''}`} onClick={() => setSelectedOrderId(prev => prev === o.id ? null : o.id)}>
                        <td className="px-6 py-5">
                          <p className="font-mono text-[10px] font-bold text-slate-900">{o.id}</p>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs font-medium text-slate-600">{o.assignmentType}</p>
                        </td>
                        
                        <td className="px-6 py-5">
                          <p className="text-xs text-slate-600">{o.deadline}</p>
                        </td>
                        <td className="px-6 py-5">
                           <span className={`text-[10px] font-black uppercase ${o.isUrgent ? 'text-amber-600' : 'text-slate-400'}`}>
                             {o.isUrgent ? 'Yes' : 'No'}
                           </span>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs font-black text-slate-900">₹{o.amount}</p>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-col gap-2" onClick={e => e.stopPropagation()}>
                            {((admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId || isSameCollegeFE(admin.collegeId, o.collegeId, colleges)) && (!o.currentOwnerId || o.currentOwnerId === admin.id)) || (admin.role === UserRole.WRITER && (o.currentOwnerId === admin.id || o.writerId === admin.id))) ? (
                              <select 
                                className={`badge border-none outline-none appearance-none cursor-pointer ${o.status === OrderStatus.COMPLETED ? 'badge-success' : 'badge-warning'}`}
                                value={o.status}
                                onChange={(e) => {
                                  const newStatus = e.target.value as OrderStatus;
                                  if (newStatus === OrderStatus.CANCELLED) {
                                    setReasonModal({ orderId: o.id, action: 'CANCEL' });
                                  } else {
                                    updateOrderStatus(o.id, newStatus);
                                  }
                                }}
                              >
                                {(() => {
                                  let allowedStatuses = [
                                    OrderStatus.PENDING_PAYMENT,
                                    OrderStatus.ORDER_ACCEPTED,
                                    OrderStatus.IN_PROGRESS,
                                    OrderStatus.COMPLETED,
                                    OrderStatus.DELIVERED,
                                    OrderStatus.CANCELLED
                                  ];
                                  
                                  if (!allowedStatuses.includes(o.status as OrderStatus)) {
                                    allowedStatuses = [o.status as OrderStatus, ...allowedStatuses];
                                  }

                                  const flow = [
                                    OrderStatus.PENDING_PAYMENT,
                                    OrderStatus.ORDER_ACCEPTED,
                                    OrderStatus.IN_PROGRESS,
                                    OrderStatus.COMPLETED,
                                    OrderStatus.DELIVERED
                                  ];
                                  const currentIndex = flow.indexOf(o.status as OrderStatus);
                                  return allowedStatuses.map(s => {
                                    let disabled = false;
                                    const sIndex = flow.indexOf(s as OrderStatus);
                                    
                                    if (currentIndex !== -1 && sIndex !== -1 && sIndex < currentIndex) {
                                      disabled = true; 
                                    }
                                    
                                    if ((o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REJECTED) && s !== o.status) {
                                      disabled = true;
                                    }
                                    
                                    let displayName = (s ?? "").replace(/_/g, ' ');
                                    if (s === OrderStatus.PENDING_PAYMENT) displayName = 'Pending Payment';
                                    if (s === OrderStatus.ORDER_ACCEPTED) displayName = 'Payment Verified';
                                    if (s === OrderStatus.IN_PROGRESS) displayName = 'Work In Progress';
                                    if (s === OrderStatus.COMPLETED) displayName = 'Completed';
                                    if (s === OrderStatus.DELIVERED) displayName = 'Delivered';
                                    if (s === OrderStatus.CANCELLED) displayName = 'Canceled';

                                    return <option key={s} value={s} disabled={disabled}>{displayName}</option>;
                                  });
                                })()}
                              </select>
                            ) : (
                              <span className={`badge ${o.status === OrderStatus.COMPLETED ? 'badge-success' : 'badge-warning'}`}>{(o.status ?? "").replace(/_/g, ' ')}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex gap-2 items-center" onClick={e => e.stopPropagation()}>
                            <button 
                              onClick={() => setSelectedOrderId(o.id)}
                              className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-blue-100 transition-colors"
                            >
                              View
                            </button>
                            
                            {admin.role === UserRole.WRITER && (
                              <div className="flex gap-2">
                                {(() => {
                                  const isSRM = isSameCollegeFE(o.collegeId, '1', colleges);
                                  const canAccept = isSRM 
                                    ? (o.status === OrderStatus.ORDER_ACCEPTED)
                                    : (o.status === OrderStatus.ORDER_ACCEPTED || o.status === OrderStatus.PENDING_PAYMENT);
                                  
                                  return canAccept && !o.writerId && (
                                    <button 
                                      onClick={() => {
                                        if (confirm("Accept this assignment?")) {
                                          acceptOrder(o.id);
                                        }
                                      }}
                                      className="bg-green-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-green-700 shadow-sm"
                                    >
                                      Accept
                                    </button>
                                  );
                                })()}
                                {(o.status === OrderStatus.ORDER_ACCEPTED || o.status === OrderStatus.PENDING_PAYMENT) && !o.writerId && (
                                  <button 
                                    onClick={() => {
                                      setReasonModal({ orderId: o.id, action: 'CANCEL' });
                                    }}
                                    className="bg-red-50 text-red-600 px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-red-100"
                                  >
                                    Cancel Order
                                  </button>
                                )}
                                {o.status === OrderStatus.IN_PROGRESS && o.writerId === admin.id && (
                                  <>
                                    <button 
                                      onClick={() => {
                                        if (confirm("Mark as completed?")) {
                                          completeOrder(o.id);
                                        }
                                      }}
                                      className="bg-blue-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-blue-700"
                                    >
                                      Complete
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setReasonModal({ orderId: o.id, action: 'LEAVE' });
                                      }}
                                      className="bg-red-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-red-700 ml-1"
                                    >
                                      Leave Order
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                            
                            {admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId || isSameCollegeFE(admin.collegeId, o.collegeId, colleges)) && (!o.currentOwnerId || o.currentOwnerId === admin.id) && (
                              <div className="flex gap-2">
                                {(o.status === OrderStatus.PENDING || o.status === OrderStatus.PENDING_PAYMENT) && (
                                  <button 
                                    onClick={() => {
                                      if (confirm("Verify payment and move to pool?")) {
                                        updateOrderStatus(o.id, OrderStatus.ORDER_ACCEPTED);
                                      }
                                    }}
                                    className="bg-orange-500 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-orange-600 shadow-sm"
                                  >
                                    Verify Payment
                                  </button>
                                )}
                                {o.status === OrderStatus.COMPLETED && (
                                  <button 
                                    onClick={() => {
                                      if (confirm("Deliver this order to the customer?")) {
                                        updateOrderStatus(o.id, OrderStatus.DELIVERED);
                                      }
                                    }}
                                    className="bg-green-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-green-700 shadow-sm"
                                  >
                                    Deliver
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                            {/* Hide/Remove button for everyone except User */}
                            {(admin.role !== UserRole.CUSTOMER) && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (o.writerId === admin.id && o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.DELIVERED) {
                                    if (confirm("You are assigned to this order. You must reassign it to another writer before removing it from your list. Reassign now?")) {
                                      handleReassign(o.id);
                                    }
                                    return;
                                  }
                                  handleHideOrder(o.id);
                                }}
                                className="text-slate-300 hover:text-slate-600 p-1"
                                title="Hide from my view"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"/></svg>
                              </button>
                            )}

                            {/* Actual Delete button for Main/College Admin */}
                            {admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId || isSameCollegeFE(admin.collegeId, o.collegeId, colleges)) && (!o.currentOwnerId || o.currentOwnerId === admin.id) && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm("Permanently delete this order for EVERYONE?")) {
                                    API.delete(`/api/orders/${o.id}`)
                                      .then(() => setOrders(prev => prev.filter(x => x.id !== o.id)))
                                      .catch(err => alert("Failed to delete order: " + (err.message || err)));
                                  }
                                }}
                                className="text-red-300 hover:text-red-500 p-1"
                                title="Delete Permanently"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedOrderId && selectedOrder && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col h-[700px] animate-in slide-in-from-right-4 duration-500">
              <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Order Details</span>
                  <span className="text-xs font-bold text-slate-900">#{selectedOrderId}</span>
                </div>
                <button onClick={() => setSelectedOrderId(null)} className="text-slate-400 hover:text-slate-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Core Details Section */}
                <div className="grid grid-cols-2 gap-y-7 gap-x-10 text-sm">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Customer Name</p>
                    <p className="font-bold text-slate-900">{selectedOrder.userName}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Student Contact</p>
                    <p className="font-bold text-slate-900">{selectedOrder.userPhone}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Service Category</p>
                    <p className="font-bold text-blue-600">{selectedOrder.assignmentType}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Subject Matter</p>
                    <p className="font-bold text-slate-900">{selectedOrder.subject}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deadline Date</p>
                    <p className="font-bold text-red-600">{new Date(selectedOrder.deadline).toLocaleDateString()} at {selectedOrder.deadlineTime || '11:59 PM'}</p>
                  </div>
                   <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assignment Pricing</p>
                    <p className="font-bold text-green-600">₹{selectedOrder.amount || 0}</p>
                  </div>
                </div>

                {selectedOrder.pricingSnapshot && (
                  <div className="space-y-4 pt-6 border-t border-slate-100">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Pricing Snapshot (At Time of Order)</h4>
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-500">{selectedOrder.pricingSnapshot.serviceLabel} Base</span>
                        <span className="text-slate-900 font-bold">₹{selectedOrder.pricingSnapshot.basePrice}</span>
                      </div>
                      {selectedOrder.pricingSnapshot.paperCost > 0 && (
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-500">Paper Pricing</span>
                          <span className="text-slate-900 font-bold">₹{selectedOrder.pricingSnapshot.paperCost}</span>
                        </div>
                      )}
                      {selectedOrder.pricingSnapshot.materialCost > 0 && (
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-500">Material Cost</span>
                          <span className="text-slate-900 font-bold">₹{selectedOrder.pricingSnapshot.materialCost}</span>
                        </div>
                      )}
                      {selectedOrder.pricingSnapshot.urgencyCharge > 0 && (
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-500">Urgency Charge</span>
                          <span className="text-amber-600 font-bold">₹{selectedOrder.pricingSnapshot.urgencyCharge}</span>
                        </div>
                      )}
                      {selectedOrder.pricingSnapshot.couponDiscount > 0 && (
                        <div className="flex justify-between text-xs font-medium text-green-600">
                          <span className="font-bold">Discount ({selectedOrder.couponCode || 'Coupon'})</span>
                          <span className="font-black">-₹{selectedOrder.pricingSnapshot.couponDiscount}</span>
                        </div>
                      )}
                      <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                        <span className="text-sm font-black text-slate-900 uppercase">Final Paid Amount</span>
                        <span className="text-lg font-black text-blue-600">₹{selectedOrder.amount}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Project Description</p>
                  <div className="text-xs text-slate-600 bg-slate-50 p-5 rounded-2xl border border-slate-100 leading-relaxed font-medium">
                    {selectedOrder.description || "No description provided."}
                  </div>
                </div>

                {/* Assignment Files Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Assignment Files</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Files: {selectedOrder.files?.length || 0}</span>
                  </div>
                  
                  {selectedOrder.files && selectedOrder.files.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3">
                      {selectedOrder.files.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl hover:border-blue-400 transition-all shadow-sm group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors text-xs font-black">
                               #{idx + 1}
                             </div>
                             <div className="flex flex-col">
                               <span className="text-xs font-bold text-slate-900 truncate max-w-[150px]">Required Resource</span>
                               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Shared by Student</span>
                             </div>
                          </div>
                          <div className="flex gap-2">
                             <a href={file} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                               Open
                             </a>
                             <a href={file} download className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                               Download
                             </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">No files provided by customer</p>
                    </div>
                  )}
                </div>

                {/* Final Work Section (if uploaded by writer) */}
                {selectedOrder.finalFileUrl && (
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-black text-green-700 uppercase tracking-widest">Completed Assignment</h4>
                    <div className="flex items-center justify-between p-4 bg-green-50 border border-green-100 rounded-2xl shadow-sm group">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 bg-green-600 text-white rounded-xl flex items-center justify-center">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                         </div>
                         <div className="flex flex-col">
                           <span className="text-xs font-bold text-slate-900">Final Deliverable</span>
                           <span className="text-[9px] text-green-600 font-bold uppercase tracking-widest">Uploaded by Writer</span>
                         </div>
                      </div>
                      <div className="flex gap-2">
                         <a href={selectedOrder.finalFileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-white text-green-700 hover:bg-green-600 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                           Open
                         </a>
                         <a href={selectedOrder.finalFileUrl} download className="flex items-center gap-2 px-3 py-1.5 bg-green-700 text-white hover:bg-green-800 rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                           Download
                         </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Payment Proof Section */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                   <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Payment Verification</h4>
                   {selectedOrder.paymentScreenshotUrl ? (
                     <div className="space-y-4">
                        <div className="rounded-3xl border border-slate-200 overflow-hidden bg-slate-50 shadow-inner group relative">
                           <img src={selectedOrder.paymentScreenshotUrl} alt="Payment Proof" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
                           <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <button onClick={() => window.open(selectedOrder.paymentScreenshotUrl)} className="bg-white text-slate-900 px-6 py-2 rounded-full font-bold shadow-2xl transform scale-90 group-hover:scale-100 transition-all">Preview Full Image</button>
                           </div>
                        </div>
                        <div className="flex gap-3">
                           <a href={selectedOrder.paymentScreenshotUrl} target="_blank" rel="noreferrer" className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-[10px] font-bold uppercase transition-all">View Full Proof</a>
                           <a href={selectedOrder.paymentScreenshotUrl} download className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 hover:bg-slate-900 hover:text-white rounded-xl text-[10px] font-bold uppercase transition-all">Download Proof</a>
                        </div>
                     </div>
                   ) : (
                     <div className="text-center py-6 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                       <p className="text-[10px] font-bold text-slate-400 uppercase">Payment proof not yet uploaded by customer</p>
                     </div>
                   )}
                </div>

                {/* Order Timeline Section */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Order Timeline</h4>
                  <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                    {selectedOrder.timeline && selectedOrder.timeline.length > 0 ? (
                      selectedOrder.timeline.map((entry, idx) => (
                        <div key={idx} className="relative pl-8 group">
                          <div className={`absolute left-0 top-1 w-6 h-6 rounded-full border-2 border-white shadow-sm flex items-center justify-center z-10 transition-colors ${idx === (selectedOrder.timeline?.length || 0) - 1 ? 'bg-blue-600' : 'bg-slate-200'}`}>
                             <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                          </div>
                          <div className="flex flex-col gap-1">
                             <div className="flex justify-between items-center">
                               <span className="text-[10px] font-black text-slate-900 uppercase">{(entry.status ?? "").replace(/_/g, ' ')}</span>
                               <span className="text-[9px] text-slate-400 font-bold">{new Date(entry.timestamp).toLocaleString()}</span>
                             </div>
                             <p className="text-xs text-slate-600 font-medium">By {entry.updatedBy}</p>
                             {entry.remarks && (
                               <p className="text-[10px] text-slate-500 italic bg-slate-50 p-2 rounded-lg mt-1 border border-slate-100">{entry.remarks}</p>
                             )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic pl-8">No timeline recorded yet.</p>
                    )}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-2">Order Communication Chat</h4>
                  <OrderChatView order={selectedOrder} currentUser={admin} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}


      {activeTab === 'COLLEGES' && isMain && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-5">College Name</th>
                  <th className="px-8 py-5">No. of Writers</th>
                  <th className="px-8 py-5">Status</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {colleges.map(c => {
                  const writersList = getWritersForCollege(c);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-bold text-slate-900">{c.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono uppercase">{c.shortName}</p>
                      </td>
                      <td className="px-8 py-5">
                        <button
                          onClick={() => {
                            setWriterSearchQuery('');
                            setViewWritersCollege(c);
                          }}
                          className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-blue-100 shadow-xs active:scale-95 cursor-pointer"
                        >
                          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                          <span>{writersList.length} {writersList.length === 1 ? 'Writer' : 'Writers'}</span>
                        </button>
                      </td>
                      <td className="px-8 py-5">
                        <span className={`badge ${c.isApproved ? 'badge-success' : 'badge-warning'}`}>{c.isApproved ? 'Approved' : 'Pending'}</span>
                      </td>
                      <td className="px-8 py-5 text-right flex justify-end gap-3">
                        {!c.isApproved && (
                          <button onClick={() => onApproveCollege(c.id)} className="text-[10px] font-black uppercase text-blue-600 hover:bg-blue-50 px-3 py-1 rounded-lg">Approve</button>
                        )}
                        <button onClick={() => handleRemoveCollege(c.id)} className="text-[10px] font-black uppercase text-red-500 hover:bg-red-50 px-3 py-1 rounded-lg">Remove</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Writer Details Modal */}
          {viewWritersCollege && (() => {
            const collegeWriters = getWritersForCollege(viewWritersCollege);
            const filteredWriters = collegeWriters.filter(w => 
              w.name.toLowerCase().includes(writerSearchQuery.toLowerCase()) ||
              w.writerId.toLowerCase().includes(writerSearchQuery.toLowerCase()) ||
              w.email.toLowerCase().includes(writerSearchQuery.toLowerCase()) ||
              (w.phone && w.phone.toLowerCase().includes(writerSearchQuery.toLowerCase()))
            );

            return (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                  
                  {/* Header */}
                  <div className="p-6 md:p-8 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xl">
                        🏛️
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold text-white">{viewWritersCollege.name}</h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase border border-blue-400/30">
                            {viewWritersCollege.shortName}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Approved Writers for this institution ({collegeWriters.length} Total)
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setViewWritersCollege(null)}
                      className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Controls / Search */}
                  <div className="p-4 md:p-6 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full sm:w-80">
                      <input
                        type="text"
                        placeholder="Search writer by name, ID or email..."
                        value={writerSearchQuery}
                        onChange={(e) => setWriterSearchQuery(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all pl-10"
                      />
                      <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    </div>

                    <div className="text-xs text-slate-500 font-semibold">
                      Showing {filteredWriters.length} of {collegeWriters.length} Writers
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 overflow-y-auto flex-1">
                    {filteredWriters.length === 0 ? (
                      <div className="py-16 text-center space-y-3">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 text-2xl mx-auto">
                          ✍️
                        </div>
                        <p className="text-slate-600 font-bold text-sm">No writers found for this college</p>
                        <p className="text-slate-400 text-xs max-w-sm mx-auto">
                          {writerSearchQuery ? 'Try clearing your search query.' : 'When writer applications are approved, they will automatically appear here.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-100/70 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                              <th className="px-6 py-4">Writer Name</th>
                              <th className="px-6 py-4">Writer ID</th>
                              <th className="px-6 py-4">Contact Info</th>
                              <th className="px-6 py-4">Date of Birth</th>
                              <th className="px-6 py-4">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {filteredWriters.map(w => (
                              <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4">
                                  <p className="font-bold text-slate-900 text-sm">{w.name}</p>
                                  {w.department && <p className="text-[10px] text-slate-500 font-medium">{w.department}</p>}
                                </td>
                                <td className="px-6 py-4">
                                  <span className="font-mono text-xs font-extrabold text-blue-700 bg-blue-50 border border-blue-200/60 px-2.5 py-1 rounded-lg inline-block">
                                    {w.writerId}
                                  </span>
                                </td>
                                <td className="px-6 py-4 space-y-0.5">
                                  <p className="font-medium text-slate-800">{w.email}</p>
                                  <p className="text-[10px] text-slate-500">{w.phone}</p>
                                </td>
                                <td className="px-6 py-4">
                                  <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                    {w.dob}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                    {w.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                    <button
                      onClick={() => setViewWritersCollege(null)}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
                    >
                      Close
                    </button>
                  </div>

                </div>
              </div>
            );
          })()}
        </div>
      )}

      {activeTab === 'APPS' && isMain && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <div className={`${selectedAppId ? 'xl:col-span-2' : 'xl:col-span-3'} bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Applicant</th>
                    <th className="px-8 py-5">College Details</th>
                    <th className="px-8 py-5">Applied Date</th>
                    <th className="px-8 py-5">Status</th>
                    <th className="px-8 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.length === 0 ? (
                    <tr><td colSpan={5} className="py-20 text-center text-slate-300 italic">No applications found.</td></tr>
                  ) : (
                    applications.map(app => (
                      <tr key={app.id} className={`hover:bg-slate-50/50 cursor-pointer transition-all ${selectedAppId === app.id ? 'bg-blue-50/30' : ''}`} onClick={() => setSelectedAppId(prev => prev === app.id ? null : app.id)}>
                        <td className="px-8 py-5">
                          <p className="font-bold text-slate-900">{app.name}</p>
                          <p className="text-[10px] text-slate-400">{app.email}</p>
                        </td>
                        <td className="px-8 py-5 text-sm font-medium text-slate-700">{app.college}</td>
                        <td className="px-8 py-5 text-xs text-slate-500">{new Date(app.timestamp).toLocaleDateString()}</td>
                        <td className="px-8 py-5">
                          <span className={`badge ${app.status === 'APPROVED' ? 'badge-success' : app.status === 'REJECTED' ? 'badge-error' : 'badge-warning'}`}>{app.status}</span>
                        </td>
                        <td className="px-8 py-5 text-right flex justify-end gap-2">
                           <button onClick={() => setSelectedAppId(app.id)} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold uppercase">View</button>
                           {app.status === 'PENDING' && (
                             <>
                               <button onClick={(e) => { e.stopPropagation(); onApproveApp(app.id); }} className="px-3 py-1 bg-green-600 text-white rounded-lg text-[10px] font-bold uppercase">Approve</button>
                               <button onClick={(e) => { e.stopPropagation(); onRejectApp(app.id); }} className="px-3 py-1 bg-red-50 text-red-600 border border-red-100 rounded-lg text-[10px] font-bold uppercase">Reject</button>
                             </>
                           )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedAppId && selectedApp && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col h-[700px] animate-in slide-in-from-right-4 duration-500">
               <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Application Profile</span>
                    <span className="text-xs font-bold text-slate-900">{selectedApp.name}</span>
                  </div>
                  <button onClick={() => setSelectedAppId(null)} className="text-slate-400 hover:text-slate-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
               </div>
               <div className="flex-1 overflow-y-auto p-6 space-y-8">
                  <div className="grid grid-cols-2 gap-6 text-sm">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                      <p className="font-semibold">{selectedApp.email}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Phone</p>
                      <p className="font-semibold">{selectedApp.phone || selectedApp.contact}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">College</p>
                      <p className="font-semibold">{selectedApp.college}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">DOB</p>
                      <p className="font-semibold text-slate-800">{selectedApp.dob || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">UPI ID (for payments)</p>
                      <p className="font-semibold text-slate-800">{selectedApp.upiId || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Skills & Expertise</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedApp.skills && selectedApp.skills.length > 0 ? (
                        selectedApp.skills.map((s, i) => (
                          <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full border border-blue-100">{s}</span>
                        ))
                      ) : <span className="text-xs text-slate-400 italic">No skills specified</span>}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">About Me / Motivation</p>
                    <div className="text-xs text-slate-600 bg-slate-50 p-5 rounded-2xl border border-slate-100 leading-relaxed font-medium">
                      {selectedApp.motivation || selectedApp.aboutMe || 'No additional information provided.'}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Verification Documents</h4>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Total: {(selectedApp.additionalFiles?.length || 0) + (selectedApp.resumeUrl ? 1 : 0) + (selectedApp.handwritingSampleUrl ? 1 : 0)}</span>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {selectedApp.resumeUrl && (
                        <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl hover:border-blue-400 transition-all shadow-sm group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                             </div>
                             <div className="flex flex-col">
                               <span className="text-xs font-bold text-slate-900">Professional Resume</span>
                               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Application Core</span>
                             </div>
                          </div>
                          <div className="flex gap-2">
                             <a href={selectedApp.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                               Open
                             </a>
                             <a href={selectedApp.resumeUrl} download className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                               Download
                             </a>
                          </div>
                        </div>
                      )}
                      
                      {selectedApp.handwritingSampleUrl && (
                        <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl hover:border-amber-400 transition-all shadow-sm group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                             </div>
                             <div className="flex flex-col">
                               <span className="text-xs font-bold text-slate-900">Handwriting Sample</span>
                               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Quality Check</span>
                             </div>
                          </div>
                          <div className="flex gap-2">
                             <a href={selectedApp.handwritingSampleUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                               Open
                             </a>
                             <a href={selectedApp.handwritingSampleUrl} download className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                               Download
                             </a>
                          </div>
                        </div>
                      )}

                      {selectedApp.additionalFiles && selectedApp.additionalFiles.length > 0 && selectedApp.additionalFiles.map((file, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl hover:border-blue-400 transition-all shadow-sm group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                             </div>
                             <div className="flex flex-col">
                               <span className="text-xs font-bold text-slate-900 truncate max-w-[150px]">{file.name}</span>
                               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Additional Doc</span>
                             </div>
                          </div>
                          <div className="flex gap-2">
                             <a href={file.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                               Open
                             </a>
                             <a href={file.url} download className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white rounded-lg text-[10px] font-bold uppercase transition-all shadow-sm">
                               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                               Download
                             </a>
                          </div>
                        </div>
                      ))}

                      {(!selectedApp.resumeUrl && !selectedApp.handwritingSampleUrl && (!selectedApp.additionalFiles || selectedApp.additionalFiles.length === 0)) && (
                        <div className="text-center py-10 bg-slate-50 rounded-3xl border border-slate-100 border-dashed">
                          <p className="text-sm text-slate-400 italic">No documents provided.</p>
                        </div>
                      )}
                    </div>
                  </div>
               </div>
               
               {selectedApp.status === 'PENDING' && (
                 <div className="p-6 border-t border-slate-100 grid grid-cols-2 gap-4">
                    <button onClick={() => onApproveApp(selectedApp.id)} className="btn-primary py-4">Approve Application</button>
                    <button onClick={() => onRejectApp(selectedApp.id)} className="bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100 hover:bg-red-100 transition-all">Reject</button>
                 </div>
               )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'DASHBOARD' && (
        <div className="space-y-10">
          <AnalyticsBoard orders={orders} colleges={colleges} admin={admin} settings={settings} />
        </div>
      )}

      {activeTab === 'ADMIN_PAYMENTS' && (
        <SalaryManager 
          salaries={salaries} 
          setSalaries={setSalaries} 
          admin={admin} 
          colleges={colleges} 
          adminUsers={adminUsers}
          setAdminUsers={setAdminUsers}
          viewMode="WRITER_PAYOUTS"
        />
      )}

      {activeTab === 'MY_PAYMENTS' && (
        writerPaymentView === 'VIEW' ? (
          <WriterSalaryView 
            onUpdateAccount={() => setWriterPaymentView('UPDATE')}
          />
        ) : (
          <WriterPaymentForm 
            initialData={writerPaymentDetails}
            onBack={() => setWriterPaymentView('VIEW')}
            onSave={() => {
              setWriterPaymentView('VIEW');
              // Refresh details
              const token = localStorage.getItem('token');
              const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
              fetch('/api/v1/salaries/writer/payment-details', { headers, credentials: 'include' })
                .then(r => r.json())
                .then(data => setWriterPaymentDetails(data.id ? data : null))
                .catch(console.error);
            }}
          />
        )
      )}

      {activeTab === 'MESSAGES_WRITER' && (
        <div className="max-w-6xl mx-auto h-[600px] flex bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in duration-500">
          <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/30">
            <div className="p-6 border-b border-slate-100 bg-white">
              <h3 className="text-lg font-bold text-slate-900">Customer Chats</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                {isMain ? 'All Colleges' : 'My Assignments'}
              </p>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar">
              {orders.filter(o => {
                if (isMain) return true;
                return o.writerId === admin.id;
              }).length === 0 ? (
                <div className="p-10 text-center text-slate-300 italic text-sm">No assignments found for chat.</div>
              ) : (
                orders.filter(o => {
                  if (isMain) return true;
                  return o.writerId === admin.id;
                }).map(o => (
                  <div 
                    key={o.id} 
                    onClick={() => setSelectedOrderId(o.id)}
                    className={`p-4 border-b border-slate-100 cursor-pointer transition-all hover:bg-white ${selectedOrderId === o.id ? 'bg-white border-l-4 border-l-blue-600 pl-3' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-bold text-slate-900 text-sm truncate">{o.subject}</p>
                      <span className="text-[9px] font-black text-slate-400">#{o.id}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-[10px] text-slate-500 truncate">{o.userName}</p>
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">
                        {o.collegeName}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="flex-1 flex flex-col bg-slate-50/20">
            {selectedOrderId ? (
              <>
                <div className="p-6 border-b border-slate-100 bg-white flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-slate-900">{orders.find(o => o.id === selectedOrderId)?.subject}</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Customer: {orders.find(o => o.id === selectedOrderId)?.userName}</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                  {orders.find(o => o.id === selectedOrderId)?.messages?.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-30">
                       <svg className="w-16 h-16 text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                       <p className="text-sm italic">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    orders.find(o => o.id === selectedOrderId)?.messages?.map((msg) => (
                      <div key={msg.id} className={`flex flex-col ${msg.senderId === admin.id ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-2 mb-1 px-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{msg.senderName}</span>
                          <span className="text-[8px] text-slate-300">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className={`px-5 py-3 rounded-2xl max-w-[85%] shadow-sm ${msg.senderId === admin.id ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'}`}>
                          <p className="text-sm font-medium">{msg.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={orderChatEndRef} />
                </div>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!orderChatInput.trim()) return;
                    addOrderMessage(selectedOrderId, orderChatInput, admin);
                    setOrderChatInput('');
                  }} 
                  className="p-4 bg-white border-t border-slate-200 flex gap-4"
                >
                  <input value={orderChatInput || ''} onChange={(e) => setOrderChatInput(e.target.value)} placeholder="Type a message to customer..." className="flex-1 form-input rounded-full px-6 shadow-inner" />
                  <button type="submit" className="btn-primary rounded-full w-12 h-12 p-0 shadow-lg shadow-blue-500/20">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                  </button>
                </form>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-50">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center">
                    <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                  </div>
                  <div className="text-center">
                    <h4 className="text-lg font-bold text-slate-900">Select a Chat</h4>
                    <p className="text-sm text-slate-500">Pick an order from the list to message the customer.</p>
                  </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'CHAT' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col h-[600px]">
          <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">DBA Chat</span>
            <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> {adminUsers.length} Online
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/30">
            {settings.chat.messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-300 italic">No messages yet.</div>
            ) : (
              settings.chat.messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.senderId === admin.id ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">{msg.senderName}</span>
                  </div>
                  <div className={`px-5 py-3 rounded-2xl max-w-[80%] shadow-sm ${msg.senderId === admin.id ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'}`}>
                    <p className="text-sm font-medium">{msg.text}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleChatSend} className="p-4 bg-white border-t border-slate-100 flex gap-4">
            <input value={chatInput || ''} onChange={(e) => setChatInput(e.target.value)} placeholder="Type a message..." className="flex-1 form-input rounded-full px-6" />
            <button type="submit" className="btn-primary rounded-full w-12 h-12 p-0"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg></button>
          </form>
        </div>
      )}

      {activeTab === 'PROFILE' && (
        <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          {/* High Contrast Profile Header */}
          <div className="bg-white p-10 rounded-[2rem] border-4 border-slate-900 shadow-2xl flex flex-col md:flex-row items-center gap-10">
            <div className="w-32 h-32 bg-slate-900 rounded-3xl flex items-center justify-center text-white text-4xl font-black shadow-xl">
              {admin.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <div className="text-center md:text-left flex-1 space-y-4">
              <div>
                <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">{admin.name}</h3>
                <p className="text-slate-500 text-sm font-black uppercase tracking-widest mt-2">{admin.email}</p>
              </div>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                 <div className="px-4 py-2 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5" />
                    {(admin.role ?? "").replace('_', ' ')}
                 </div>
                 {admin.adminId && (
                   <div className="px-4 py-2 bg-white border-2 border-slate-900 text-slate-900 text-[10px] font-black rounded-xl uppercase tracking-[0.2em] flex items-center gap-2">
                      <UserCircle className="w-3.5 h-3.5" />
                      ID: {admin.adminId}
                   </div>
                 )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Minimalist Info Form */}
            <div className="bg-white p-10 rounded-[2.5rem] border-2 border-slate-200 shadow-sm space-y-8">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-900 border border-slate-200">
                    <UserCircle className="w-6 h-6" />
                 </div>
                 <h4 className="text-md font-black text-slate-900 uppercase tracking-tight">Profile Credentials</h4>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Official Name</label>
                  <input 
                    value={admin.name || ''} 
                    onChange={(e) => setAdminUsers(prev => prev.map(u => u.id === admin.id ? { ...u, name: e.target.value } : u))}
                    className="w-full bg-slate-50 border-2 border-slate-100 focus:border-slate-900 rounded-2xl px-6 py-4 text-sm font-black transition-all outline-none" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contact Number</label>
                  <input 
                    value={admin.phone || ''} 
                    onChange={(e) => setAdminUsers(prev => prev.map(u => u.id === admin.id ? { ...u, phone: e.target.value } : u))}
                    placeholder="+91 00000 00000"
                    className="w-full bg-slate-50 border-2 border-slate-100 focus:border-slate-900 rounded-2xl px-6 py-4 text-sm font-black transition-all outline-none" 
                  />
                </div>
                <button 
                  onClick={() => triggerToast()}
                  className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-3"
                >
                  <Save className="w-5 h-5" />
                  Save Identity
                </button>
              </div>
            </div>

            {/* High Contrast Security */}
            <div className="bg-white p-10 rounded-[2.5rem] border-2 border-slate-200 shadow-sm space-y-8">
               <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-900 border border-slate-200">
                    <ShieldCheck className="w-6 h-6" />
                 </div>
                 <h4 className="text-md font-black text-slate-900 uppercase tracking-tight">Security Access</h4>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Current Password</label>
                  <div className="relative">
                    <input 
                      type={showPass ? "text" : "password"} 
                      value={profileForm.currentPassword || ''} 
                      onChange={(e) => setProfileForm({...profileForm, currentPassword: e.target.value})}
                      placeholder="Enter verified password"
                      className="w-full bg-slate-50 border-2 border-slate-100 focus:border-slate-900 rounded-2xl px-6 py-4 text-sm font-black transition-all outline-none" 
                    />
                    <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">New Security Key</label>
                  <input 
                    type={showPass ? "text" : "password"} 
                    value={profileForm.newPassword || ''} 
                    onChange={(e) => setProfileForm({...profileForm, newPassword: e.target.value})}
                    placeholder="Min 8 characters"
                    className="w-full bg-slate-50 border-2 border-slate-100 focus:border-slate-900 rounded-2xl px-6 py-4 text-sm font-black transition-all outline-none" 
                  />
                </div>

                <button 
                  onClick={() => {
                    if (!profileForm.currentPassword) {
                      alert("Current password is required.");
                      return;
                    }
                    onUpdateAdminPassword(admin.id, profileForm.newPassword);
                    setProfileForm({...profileForm, currentPassword: '', newPassword: '', confirmPassword: ''});
                    triggerToast();
                  }}
                  className="w-full py-5 bg-white text-slate-900 border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all shadow-xl active:scale-95 flex items-center justify-center gap-3"
                >
                  <Key className="w-5 h-5" />
                  Update Security
                </button>
              </div>
            </div>
          </div>

          {/* Combined Skills Section */}
          <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm space-y-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                      <GraduationCap className="w-6 h-6" />
                   </div>
                   <div>
                     <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">Assignment Writing & Research Skills</h4>
                     <p className="text-xs text-slate-500 font-medium">Select your expertise areas. These are visible to customers.</p>
                   </div>
                </div>
                <div className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase border border-blue-100">
                   {admin.skills?.length || 4} selected
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-4">
                 {[
                   'Fast Typing', 'English Grammar', 'Academic Writing', 'Research Skills', 'Paraphrasing', 'Proofreading',
                   'Editing', 'Formatting', 'Citation Management', 'Plagiarism Checking', 'Microsoft Word', 'Microsoft Excel',
                   'Microsoft PowerPoint', 'PDF Editing', 'Data Entry', 'Document Designing', 'Report Writing',
                   'Research Paper Writing', 'Seminar Preparation', 'Presentation Design', 'File Management',
                   'Internet Research', 'Communication Skills', 'Client Handling', 'Time Management', 'Critical Thinking',
                   'Analytical Thinking', 'AI Tool Usage', 'Canva Designing', 'Printing Management', 'Spiral Binding',
                   'Soft Copy Handling', 'Hard Copy Preparation', 'Reference Management', 'Technical Writing',
                   'Content Writing', 'Copywriting', 'Resume Writing', 'Project Documentation', 'Documentation Management',
                   'Email Communication', 'Problem Solving', 'Attention to Detail', 'Organization Skills', 'Team Coordination',
                   'Academic Formatting', 'Google Docs', 'Google Sheets', 'Cloud Storage Management', 'OCR Handling',
                   'Data Collection', 'Information Verification'
                 ].map(skill => {
                   const isSelected = admin.skills?.includes(skill) || ['Academic Writing', 'Research Skills', 'Microsoft Word', 'Proofreading'].includes(skill);
                   return (
                     <button
                       key={skill}
                       onClick={() => {
                         const currentSkills = admin.skills || ['Academic Writing', 'Research Skills', 'Microsoft Word', 'Proofreading'];
                         const newSkills = isSelected ? currentSkills.filter(s => s !== skill) : [...currentSkills, skill];
                         setAdminUsers(prev => prev.map(u => u.id === admin.id ? { ...u, skills: newSkills } : u));
                       }}
                       className={`px-4 py-2 rounded-xl text-[11px] font-bold border transition-all ${isSelected ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}
                     >
                       {skill}
                     </button>
                   );
                 })}
                 <button className="px-4 py-2 rounded-xl text-[11px] font-bold border border-slate-200 text-slate-400 border-dashed hover:border-slate-400 transition-all">+ Other</button>
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-end">
                 <button onClick={() => triggerToast()} className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/10 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Save Professional Skills
                 </button>
              </div>
          </div>

          {/* Active Sessions */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <Clock className="w-5 h-5 text-slate-400" />
                   <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Active Sessions</h4>
                </div>
                <button className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:underline">Logout All</button>
             </div>
             
             <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-400">
                         <Shield className="w-5 h-5" />
                      </div>
                      <div>
                         <p className="text-xs font-bold text-slate-900">Chrome on Android • India</p>
                         <p className="text-[10px] text-slate-500 font-medium">Currently Active • Last ping: Just now</p>
                      </div>
                   </div>
                   <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded border border-emerald-100 uppercase italic">Active</span>
                </div>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'SUPPORT_ADMIN' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Customer Support Tickets</h2>
          </div>
          {supportTickets.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center">
              <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No Active Tickets</h3>
              <p className="text-slate-500">All customer inquiries have been resolved.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {supportTickets.map(t => (
                <div key={t.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                   <div>
                     <div className="flex justify-between items-start mb-2">
                       <span className={`badge ${t.status === 'RESOLVED' ? 'badge-success' : 'badge-warning'}`}>{t.status || 'OPEN'}</span>
                       <span className="text-xs text-slate-400">{new Date(t.timestamp).toLocaleDateString()}</span>
                     </div>
                     <h3 className="font-bold text-slate-900 mb-1">{t.subject}</h3>
                     <p className="text-xs font-semibold text-blue-600 mb-2">{t.category}</p>
                     <p className="text-sm text-slate-600 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">{t.description}</p>
                     <p className="text-xs font-medium text-slate-500">From: {t.userName} ({t.userEmail})</p>
                   </div>
                   {t.status !== 'RESOLVED' && (
                     <button onClick={() => handleResolveTicket(t.id)} className="w-full bg-green-50 hover:bg-green-100 text-green-700 py-2 rounded-xl text-sm font-bold transition-colors mt-4">Mark as Resolved</button>
                   )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'SETTINGS' && isMain && (
        <SettingsPanel 
          settings={settings} setSettings={setSettings} pricing={pricing} setPricing={setPricing}
          adminUsers={adminUsers} setAdminUsers={setAdminUsers} colleges={colleges} setColleges={setColleges}
          onUpdateAdminPassword={onUpdateAdminPassword} activeMainTab={activeTab}
          orders={orders} setOrders={setOrders} applications={applications} setApplications={setApplications}
          salaries={salaries} setSalaries={setSalaries} onResetAdmin={onResetAdmin}
          admin={admin}
        />
      )}

      {reasonModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {reasonModal.action === 'CANCEL' ? 'Cancel Order' : 
               reasonModal.action === 'LEAVE' ? 'Leave Order' : 'Reject Order'}
            </h3>
            <p className="text-sm text-slate-500 mb-4">Please provide a reason. This is mandatory.</p>
            <textarea 
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Enter your reason here..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[120px] resize-none"
            />
            <div className="flex justify-end gap-3 mt-6">
              <button 
                onClick={() => {
                  setReasonModal(null);
                  setReasonText("");
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all"
              >
                Go Back
              </button>
              <button 
                onClick={() => {
                  if (!reasonText.trim()) {
                    alert("Reason is mandatory");
                    return;
                  }
                  if (reasonModal.action === 'CANCEL') {
                    updateOrderStatus(reasonModal.orderId, OrderStatus.CANCELLED, { remarks: reasonText.trim() } as any);
                  } else if (reasonModal.action === 'LEAVE') {
                    // We don't have a specific leave function exposed as a prop, but rejection can handle leave if they are owner.
                    rejectOrder(reasonModal.orderId, reasonText.trim());
                  } else if (reasonModal.action === 'REJECT') {
                    rejectOrder(reasonModal.orderId, reasonText.trim());
                  }
                  setReasonModal(null);
                  setReasonText("");
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition-all"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;