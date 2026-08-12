import React, { useState, useEffect } from 'react';
import { SystemSettings, CountdownOffer } from '../../../../shared/types';
import { Clock, Image as ImageIcon, CheckCircle, AlertCircle, Play, Pause, Save, Layout, Layers } from 'lucide-react';

interface OfferManagerProps {
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
}

const OfferManager: React.FC<OfferManagerProps> = ({ settings, setSettings }) => {
  const [localOffer, setLocalOffer] = useState<CountdownOffer>(() => {
    if (settings.countdownOffers && settings.countdownOffers.length > 0) {
      return settings.countdownOffers[0];
    }
    return {
      id: 'default_offer',
      headline: '',
      subtitle: '',
      discountCallout: '',
      bannerImageUrl: '',
      startDate: Date.now(),
      expiryDate: Date.now() + 86400000,
      applicableServices: ['ALL'],
      isActive: false,
      createdBy: 'HEAD01',
      createdAt: Date.now()
    };
  });

  const [timeLeft, setTimeLeft] = useState({ h: 23, m: 59, s: 59 });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const diff = localOffer.expiryDate - now;
      if (diff > 0) {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ h, m, s });
      } else {
        setTimeLeft({ h: 0, m: 0, s: 0 });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [localOffer.expiryDate]);

  const handleSave = () => {
    const newSettings = {
      ...settings,
      countdownOffers: [localOffer]
    };
    setSettings(newSettings);
    alert('Countdown Campaign Saved Successfully!');
  };

  const toggleService = (service: string) => {
    const current = localOffer.applicableServices;
    if (service === 'ALL') {
      setLocalOffer({ ...localOffer, applicableServices: ['ALL'] });
    } else {
      let next = current.filter(s => s !== 'ALL');
      if (next.includes(service)) {
        next = next.filter(s => s !== service);
        if (next.length === 0) next = ['ALL'];
      } else {
        next.push(service);
      }
      setLocalOffer({ ...localOffer, applicableServices: next });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-[#0f172a] text-white p-10 rounded-3xl shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:opacity-20 transition-opacity">
          <Clock size={120} />
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-black tracking-tight mb-4 uppercase">Limited Time Offers (Countdown Banners)</h1>
          <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-2xl">
            Configure a real-time ticking countdown offer visible across the platform. Perfect for limited-time event sales, coupons, and seasonal discounts.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-10 space-y-10">
          <div className="flex justify-between items-center pb-6 border-b border-slate-100">
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">Offer Settings</h3>
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={localOffer.isActive} 
                onChange={e => setLocalOffer({...localOffer, isActive: e.target.checked})}
                className="w-5 h-5 rounded text-blue-600 border-slate-300 focus:ring-blue-500" 
              />
              <span className="text-xs font-black text-slate-900 uppercase tracking-widest">Enable Live Campaign</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Promo Campaign Headline *</label>
              <input 
                type="text" 
                placeholder="e.g. Mid-Term Scholastic Clearance Sale"
                value={localOffer.headline}
                onChange={e => setLocalOffer({...localOffer, headline: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Campaign Subtitle & Description</label>
              <input 
                type="text" 
                placeholder="e.g. Enjoy flat rate discounts on our top premium record writing services..."
                value={localOffer.subtitle}
                onChange={e => setLocalOffer({...localOffer, subtitle: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Discount Callout / Banner Text</label>
                <input 
                  type="text" 
                  placeholder="e.g. Flat 15% Discount on Checkout"
                  value={localOffer.discountCallout}
                  onChange={e => setLocalOffer({...localOffer, discountCallout: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Promo Banner Image URL (Optional)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="e.g. https://images.unsplash.com/..."
                    value={localOffer.bannerImageUrl}
                    onChange={e => setLocalOffer({...localOffer, bannerImageUrl: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl text-sm font-bold outline-none"
                  />
                  <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Campaign Start</label>
                <input 
                  type="datetime-local" 
                  value={new Date(localOffer.startDate).toISOString().slice(0, 16)}
                  onChange={e => setLocalOffer({...localOffer, startDate: new Date(e.target.value).getTime()})}
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Campaign Expiration</label>
                <input 
                  type="datetime-local" 
                  value={new Date(localOffer.expiryDate).toISOString().slice(0, 16)}
                  onChange={e => setLocalOffer({...localOffer, expiryDate: new Date(e.target.value).getTime()})}
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Applicable Services</label>
              <div className="flex flex-wrap gap-2">
                {['All Services', 'Hard Copy', 'Soft Copy', 'Record Writing', 'Notes Writing'].map(s => {
                  const val = s === 'All Services' ? 'ALL' : s.toUpperCase().replace(' ', '_');
                  const isActive = localOffer.applicableServices.includes(val);
                  return (
                    <button 
                      key={s}
                      onClick={() => toggleService(val)}
                      className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${isActive ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-400'}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-10 border-t border-slate-100 flex justify-center">
            <button 
              onClick={handleSave}
              className="px-12 py-5 bg-blue-600 text-white rounded-[24px] text-sm font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-2xl flex items-center gap-4 active:scale-95"
            >
              <Save size={20} />
              Apply Countdown Campaign
            </button>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden p-8 flex flex-col gap-8">
            <div className="flex justify-between items-center">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live Monitor Preview</h4>
            </div>

            <div className="bg-[#0f172a] p-6 rounded-[24px] flex justify-between items-center">
              <span className="text-[10px] font-black text-white uppercase tracking-widest">Ticking Status</span>
              <span className={`flex items-center gap-2 px-3 py-1 rounded-full text-[8px] font-black uppercase ${localOffer.isActive ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${localOffer.isActive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                {localOffer.isActive ? 'Active on Site' : 'Offline / Inactive'}
              </span>
            </div>

            <div className="bg-slate-50 p-10 rounded-[40px] border border-slate-100 flex flex-col items-center gap-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time Remaining</span>
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">{timeLeft.h.toString().padStart(2, '0')}h</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">{timeLeft.m.toString().padStart(2, '0')}m</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">{timeLeft.s.toString().padStart(2, '0')}s</span>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className={`rounded-[40px] p-10 relative overflow-hidden shadow-2xl transition-all duration-500 ${localOffer.isActive ? 'opacity-100 scale-100' : 'opacity-50 scale-95 grayscale'}`} style={{
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          }}>
             <div className="absolute top-0 right-0 p-8 opacity-10">
               <Clock size={80} color="white" />
             </div>
             <div className="relative z-10 space-y-10">
               <div className="space-y-4">
                 <span className="px-3 py-1 bg-white/20 text-white rounded-full text-[8px] font-black uppercase tracking-widest">Promo Offers</span>
                 <h2 className="text-4xl font-black text-white tracking-tighter leading-none">{localOffer.headline || 'Campaign Headline'}</h2>
                 <p className="text-white/80 text-xs font-bold">{localOffer.subtitle || 'Enjoy exclusive discounts today only.'}</p>
               </div>

               <div className="pt-10 border-t border-white/20 flex justify-between items-end">
                 <div className="space-y-1">
                   <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest">Discount Applied</p>
                   <p className="text-xl font-black text-white uppercase">{localOffer.discountCallout || 'Special Offer'}</p>
                 </div>
                 <div className="text-right space-y-1">
                   <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest">Closing In</p>
                   <div className="bg-black/20 px-3 py-1 rounded-lg text-white font-black text-sm tracking-tight">
                     {timeLeft.h}h {timeLeft.m}m {timeLeft.s}s
                   </div>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfferManager;
