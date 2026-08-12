import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { Download, Activity, CheckCircle, Clock, XCircle, AlertCircle, BarChart3, Zap } from 'lucide-react';
import { Order, College, OrderStatus, User, UserRole, SystemSettings } from '../../../../shared/types';

interface AnalyticsBoardProps {
  orders: Order[];
  colleges: College[];
  admin: User;
  settings: SystemSettings;
}

const AnalyticsBoard: React.FC<AnalyticsBoardProps> = ({ orders, colleges, admin, settings }) => {
  const [activeSubTab, setActiveSubTab] = useState<'OVERVIEW' | 'TRANSACTIONS' | 'VERIFICATIONS'>('OVERVIEW');
  const [timeRange, setTimeRange] = useState<'24H' | '7D' | '30D' | 'ALL'>('ALL');
  const isMainAdmin = admin.role === UserRole.DBA && (admin.adminId === 'HEAD01' || !admin.collegeId);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string>(isMainAdmin ? 'ALL' : admin.collegeId || 'ALL');

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (isMainAdmin) {
      if (selectedCollegeId !== 'ALL' && selectedCollegeId !== 'NONE') {
        list = list.filter(o => o.collegeId === selectedCollegeId);
      }
    } else {
      list = list.filter(o => o.collegeId === admin.collegeId);
    }
    
    if (timeRange !== 'ALL') {
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const limits = { '24H': dayMs, '7D': dayMs * 7, '30D': dayMs * 30 };
      list = list.filter(o => (now - (o.createdAt || 0)) <= (limits[timeRange as keyof typeof limits] || Infinity));
    }
    return list;
  }, [orders, selectedCollegeId, timeRange, admin, isMainAdmin]);

  const transactions = useMemo(() => {
    return filteredOrders.map(o => ({
      id: o.transactionId || `TXN-${o.id}`,
      customer: o.userName,
      college: o.collegeName,
      amount: o.amount,
      method: o.paymentMethod || 'UPI',
      status: o.status === OrderStatus.COMPLETED ? 'SUCCESS' : o.status === OrderStatus.CANCELLED ? 'FAILED' : 'PENDING',
      time: o.paymentTime || o.createdAt
    })).sort((a, b) => b.time - a.time);
  }, [filteredOrders]);

  const verifications = useMemo(() => {
    return filteredOrders.filter(o => o.status === OrderStatus.PENDING_PAYMENT || (o.paymentScreenshotUrl && o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED));
  }, [filteredOrders]);

  const stats = useMemo(() => {
    const revenueOrders = filteredOrders.filter(o => 
      o.status !== OrderStatus.PENDING_PAYMENT && 
      o.status !== OrderStatus.CANCELLED
    );
    const grossRevenue = revenueOrders.reduce((a, b) => a + b.amount, 0);
    const successfulCount = revenueOrders.length;
    const pendingVerifications = filteredOrders.filter(o => o.status === OrderStatus.PENDING_PAYMENT).length;
    const failedPayments = filteredOrders.filter(o => o.status === OrderStatus.CANCELLED).length;
    
    const completed = filteredOrders.filter(o => o.status === OrderStatus.COMPLETED || o.status === OrderStatus.DELIVERED).length;
    const payoutPct = (settings?.economics?.writerPayoutPct || 70) / 100;
    const totalWriterCommission = grossRevenue * payoutPct;
    const adminYield = grossRevenue - totalWriterCommission;
    
    return { total: filteredOrders.length, completed, pendingVerifications, grossRevenue, totalWriterCommission, adminYield, successfulCount, failedPayments };
  }, [filteredOrders, settings]);

  const exportReport = (title: string) => {
    alert(`Generating ${title}... In a real app, this would generate and download a professional PDF report.`);
  };

  const statusDist = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredOrders.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name: (name ?? "").replace(/_/g, ' '), value }));
  }, [filteredOrders]);

  const timelineData = useMemo(() => {
    const days: Record<string, number> = {};
    filteredOrders.forEach(o => {
      const ts = o.createdAt || Date.now();
      const d = new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      days[d] = (days[d] || 0) + o.amount;
    });
    return Object.entries(days).map(([date, amount]) => ({ date, amount }));
  }, [filteredOrders]);

  const COLORS = ['#2563eb', '#6366f1', '#10b981', '#f59e0b', '#ef4444'];

  const formatDate = (ts: any) => {
    if (!ts) return 'N/A';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-8">
      {/* Scope and Filter Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
             {(['OVERVIEW', 'TRANSACTIONS', 'VERIFICATIONS'] as const).map(t => (
               <button 
                 key={t} 
                 onClick={() => setActiveSubTab(t)} 
                 className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${activeSubTab === t ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
               >
                 {t}
               </button>
             ))}
          </div>
          <div className="h-8 border-l border-slate-200 mx-2 hidden lg:block"></div>
          <select 
            disabled={!isMainAdmin}
            value={selectedCollegeId} 
            onChange={(e) => setSelectedCollegeId(e.target.value)} 
            className="form-input bg-slate-50 text-xs font-bold py-2"
          >
            {isMainAdmin && <option value="ALL">All Colleges</option>}
            {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
             {['24H', '7D', '30D', 'ALL'].map(t => (
               <button key={t} onClick={() => setTimeRange(t as any)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${timeRange === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>{t}</button>
             ))}
          </div>
        </div>
      </div>

      {activeSubTab === 'OVERVIEW' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Completed Orders', val: stats.completed, icon: '✅' },
              { label: 'Total Revenue', val: `₹${stats.grossRevenue.toLocaleString()}`, color: 'text-blue-600', icon: '💰' },
              { label: 'Platform Profit', val: `₹${stats.adminYield.toLocaleString()}`, color: 'text-green-600', icon: '📈' },
              { label: 'Writer Payouts', val: `₹${stats.totalWriterCommission.toLocaleString()}`, color: 'text-amber-600', icon: '✍️' }
            ].map((s, i) => (
              <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:border-blue-200 transition-all group">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{s.label}</p>
                <div className="flex items-center justify-between">
                   <h3 className={`text-2xl font-black ${s.color || 'text-slate-900'}`}>{s.val}</h3>
                   <span className="text-xl group-hover:scale-125 transition-transform">{s.icon}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">Revenue Timeline</p>
                <div className="h-[300px] w-full">
                   <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timelineData}>
                         <defs>
                            <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                               <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                               <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                            </linearGradient>
                         </defs>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                         <XAxis dataKey="date" axisLine={false} tickLine={false} fontSize={10} tick={{fill: '#94a3b8'}} />
                         <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{fill: '#94a3b8'}} />
                         <Tooltip contentStyle={{backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                         <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorAmt)" />
                      </AreaChart>
                   </ResponsiveContainer>
                </div>
            </div>
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">Distribution of Orders</p>
                <div className="h-[300px] w-full flex items-center justify-center">
                   <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                         <Pie data={statusDist} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={8} dataKey="value">
                            {statusDist.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                         </Pie>
                         <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                      </PieChart>
                   </ResponsiveContainer>
                </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'TRANSACTIONS' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Total Revenue', val: `₹${stats.grossRevenue.toLocaleString()}`, icon: <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><BarChart3 className="w-5 h-5" /></div> },
              { label: 'Successful Transactions', val: stats.successfulCount, icon: <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle className="w-5 h-5" /></div> },
              { label: 'Pending Verifications', val: stats.pendingVerifications, icon: <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Clock className="w-5 h-5" /></div> },
              { label: 'Failed Payments', val: stats.failedPayments, icon: <div className="p-2 bg-rose-50 text-rose-600 rounded-xl"><XCircle className="w-5 h-5" /></div> }
            ].map((s, i) => (
              <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:border-blue-200 transition-all flex items-start justify-between">
                <div>
                   <div className="flex items-center gap-2 mb-2">
                     {s.icon}
                     <h3 className="text-2xl font-black text-slate-900">{s.val}</h3>
                   </div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                <p className="text-sm font-black text-slate-900 mb-1">College-wise Revenue</p>
                <p className="text-xs text-slate-500 mb-6">Revenue breakdown by college</p>
                <div className="h-48 flex items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-slate-400 text-xs italic">Analytical data loading...</p>
                </div>
             </div>
             <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                <p className="text-sm font-black text-slate-900 mb-1">Writer Revenue</p>
                <p className="text-xs text-slate-500 mb-6">Revenue earned per admin</p>
                <div className="h-48 flex items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-slate-400 text-xs italic">Analytical data loading...</p>
                </div>
             </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-blue-500" />
                  <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Live Payment Activity</h4>
               </div>
               <span className="text-[10px] font-medium text-slate-400">Last 10 transactions</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                    <th className="px-8 py-5">ORDER ID</th>
                    <th className="px-8 py-5">CUSTOMER</th>
                    <th className="px-8 py-5">COLLEGE</th>
                    <th className="px-8 py-5">AMOUNT</th>
                    <th className="px-8 py-5">METHOD</th>
                    <th className="px-8 py-5">STATUS</th>
                    <th className="px-8 py-5">TIME</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.length === 0 ? (
                    <tr><td colSpan={7} className="py-20 text-center text-slate-300 italic">No transactions found.</td></tr>
                  ) : (
                    transactions.slice(0, 10).map(txn => (
                      <tr key={txn.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-5">
                          <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold">{txn.id}</span>
                        </td>
                        <td className="px-8 py-5 text-sm font-medium text-slate-500">{txn.customer}</td>
                        <td className="px-8 py-5 text-[10px] text-slate-400 uppercase font-black">{txn.college || '—'}</td>
                        <td className="px-8 py-5 font-black text-slate-900 text-sm">₹{txn.amount.toLocaleString()}</td>
                        <td className="px-8 py-5">
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">{txn.method}</span>
                        </td>
                        <td className="px-8 py-5">
                          <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg ${txn.status === 'SUCCESS' ? 'bg-green-50 text-green-600 border border-green-100' : txn.status === 'FAILED' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-slate-50 text-slate-400 border border-slate-200'}`}>
                            {txn.status === 'SUCCESS' ? 'completed' : txn.status === 'FAILED' ? 'cancelled' : 'pending'}
                          </span>
                        </td>
                        <td className="px-8 py-5 text-[10px] font-medium text-slate-500 whitespace-nowrap">
                          {formatDate(txn.time)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
            <div>
              <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">Export PDF Reports</h4>
              <p className="text-slate-500 text-xs font-medium">Generate and auto-download professional PDF reports</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
               {[
                 { label: 'Export All Transactions', icon: Download, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
                 { label: 'Export Revenue Report', icon: Activity, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
                 { label: 'Export Failed Transactions', icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' },
                 { label: 'Export Pending Verifications', icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' }
               ].map((btn, i) => (
                 <button 
                  key={i} 
                  onClick={() => exportReport(btn.label)}
                  className={`flex items-center gap-4 p-4 rounded-2xl border ${btn.bg} ${btn.border} hover:scale-[1.02] active:scale-95 transition-all shadow-sm group`}
                 >
                    <btn.icon className={`w-5 h-5 ${btn.color} group-hover:rotate-12 transition-transform`} />
                    <span className={`text-[11px] font-black uppercase tracking-tight ${btn.color}`}>{btn.label}</span>
                 </button>
               ))}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'VERIFICATIONS' && (
        <div className="animate-in fade-in duration-500 space-y-6">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-600">
                    <Clock className="w-6 h-6" />
                 </div>
                 <div>
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Payment Verifications</h4>
                    <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">{verifications.length} pending review</p>
                 </div>
              </div>
              <button className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">Refresh</button>
           </div>

           <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 bg-amber-50/50 border-b border-amber-100">
                 <h5 className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Awaiting Verification</h5>
              </div>
              <div className="overflow-x-auto">
                 <table className="w-full text-left">
                    <thead>
                       <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                          <th className="px-8 py-5">Customer</th>
                          <th className="px-8 py-5">Order ID</th>
                          <th className="px-8 py-5">College</th>
                          <th className="px-8 py-5">Method</th>
                          <th className="px-8 py-5">Amount</th>
                          <th className="px-8 py-5">Submitted</th>
                          <th className="px-8 py-5 text-center">Proof</th>
                          <th className="px-8 py-5 text-right">Actions</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                       {verifications.length === 0 ? (
                         <tr><td colSpan={8} className="py-24 text-center text-slate-300 italic">
                            <div className="flex flex-col items-center gap-4">
                               <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center">
                                  <CheckCircle className="w-6 h-6 text-slate-300" />
                               </div>
                               <span className="text-xs font-bold uppercase tracking-widest">No pending payments found</span>
                            </div>
                         </td></tr>
                       ) : (
                         verifications.map(o => (
                           <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-8 py-5 text-sm font-medium text-slate-500">{o.userName}</td>
                              <td className="px-8 py-5">
                                 <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold">#{o.id}</span>
                              </td>
                              <td className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">{o.collegeName || '—'}</td>
                              <td className="px-8 py-5 text-xs font-medium text-slate-600">UPI</td>
                              <td className="px-8 py-5 font-black text-slate-900">₹{o.amount.toLocaleString()}</td>
                              <td className="px-8 py-5 text-[10px] font-medium text-slate-500">
                                 {formatDate(o.createdAt)}
                              </td>
                              <td className="px-8 py-5 text-center">
                                {o.paymentScreenshotUrl ? (
                                  <button onClick={() => window.open(o.paymentScreenshotUrl)} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase hover:bg-blue-100 transition-colors">View Proof</button>
                                ) : <span className="text-[10px] text-slate-400 font-medium italic">No Screenshot</span>}
                              </td>
                              <td className="px-8 py-5 text-right flex items-center justify-end gap-2">
                                 <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                                    <XCircle className="w-5 h-5" />
                                 </button>
                                 <button className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors">
                                    <CheckCircle className="w-5 h-5" />
                                 </button>
                              </td>
                           </tr>
                         ))
                       )}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsBoard;