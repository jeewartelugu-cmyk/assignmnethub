import React, { useState, useEffect } from 'react';
import { Coupon } from '../../../../shared/types';
import { Ticket, Plus, Trash2, X, Check, Search, Filter, Percent, Users, TrendingUp, IndianRupee } from 'lucide-react';
import API from '../../services/api';

const CouponManager: React.FC = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<Partial<Coupon>>({
    discountType: 'PERCENTAGE',
    usageLimit: 100,
    applicableServices: ['ALL'],
    oneTimePerCustomer: false,
    isActive: true
  });

  useEffect(() => {
    API.get('/api/campaigns')
      .then(data => {
        if (Array.isArray(data)) {
          setCoupons(data);
        }
      })
      .catch(err => console.error("Failed to load coupons:", err));
  }, []);

  const handleCreate = async () => {
    const newCouponPayload = {
      couponPrefix: (formData.couponCode || '').toUpperCase(),
      couponCode: formData.couponCode || '',
      title: formData.title || '',
      description: formData.description || '',
      discountType: formData.discountType as any,
      discountValue: Number(formData.discountValue) || 0,
      minimumOrderAmount: Number(formData.minimumOrderAmount) || 0,
      usageLimit: Number(formData.usageLimit) || 0,
      usedCount: 0,
      applicableServices: formData.applicableServices || ['ALL'],
      applicableColleges: ['ALL'],
      oneTimePerCustomer: !!formData.oneTimePerCustomer,
      isActive: true,
      expiryDate: formData.expiryDate ? new Date(formData.expiryDate).getTime() : Date.now() + 86400000 * 30,
      startDate: formData.startDate ? new Date(formData.startDate).getTime() : Date.now(),
      createdBy: 'HEAD01',
      createdAt: Date.now(),
      updatedAt: Date.now(),

      // Required for validator
      name: formData.couponCode || '',
      discountPercentage: Number(formData.discountValue) || 0,
      totalCoupons: Number(formData.usageLimit) || 100
    };

    try {
      const saved = await API.post('/api/campaigns', newCouponPayload);
      setCoupons([saved, ...coupons]);
      setShowModal(false);
    } catch (err: any) {
      alert("Failed to create coupon: " + err.message);
    }
  };

  const deleteCoupon = async (id: string) => {
    if (confirm('Permanently delete this coupon?')) {
      try {
        await API.delete(`/api/campaigns/${id}`);
        setCoupons(prev => prev.filter(c => c.id !== id));
      } catch (err: any) {
        alert("Failed to delete coupon: " + err.message);
      }
    }
  };

  const toggleStatus = async (id: string) => {
    const coupon = coupons.find(c => c.id === id);
    if (!coupon) return;
    try {
      const updated = await API.put(`/api/campaigns/${id}`, { isActive: !coupon.isActive });
      setCoupons(prev => prev.map(c => c.id === id ? { ...c, isActive: updated.isActive } : c));
    } catch (err: any) {
      alert("Failed to toggle coupon status: " + err.message);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Card */}
      <div className="bg-[#0f172a] text-white p-10 rounded-3xl shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:opacity-20 transition-opacity">
          <Ticket size={120} />
        </div>
        <div className="relative z-10 flex justify-between items-center">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-black tracking-tight mb-4 uppercase">Coupon Management (DBA)</h1>
            <p className="text-slate-400 text-sm font-medium leading-relaxed">
              Configure and release premium coupons, manage usage limits, and track claims from customers.
            </p>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="px-8 py-4 bg-white text-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-2xl flex items-center gap-3 active:scale-95"
          >
            Create New Coupon
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Active Coupons', value: coupons.filter(c => c.isActive).length, icon: <Check size={20} className="text-blue-600" />, bg: 'bg-blue-50' },
          { label: 'Times Used', value: coupons.reduce((acc, c) => acc + c.usedCount, 0), icon: <Users size={20} className="text-green-600" />, bg: 'bg-green-50' },
          { label: 'Total Discount Given', value: '₹0', icon: <Percent size={20} className="text-pink-600" />, bg: 'bg-pink-50' },
          { label: 'Generated Revenue', value: '₹0', icon: <TrendingUp size={20} className="text-purple-600" />, bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 hover:border-blue-400 transition-all">
            <div className={`w-14 h-14 rounded-2xl ${stat.bg} flex items-center justify-center`}>
              {stat.icon}
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-2xl font-black text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">All Active & Released Coupons</h3>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{coupons.length} Total Coupons</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-8 py-5">Coupon Code</th>
                <th className="px-8 py-5">Discount Details</th>
                <th className="px-8 py-5 text-center">Redeemed</th>
                <th className="px-8 py-5 text-center">Eligibility</th>
                <th className="px-8 py-5 text-center">Expiry Date</th>
                <th className="px-8 py-5 text-center">Active Status</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center">
                    <p className="text-slate-300 italic text-sm mb-4">No promotional coupons released yet.</p>
                    <button onClick={() => setShowModal(true)} className="text-blue-600 text-xs font-black uppercase tracking-widest hover:underline">Release First Coupon</button>
                  </td>
                </tr>
              ) : (
                coupons.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-6">
                      <div>
                        <p className="font-black text-slate-900 uppercase">{c.couponCode}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">{c.title}</p>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase">
                        {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% Off` : `₹${c.discountValue} Off`}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 transition-all" style={{ width: `${(c.usedCount / c.usageLimit) * 100}%` }} />
                        </div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">{c.usedCount} used <span className="mx-2">|</span> {c.usageLimit} max</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-slate-900">All Users</span>
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{c.applicableServices.join(', ')}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`text-[10px] font-black uppercase ${new Date(c.expiryDate).getTime() < Date.now() ? 'text-red-500' : 'text-slate-400'}`}>
                        {new Date(c.expiryDate).getTime() < Date.now() ? 'Expired' : new Date(c.expiryDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <button 
                        onClick={() => toggleStatus(c.id)}
                        className={`w-10 h-5 rounded-full relative transition-colors ${c.isActive ? 'bg-green-500' : 'bg-slate-200'}`}
                      >
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${c.isActive ? 'right-1' : 'left-1'}`} />
                      </button>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button onClick={() => deleteCoupon(c.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Release New Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-5xl rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Release New Coupon Code</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"><X size={20} /></button>
            </div>
            
            <div className="p-10 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Coupon Prefix *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. MID, WELCOME"
                    value={formData.couponCode}
                    onChange={e => setFormData({...formData, couponCode: e.target.value.toUpperCase()})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-400 font-medium">Each customer who claims gets a unique code, e.g. {(formData.couponCode || 'MID').toUpperCase()}38X78</p>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Campaign Title *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Back to School Discount"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Description</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Flat 10% off on all record writing services..."
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Discount Type</label>
                  <select 
                    value={formData.discountType}
                    onChange={e => setFormData({...formData, discountType: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Amount (₹)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Discount Value *</label>
                  <input 
                    type="number" 
                    value={formData.discountValue}
                    onChange={e => setFormData({...formData, discountValue: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Minimum Spend (₹)</label>
                  <input 
                    type="number" 
                    value={formData.minimumOrderAmount}
                    onChange={e => setFormData({...formData, minimumOrderAmount: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Max Discount Limit (₹)</label>
                  <input 
                    type="number" 
                    value={formData.maximumDiscount}
                    onChange={e => setFormData({...formData, maximumDiscount: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Total Usage Limit</label>
                  <input 
                    type="number" 
                    value={formData.usageLimit}
                    onChange={e => setFormData({...formData, usageLimit: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Start Date</label>
                  <input 
                    type="date" 
                    onChange={e => setFormData({...formData, startDate: new Date(e.target.value).getTime()})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Expiry Date</label>
                  <input 
                    type="date" 
                    onChange={e => setFormData({...formData, expiryDate: new Date(e.target.value).getTime()})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-12 pt-4">
                <div className="flex-1 space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Applicable Services</label>
                  <div className="flex flex-wrap gap-2">
                    {['All Services', 'Hard Copy', 'Soft Copy', 'Record Writing', 'Notes Writing'].map(s => {
                      const val = s === 'All Services' ? 'ALL' : s.toUpperCase().replace(' ', '_');
                      const isActive = formData.applicableServices?.includes(val);
                      return (
                        <button 
                          key={s}
                          onClick={() => {
                            if (val === 'ALL') {
                              setFormData({...formData, applicableServices: ['ALL']});
                            } else {
                              let next = (formData.applicableServices || []).filter(x => x !== 'ALL');
                              if (next.includes(val)) {
                                next = next.filter(x => x !== val);
                                if (next.length === 0) next = ['ALL'];
                              } else {
                                next.push(val);
                              }
                              setFormData({...formData, applicableServices: next});
                            }
                          }}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${isActive ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-500'}`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-start gap-4 pt-8">
                  <input 
                    type="checkbox" 
                    id="oneTime" 
                    checked={formData.oneTimePerCustomer}
                    onChange={e => setFormData({...formData, oneTimePerCustomer: e.target.checked})}
                    className="mt-1 w-5 h-5 rounded text-blue-600" 
                  />
                  <div>
                    <label htmlFor="oneTime" className="text-xs font-bold text-slate-900 block">First-Time Customers Only</label>
                    <p className="text-[10px] text-slate-400 font-medium">Limit usage to customers with zero existing orders.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-200 transition-all">Close</button>
              <button 
                onClick={handleCreate}
                disabled={!formData.couponCode || !formData.title || !formData.discountValue}
                className="px-8 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50"
              >
                Release Coupon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CouponManager;
