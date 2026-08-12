import React, { useState, useEffect } from 'react';
import { SystemSettings, PricingEngineConfig, ServicePricing } from '../../../../shared/types';
import { DollarSign, Save, Plus, Trash2, FileText, Package, LayoutGrid, Check, X } from 'lucide-react';
import API from '../../services/api';

interface PricingManagerProps {
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
  refreshState?: () => Promise<void>;
}

const PricingManager: React.FC<PricingManagerProps> = ({ settings, setSettings, refreshState }) => {
  const [pricing, setPricing] = useState<PricingEngineConfig>(settings.pricingEngine);
  const [activeView, setActiveView] = useState<'SERVICES' | 'PAPER' | 'MATERIALS' | 'URGENCY'>('SERVICES');
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});

  useEffect(() => {
    setPricing(settings.pricingEngine);
  }, [settings.pricingEngine]);

  const validateService = (s: ServicePricing): Record<string, string> => {
    const newErrors: Record<string, string> = {};
    if (!s.name || s.name.trim().length === 0) newErrors.name = 'Required';
    else if (pricing.services.some(other => other.id !== s.id && other.name.toLowerCase() === s.name.trim().toLowerCase())) newErrors.name = 'Duplicate service name';
    
    if (s.price < 0) newErrors.price = 'Cannot be negative';
    
    if (s.paperPricingEnabled && s.paperPricePerPage < 0) newErrors.paperPricePerPage = 'Cannot be negative';
    
    if (s.materialCostEnabled && s.materialCost < 0) newErrors.materialCost = 'Cannot be negative';
    
    if (s.urgencyChargeEnabled && s.urgencyCharge < 0) newErrors.urgencyCharge = 'Cannot be negative';

    return newErrors;
  };

  const validateAll = (): boolean => {
    const newErrors: Record<string, Record<string, string>> = {};
    let isValid = true;
    for (const s of pricing.services) {
      const sErrors = validateService(s);
      if (Object.keys(sErrors).length > 0) {
        newErrors[s.id] = sErrors;
        isValid = false;
      }
    }
    setErrors(newErrors);
    return isValid;
  };

  const handleSave = async () => {
    if (!validateAll()) return;

    try {
      const updatedPricing = {
        ...pricing,
        updatedAt: Date.now()
      };
      
      const savedPricing = await API.post('/api/pricing', updatedPricing);
      setPricing(savedPricing);
      
      // Update parent settings to reflect changes immediately
      setSettings({
        ...settings,
        pricingEngine: savedPricing
      });

      if (refreshState) await refreshState();

      // Show success toast (using alert for now to maintain simplicity, or add a state-based toast)
      alert('Pricing Engine synchronized and saved successfully to database.');
    } catch (e: any) {
      console.error(e);
      alert('Error saving pricing: ' + e.message);
    }
  };

  const updateLocal = (id: string, updates: Partial<ServicePricing>) => {
    const updatedService = { ...pricing.services.find(s => s.id === id)!, ...updates };
    const serviceErrors = validateService(updatedService);
    setErrors(prev => ({ ...prev, [id]: serviceErrors }));
    const updatedServices = pricing.services.map(s => s.id === id ? updatedService : s);
    setPricing({ ...pricing, services: updatedServices });
    return serviceErrors;
  };

  const persistUpdate = async (id: string, updates: Partial<ServicePricing>) => {
    const updatedService = { ...pricing.services.find(s => s.id === id)!, ...updates };
    const serviceErrors = validateService(updatedService);
    
    if (Object.keys(serviceErrors).length === 0) {
      try {
        const updatedPricing = await API.put(`/api/pricing/${id}`, updates);
        setPricing(updatedPricing);
        setSettings({ ...settings, pricingEngine: updatedPricing });
        if (refreshState) await refreshState();
        setErrors(prev => ({ ...prev, [id]: {} })); // Clear backend error on success
      } catch (e: any) { 
        console.error('Failed to persist service update:', e);
        if (e.errors) {
          setErrors(prev => ({ ...prev, [id]: e.errors }));
        }
      }
    }
  };

  const addService = async () => {
    const newService: ServicePricing = {
      id: Math.random().toString(36).substr(2, 9),
      name: `New Service ${pricing.services.length + 1}`,
      priceType: 'PER_PAGE',
      price: 0,
      isActive: true,
      paperPricingEnabled: false,
      paperPricePerPage: 0,
      materialCostEnabled: false,
      materialName: '',
      materialCost: 0,
      urgencyChargeEnabled: false,
      urgencyCharge: 0
    };

    const updatedPricing = {
      ...pricing,
      services: [...pricing.services, newService],
      updatedAt: Date.now()
    };
    
    // Optimistic UI
    setPricing(updatedPricing);

    try {
      const saved = await API.post('/api/pricing', updatedPricing);
      setPricing(saved);
      setSettings({ ...settings, pricingEngine: saved });
      if (refreshState) await refreshState();
    } catch (e) {
      console.error('Failed to persist new service:', e);
    }
  };

  const deleteService = async (id: string) => {
    if (confirm('Permanently delete this service? It will be removed from all pricing sections.')) {
      try {
        const updated = await API.delete(`/api/pricing/${id}`);
        setPricing(updated);
        setSettings({ ...settings, pricingEngine: updated });
        if (refreshState) await refreshState();
        alert('Service deleted successfully.');
      } catch (e: any) {
        alert('Error deleting service: ' + e.message);
      }
    }
  };

  const toggleService = async (id: string) => {
    try {
      const updated = await API.patch(`/api/pricing/${id}/toggle`, {});
      setPricing(updated);
      setSettings({ ...settings, pricingEngine: updated });
      if (refreshState) await refreshState();
    } catch (e: any) {
      alert('Error toggling service: ' + e.message);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="bg-[#0f172a] text-white p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5 rotate-12 scale-150">
          <DollarSign size={200} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tight mb-2 uppercase">Pricing Engine</h1>
            <p className="text-slate-400 text-sm font-medium">
              Synchronized multi-section pricing control. Control service rates, paper costs, and material expenses.
            </p>
          </div>
          <button 
            onClick={handleSave}
            className="px-10 py-4 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:bg-blue-700 transition-all shadow-xl flex items-center gap-3 active:scale-95"
          >
            <Save size={18} />
            Commit Changes
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-4 p-2 bg-slate-100 rounded-3xl w-fit">
        <button 
          onClick={() => setActiveView('SERVICES')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${activeView === 'SERVICES' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <LayoutGrid size={16} />
          1. Service Rates
        </button>
        <button 
          onClick={() => setActiveView('PAPER')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${activeView === 'PAPER' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <FileText size={16} />
          2. Paper Pricing
        </button>
        <button 
          onClick={() => setActiveView('MATERIALS')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${activeView === 'MATERIALS' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <Package size={16} />
          3. Material Cost
        </button>
        <button 
          onClick={() => setActiveView('URGENCY')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${activeView === 'URGENCY' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <DollarSign size={16} />
          4. Urgency Charge
        </button>
      </div>

      {/* Main Content Areas */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        {/* Section 1: Service Rates (Master) */}
        {activeView === 'SERVICES' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">Master Service Rates</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Configure base prices for all services. These automatically sync across sections.</p>
              </div>
              <button 
                onClick={addService}
                className="flex items-center gap-2 bg-blue-50 text-blue-600 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-all"
              >
                <Plus size={14} />
                Create Service
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/30 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Service Name</th>
                    <th className="px-8 py-5">Price Type</th>
                    <th className="px-8 py-5 text-center">Price (₹)</th>
                    <th className="px-8 py-5 text-center">Status</th>
                    <th className="px-8 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pricing.services.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <input 
                          type="text" 
                          value={s.name || ''}
                          onBlur={() => persistUpdate(s.id, { name: s.name })}
                          onChange={e => updateLocal(s.id, { name: e.target.value })}
                          className={`bg-transparent font-bold text-slate-900 uppercase text-xs outline-none border-b-2 ${errors[s.id]?.name ? 'border-red-500' : 'border-transparent focus:border-blue-400'} transition-all w-full py-1`}
                        />
                        {errors[s.id]?.name && <p className="text-[10px] text-red-500 mt-1">{errors[s.id].name}</p>}
                      </td>
                      <td className="px-8 py-6">
                        <select 
                          value={s.priceType}
                          onChange={e => { updateLocal(s.id, { priceType: e.target.value as any }); persistUpdate(s.id, { priceType: e.target.value as any }); }}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-[10px] font-black uppercase outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="PER_PAGE">Per Page</option>
                          <option value="FIXED">Fixed Price</option>
                        </select>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-slate-400 font-bold text-xs">₹</span>
                          <input 
                            type="number" 
                            value={s.price ?? 0}
                            onChange={e => updateLocal(s.id, { price: Math.max(0, Number(e.target.value)) })}
                            onBlur={() => persistUpdate(s.id, { price: s.price })}
                            className={`w-20 bg-slate-50 border ${errors[s.id]?.price ? 'border-red-500' : 'border-slate-200'} rounded-lg p-2 text-center text-xs font-black outline-none focus:ring-2 focus:ring-blue-500`}
                          />
                        </div>
                        {errors[s.id]?.price && <p className="text-[10px] text-red-500 mt-1">{errors[s.id].price}</p>}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <button 
                          onClick={() => toggleService(s.id)}
                          className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${s.isActive ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'}`}
                        >
                          {s.isActive ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button 
                          onClick={() => deleteService(s.id)}
                          className="text-slate-300 hover:text-red-500 transition-colors p-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 2: Paper Pricing */}
        {activeView === 'PAPER' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Paper Pricing Configuration</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">Automatically pulled from Service Rates. Control per-page paper charges for specific services.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/30 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Service Name</th>
                    <th className="px-8 py-5 text-center">Paper Pricing Enabled</th>
                    <th className="px-8 py-5 text-center">Paper Price (₹) Per Page</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pricing.services.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <span className="font-bold text-slate-900 uppercase text-xs">{s.name}</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <button 
                          onClick={() => { updateLocal(s.id, { paperPricingEnabled: !s.paperPricingEnabled }); persistUpdate(s.id, { paperPricingEnabled: !s.paperPricingEnabled }); }}
                          className={`flex items-center gap-2 mx-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${s.paperPricingEnabled ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}
                        >
                          {s.paperPricingEnabled ? <Check size={14} /> : <X size={14} />}
                          {s.paperPricingEnabled ? 'Yes' : 'No'}
                        </button>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className={`flex items-center justify-center gap-2 transition-opacity ${s.paperPricingEnabled ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
                          <span className="text-slate-400 font-bold text-xs">₹</span>
                          <input 
                            type="number" 
                            disabled={!s.paperPricingEnabled}
                            value={s.paperPricePerPage ?? 0}
                            onChange={e => updateLocal(s.id, { paperPricePerPage: Math.max(0, Number(e.target.value)) })}
                            onBlur={() => persistUpdate(s.id, { paperPricePerPage: s.paperPricePerPage })}
                            className={`w-24 bg-slate-50 border ${errors[s.id]?.paperPricePerPage ? 'border-red-500' : 'border-slate-200'} rounded-lg p-2 text-center text-xs font-black outline-none`}
                          />
                        </div>
                        {errors[s.id]?.paperPricePerPage && <p className="text-[10px] text-red-500 mt-1">{errors[s.id].paperPricePerPage}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 3: Material Cost */}
        {activeView === 'MATERIALS' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Material Cost Configuration</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">Automatically pulled from Service Rates. Set one-time material costs for specific services.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/30 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Service Name</th>
                    <th className="px-8 py-5 text-center">Material Cost Enabled</th>
                    <th className="px-8 py-5 text-center">Material Cost (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pricing.services.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <span className="font-bold text-slate-900 uppercase text-xs">{s.name}</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <button 
                          onClick={() => { updateLocal(s.id, { materialCostEnabled: !s.materialCostEnabled }); persistUpdate(s.id, { materialCostEnabled: !s.materialCostEnabled }); }}
                          className={`flex items-center gap-2 mx-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${s.materialCostEnabled ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-400'}`}
                        >
                          {s.materialCostEnabled ? <Check size={14} /> : <X size={14} />}
                          {s.materialCostEnabled ? 'Yes' : 'No'}
                        </button>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className={`flex items-center justify-center gap-2 transition-opacity ${s.materialCostEnabled ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
                          <input 
                            type="text" 
                            disabled={!s.materialCostEnabled}
                            value={s.materialName ?? ''}
                            onChange={e => updateLocal(s.id, { materialName: e.target.value })}
                            onBlur={() => persistUpdate(s.id, { materialName: s.materialName })}
                            placeholder="Material Name"
                            className={`w-32 bg-slate-50 border ${errors[s.id]?.materialName ? 'border-red-500' : 'border-slate-200'} rounded-lg p-2 text-center text-xs font-black outline-none`}
                          />
                          <span className="text-slate-400 font-bold text-xs">₹</span>
                          <input 
                            type="number" 
                            disabled={!s.materialCostEnabled}
                            value={s.materialCost ?? 0}
                            onChange={e => updateLocal(s.id, { materialCost: Math.max(0, Number(e.target.value)) })}
                            onBlur={() => persistUpdate(s.id, { materialCost: s.materialCost })}
                            className={`w-24 bg-slate-50 border ${errors[s.id]?.materialCost ? 'border-red-500' : 'border-slate-200'} rounded-lg p-2 text-center text-xs font-black outline-none`}
                          />
                        </div>
                        {errors[s.id]?.materialCost && <p className="text-[10px] text-red-500 mt-1">{errors[s.id].materialCost}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 4: Urgency Charge */}
        {activeView === 'URGENCY' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Urgency Charge Configuration</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">Set urgency charges for each service. Customers will be charged this extra amount for urgent orders.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/30 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Service Name</th>
                    <th className="px-8 py-5 text-center">Urgency Charge Enabled</th>
                    <th className="px-8 py-5 text-center">Urgency Charge (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pricing.services.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <span className="font-bold text-slate-900 uppercase text-xs">{s.name}</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <button 
                          onClick={() => { updateLocal(s.id, { urgencyChargeEnabled: !s.urgencyChargeEnabled }); persistUpdate(s.id, { urgencyChargeEnabled: !s.urgencyChargeEnabled }); }}
                          className={`flex items-center gap-2 mx-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${s.urgencyChargeEnabled ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-400'}`}
                        >
                          {s.urgencyChargeEnabled ? <Check size={14} /> : <X size={14} />}
                          {s.urgencyChargeEnabled ? 'Yes' : 'No'}
                        </button>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className={`flex items-center justify-center gap-2 transition-opacity ${s.urgencyChargeEnabled ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
                          <span className="text-slate-400 font-bold text-xs">₹</span>
                          <input 
                            type="number" 
                            disabled={!s.urgencyChargeEnabled}
                            value={s.urgencyCharge ?? 0}
                            onChange={e => updateLocal(s.id, { urgencyCharge: Math.max(0, Number(e.target.value)) })}
                            onBlur={() => persistUpdate(s.id, { urgencyCharge: s.urgencyCharge })}
                            className={`w-24 bg-slate-50 border ${errors[s.id]?.urgencyCharge ? 'border-red-500' : 'border-slate-200'} rounded-lg p-2 text-center text-xs font-black outline-none`}
                          />
                        </div>
                        {errors[s.id]?.urgencyCharge && <p className="text-[10px] text-red-500 mt-1">{errors[s.id].urgencyCharge}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <div className="bg-blue-50 border border-blue-100 p-8 rounded-[2rem] flex flex-col md:flex-row gap-6 justify-between items-center">
        <div className="flex gap-4">
          <div className="w-12 h-12 bg-white text-blue-600 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
            <LayoutGrid size={24} />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-tighter">Automatic Synchronization</h4>
            <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-lg">
              Every service created in "Service Rates" is immediately available in "Paper Pricing" and "Material Cost" for configuration. No manual setup required.
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Last Updated</p>
          <p className="text-xs font-black text-slate-900">{new Date(pricing.updatedAt).toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

export default PricingManager;
