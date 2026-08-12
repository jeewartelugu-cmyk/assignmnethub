import React, { useState, useEffect } from 'react';
import { CreditCard, Download, ExternalLink, History, RefreshCcw } from 'lucide-react';
import { WriterPayment, WriterPaymentDetails, WriterPaymentStatus } from '../../../../shared/types';
import { motion } from 'motion/react';
import API from '../../services/api';

interface WriterSalaryViewProps {
  onUpdateAccount: () => void;
}

export const WriterSalaryView: React.FC<WriterSalaryViewProps> = ({ onUpdateAccount }) => {
  const [salaries, setSalaries] = useState<WriterPayment[]>([]);
  const [details, setDetails] = useState<WriterPaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('ALL');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [salData, detData] = await Promise.all([
        API.get('/api/v1/salaries/writer/salary'),
        API.get('/api/v1/salaries/writer/payment-details')
      ]);
      
      setSalaries(Array.isArray(salData) ? salData : []);
      setDetails(detData?.id ? detData : null);
    } catch (e) {
      console.error("Failed to fetch salary data", e);
      setSalaries([]);
    } finally {
      setLoading(false);
    }
  };

  const currentMonthData = Array.isArray(salaries) ? salaries[0] : undefined; // Assuming sorted by latest

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">My Salary & Earnings</h1>
          <p className="text-sm text-slate-500 mt-1">Track your completed orders, monthly payouts, and payment status.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer shadow-sm w-full md:w-auto"
          >
            <option value="ALL">All Time</option>
            {salaries.map(s => (
              <option key={s.id} value={s.id}>{s.month} {s.year}</option>
            ))}
          </select>
          <button 
            onClick={fetchData}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
          >
            <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
        >
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Completed Orders</div>
          <div className="text-3xl font-black text-slate-900 mt-2">{currentMonthData?.completedOrders || 0}</div>
          <div className="text-xs font-bold text-slate-400 mt-1">This Month</div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
        >
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Received Salary</div>
          <div className="text-3xl font-black text-emerald-600 mt-2">₹{currentMonthData?.paidAmount.toLocaleString() || '0'}</div>
          <div className="text-xs font-bold text-slate-400 mt-1">Paid to your account</div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
        >
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending Salary</div>
          <div className="text-3xl font-black text-amber-600 mt-2">₹{currentMonthData?.pendingAmount.toLocaleString() || '0'}</div>
          <div className="text-xs font-bold text-slate-400 mt-1">Awaiting DBA payout</div>
        </motion.div>
      </div>

      {/* Payout Account Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-6 shadow-sm overflow-hidden relative group">
        <div className="flex items-center gap-5 z-10">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <CreditCard className="w-7 h-7" />
          </div>
          <div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Your Payout Account</div>
            <div className="text-base font-bold text-slate-900 mt-1">
              {details ? (
                <>
                  {details.preferredMethod === 'UPI' ? details.upiId : details.accountHolderName}
                  &nbsp;•&nbsp;
                  {details.preferredMethod === 'UPI' ? 'UPI Method' : `${details.bankName} A/C ****${details.accountNumber?.slice(-4)}`}
                </>
              ) : (
                <span className="text-amber-500">No payment method configured</span>
              )}
            </div>
          </div>
        </div>
        <button 
          onClick={onUpdateAccount}
          className="w-full md:w-auto px-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200 z-10"
        >
          Update Account
        </button>
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <CreditCard className="w-32 h-32 -rotate-12" />
        </div>
      </div>

      {/* Salary History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <History className="w-4 h-4" />
            Payout History
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Month</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Orders Completed</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Salary</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Payout Date</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Transaction Reference</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {salaries.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-5">
                    <div className="font-bold text-slate-900">{s.month} {s.year}</div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                      {s.completedOrders} Orders
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="font-bold text-emerald-600">₹{s.totalSalary.toLocaleString()}</div>
                  </td>
                  <td className="px-6 py-5 text-sm text-slate-500 font-medium">
                    {s.paymentDate ? new Date(s.paymentDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-6 py-5">
                    <div className="font-mono text-[11px] text-slate-400 bg-slate-50 px-2 py-1 rounded inline-block">
                      {s.transactionId || '—'}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase ${
                      s.paymentStatus === WriterPaymentStatus.PAID 
                        ? 'bg-emerald-50 text-emerald-600' 
                        : s.paymentStatus === WriterPaymentStatus.PROCESSING 
                        ? 'bg-blue-50 text-blue-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}>
                      {s.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {salaries.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                        <Download className="w-8 h-8 text-slate-200" />
                      </div>
                      <p className="text-slate-400 font-bold">No payment history found yet</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
