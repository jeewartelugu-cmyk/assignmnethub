import React, { useState, useMemo, useEffect } from 'react';
import { SalaryLog, User, UserRole, College, OrderStatus, WriterPayment, WriterPaymentStatus, WriterPaymentDetails } from '../../../../shared/types';
import { Download, FileText, Filter, LayoutGrid, List, Search, ArrowUpDown, CreditCard, CheckCircle2, RefreshCcw } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import API from '../../services/api';

interface SalaryManagerProps {
  salaries: SalaryLog[];
  setSalaries: React.Dispatch<React.SetStateAction<SalaryLog[]>>;
  admin: User;
  colleges: College[];
  adminUsers: User[];
  setAdminUsers: React.Dispatch<React.SetStateAction<User[]>>;
  viewMode: 'ADMIN_PAYMENTS' | 'MY_PAYMENTS' | 'SALARY' | 'WRITER_PAYOUTS';
}

const SalaryManager: React.FC<SalaryManagerProps> = ({ salaries, setSalaries, admin, colleges, adminUsers, setAdminUsers, viewMode }) => {
  const [payments, setPayments] = useState<WriterPayment[]>([]);
  const [allPaymentDetails, setAllPaymentDetails] = useState<WriterPaymentDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string>('ALL');
  const [selectedWriterId, setSelectedWriterId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('NAME_AZ');
  const [payingId, setPayingId] = useState<string | null>(null);

  useEffect(() => {
    if (viewMode === 'WRITER_PAYOUTS') {
      fetchPayments();
      fetchAllPaymentDetails();
    }
  }, [viewMode]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const data = await API.get('/api/v1/salaries/dba/salaries');
      setPayments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllPaymentDetails = async () => {
    try {
      const data = await API.get('/api/v1/salaries/dba/payment-details');
      setAllPaymentDetails(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setAllPaymentDetails([]);
    }
  };

  const handlePay = async (paymentId: string) => {
    const transactionId = prompt("Enter Transaction ID / Reference Number:");
    if (!transactionId) return;

    setPayingId(paymentId);
    try {
      await API.patch(`/api/v1/salaries/dba/salaries/${paymentId}/pay`, { transactionId });
      alert("Payment marked as PAID successfully!");
      fetchPayments();
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Error processing payment");
    } finally {
      setPayingId(null);
    }
  };

  const isMainAdmin = admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId);

  // Group salaries by Writer for the management view
  const aggregatedData = useMemo(() => {
    if (viewMode === 'WRITER_PAYOUTS') {
      const safePayments = Array.isArray(payments) ? payments : [];
      return safePayments.filter(p => {
        if (selectedCollegeId !== 'ALL' && p.collegeId !== selectedCollegeId) return false;
        if (selectedWriterId !== 'ALL' && p.userId !== selectedWriterId) return false;
        if (selectedStatus !== 'ALL' && p.paymentStatus !== selectedStatus) return false;
        if (selectedMonth !== 'ALL') {
          const monthYear = `${p.month}_${p.year}`;
          if (monthYear !== selectedMonth) return false;
        }
        return true;
      }).sort((a, b) => {
        if (sortBy === 'NAME_AZ') return (a.userName || '').localeCompare(b.userName || '');
        if (sortBy === 'PENDING_HIGH') return b.pendingAmount - a.pendingAmount;
        if (sortBy === 'PENDING_LOW') return a.pendingAmount - b.pendingAmount;
        if (sortBy === 'ORDERS_HIGH') return b.completedOrders - a.completedOrders;
        return 0;
      });
    }

    const writerMap = new Map<string, {
      userId: string;
      userName: string;
      collegeId: string;
      upiId?: string;
      bankDetails?: string;
      orderCount: number;
      totalSalary: number;
      pendingSalary: number;
      paidSalary: number;
      logs: SalaryLog[];
    }>();

    const safeSalaries = Array.isArray(salaries) ? salaries : [];
    safeSalaries.forEach(log => {
      // Filter based on viewMode permissions
      if (viewMode === 'MY_PAYMENTS' && log.userId !== admin.id) return;
      if (viewMode === 'ADMIN_PAYMENTS') {
        const isTargetAdmin = adminUsers.some(u => u.id === log.userId && u.role === UserRole.DBA && !!u.collegeId);
        if (!isTargetAdmin) return;
      }
      
      const writer = adminUsers.find(u => u.id === log.userId);
      const writerDetails = allPaymentDetails.find(d => d.writerId === log.userId);
      if (!writer) return;

      const existing = writerMap.get(log.userId) || {
        userId: log.userId,
        userName: log.userName || writer.name,
        collegeId: log.collegeId || writer.collegeId || '',
        upiId: writerDetails?.upiId || writer.upiId,
        bankDetails: writerDetails?.bankEnabled ? `${writerDetails.bankName} (${writerDetails.accountNumber})` : writer.bankDetails,
        orderCount: 0,
        totalSalary: 0,
        pendingSalary: 0,
        paidSalary: 0,
        logs: []
      };

      existing.orderCount++;
      existing.totalSalary += log.amount;
      if (log.paidStatus === 'PENDING') {
        existing.pendingSalary += log.amount;
      } else if (log.paidStatus === 'PAID' || log.paidStatus === 'COMPLETED') {
        existing.paidSalary += log.amount;
      }
      existing.logs.push(log);
      writerMap.set(log.userId, existing);
    });

    let list = Array.from(writerMap.values());

    // Apply Filters
    if (selectedCollegeId !== 'ALL') {
      list = list.filter(w => w.collegeId === selectedCollegeId);
    }
    if (selectedWriterId !== 'ALL') {
      list = list.filter(w => w.userId === selectedWriterId);
    }
    if (selectedStatus !== 'ALL') {
      list = list.filter(w => {
        if (selectedStatus === 'PENDING') return w.pendingSalary > 0;
        if (selectedStatus === 'PAID') return w.pendingSalary === 0 && w.paidSalary > 0;
        return true;
      });
    }

    if (selectedMonth !== 'ALL') {
      list = list.filter(w => {
        return w.logs.some(log => {
          const date = new Date(log.timestamp);
          const monthYear = `${date.toLocaleString('default', { month: 'long' }).toUpperCase()}_${date.getFullYear()}`;
          return monthYear === selectedMonth;
        });
      });
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'NAME_AZ') return a.userName.localeCompare(b.userName);
      if (sortBy === 'PENDING_HIGH') return b.pendingSalary - a.pendingSalary;
      if (sortBy === 'PENDING_LOW') return a.pendingSalary - b.pendingSalary;
      if (sortBy === 'ORDERS_HIGH') return b.orderCount - a.orderCount;
      return 0;
    });

    return list;
  }, [salaries, adminUsers, admin.id, viewMode, selectedCollegeId, selectedWriterId, selectedStatus, sortBy]);

  const kpis = useMemo(() => {
    const totalWriters = aggregatedData.length;
    const totalSalary = aggregatedData.reduce((acc, w) => acc + (w as any).totalSalary, 0);
    const totalPaid = aggregatedData.reduce((acc, w) => acc + (w as any).paidSalary, 0);
    const totalPending = aggregatedData.reduce((acc, w) => acc + (w as any).pendingSalary, 0);
    return { totalWriters, totalSalary, totalPaid, totalPending };
  }, [aggregatedData]);

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Writer Salary Report", 14, 15);
    const tableData = aggregatedData.map(w => [
      w.userName,
      colleges.find(c => c.id === w.collegeId)?.name || 'N/A',
      w.upiId || 'N/A',
      w.orderCount,
      `Rs. ${(w as any).totalSalary}`,
      w.pendingSalary > 0 ? 'PENDING' : 'PAID'
    ]);
    autoTable(doc, {
      head: [['Writer', 'College', 'UPI', 'Orders', 'Salary', 'Status']],
      body: tableData,
      startY: 20
    });
    doc.save("Salary_Report.pdf");
  };

  const exportToExcel = () => {
    const data = aggregatedData.map(w => ({
      'Writer': w.userName,
      'College': colleges.find(c => c.id === w.collegeId)?.name || 'N/A',
      'UPI ID': w.upiId || 'N/A',
      'Bank Details': w.bankDetails || 'N/A',
      'Order Count': w.orderCount,
      'Total Salary': (w as any).totalSalary,
      'Paid': w.paidSalary,
      'Pending': w.pendingSalary,
      'Status': w.pendingSalary > 0 ? 'PENDING' : 'PAID'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Salary_Report");
    XLSX.writeFile(wb, "Writer_Salary_Report.xlsx");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Writer Salary Management</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Review completed work and manage writer payouts.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={exportToPDF}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
          <button 
            onClick={exportToExcel}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Export Excel
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Writers</p>
          <p className="text-3xl font-black text-slate-900 mt-2">{kpis.totalWriters}</p>
          <p className="text-xs text-slate-400 font-bold mt-1">Active in System</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Earnings</p>
          <p className="text-3xl font-black text-slate-900 mt-2">₹{kpis.totalSalary.toLocaleString()}</p>
          <p className="text-xs text-slate-400 font-bold mt-1">Across All Completed</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Paid Salary</p>
          <p className="text-3xl font-black text-emerald-600 mt-2">₹{kpis.totalPaid.toLocaleString()}</p>
          <p className="text-xs text-slate-400 font-bold mt-1">Cleared Payouts</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending Salary</p>
          <p className="text-3xl font-black text-amber-600 mt-2">₹{kpis.totalPending.toLocaleString()}</p>
          <p className="text-xs text-slate-400 font-bold mt-1">Awaiting Release</p>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col gap-2 min-w-[180px] flex-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">College</label>
            <select 
              value={selectedCollegeId}
              onChange={(e) => setSelectedCollegeId(e.target.value)}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <option value="ALL">All Colleges</option>
              {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2 min-w-[180px] flex-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Writer</label>
            <select 
              value={selectedWriterId}
              onChange={(e) => setSelectedWriterId(e.target.value)}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <option value="ALL">All Writers</option>
              {Array.from(new Set((Array.isArray(salaries) ? salaries : []).map(s => s.userId))).map(uid => {
                const u = adminUsers.find(au => au.id === uid);
                return <option key={uid} value={uid}>{u?.name || uid}</option>
              })}
            </select>
          </div>
          <div className="flex flex-col gap-2 min-w-[150px] flex-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Status</label>
            <select 
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
          <div className="flex flex-col gap-2 min-w-[150px] flex-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payout Month</label>
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <option value="ALL">All Months</option>
              <option value="JULY_2026">July 2026</option>
              <option value="AUGUST_2026">August 2026</option>
            </select>
          </div>
          <div className="flex flex-col gap-2 min-w-[150px] flex-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sort By</label>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <option value="NAME_AZ">A-Z (Writer Name)</option>
              <option value="PENDING_HIGH">Pending Payment: High to Low</option>
              <option value="PENDING_LOW">Pending Payment: Low to High</option>
              <option value="ORDERS_HIGH">Order Count: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Salary Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Writer</th>
                {selectedCollegeId === 'ALL' && (
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">College</th>
                )}
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">UPI ID / Bank Acc</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Order Count</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Writer Salary</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {viewMode === 'WRITER_PAYOUTS' ? (
                (payments as any[]).map((p: WriterPayment) => {
                  const writerDetails = allPaymentDetails.find(d => d.writerId === p.writerId);
                  const college = colleges.find(c => c.id === p.collegeId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-all group">
                      <td className="px-6 py-5">
                        <div className="font-extrabold text-slate-900">{p.writerName}</div>
                        <div className="text-[10px] font-bold text-slate-400 mt-0.5">{p.month} {p.year}</div>
                      </td>
                      {selectedCollegeId === 'ALL' && (
                        <td className="px-6 py-5">
                          <div className="text-xs font-bold text-slate-600 truncate max-w-[150px]">
                            {college?.name || 'Unknown'}
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-5">
                        <div className="text-xs font-bold text-blue-600">
                          {writerDetails?.upiEnabled ? writerDetails.upiId : 'UPI Disabled'}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400 mt-1 truncate max-w-[200px]">
                          {writerDetails?.bankEnabled ? `${writerDetails.bankName} (${writerDetails.accountNumber})` : 'Bank Disabled'}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="px-3 py-1 bg-slate-100 text-slate-900 rounded-lg text-[10px] font-black">
                          {p.completedOrders} Orders
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-emerald-600">₹{p.totalSalary.toLocaleString()}</span>
                          <span className="text-[10px] text-slate-400 font-bold">Paid: ₹{p.paidAmount}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                            p.paymentStatus === WriterPaymentStatus.PAID 
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                              : 'bg-amber-50 text-amber-600 border-amber-100'
                          }`}>
                            {p.paymentStatus}
                          </span>
                          {p.paymentStatus !== WriterPaymentStatus.PAID && (
                            <button 
                              onClick={() => handlePay(p.paymentId)}
                              disabled={payingId === p.id}
                              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-md shadow-slate-200 disabled:opacity-50"
                            >
                              {payingId === p.id ? <RefreshCcw className="w-3 h-3 animate-spin" /> : 'Mark Paid'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                aggregatedData.map(w => {
                const college = colleges.find(c => c.id === w.collegeId);
                const writer = adminUsers.find(u => u.id === w.userId);
                return (
                  <tr key={w.userId} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-6 py-5">
                      <div className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">{w.userName}</div>
                      <div className="text-[10px] font-bold text-slate-400 mt-0.5">{writer?.adminId || 'W-ID-PENDING'}</div>
                    </td>
                    {selectedCollegeId === 'ALL' && (
                      <td className="px-6 py-5">
                        <div className="text-xs font-bold text-slate-600 leading-relaxed max-w-[150px]">
                          {college?.name || 'Unknown Institution'}
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-5">
                      <div className="text-xs font-bold text-blue-600">{w.upiId || 'No UPI Set'}</div>
                      <div className="text-[10px] font-bold text-slate-400 mt-1 truncate max-w-[200px]">
                        {w.bankDetails || 'No Bank Info'}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1 bg-slate-100 text-slate-900 rounded-lg text-[10px] font-black">
                        {w.orderCount} Orders
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-black text-emerald-600">₹{(w as any).totalSalary.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-5">
                      {w.pendingSalary > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-50 text-amber-600 uppercase tracking-wider border border-amber-100">
                          Pending (₹{w.pendingSalary})
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-50 text-emerald-600 uppercase tracking-wider border border-emerald-100">
                          Paid
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }) )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SalaryManager;
