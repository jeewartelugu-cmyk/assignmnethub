import React, { useState, useEffect } from 'react';
import { ArrowLeft, Banknote, Camera, CreditCard, Save, X, RefreshCcw } from 'lucide-react';
import { WriterPaymentDetails } from '../../../../shared/types';
import { motion, AnimatePresence } from 'motion/react';
import API from '../../services/api';

interface WriterPaymentFormProps {
  initialData: WriterPaymentDetails | null;
  onBack: () => void;
  onSave: () => void;
}

export const WriterPaymentForm: React.FC<WriterPaymentFormProps> = ({ initialData, onBack, onSave }) => {
  const [formData, setFormData] = useState<Partial<WriterPaymentDetails>>({
    preferredMethod: 'UPI',
    upiId: '',
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    qrImageUrl: ''
  });

  const [methods, setMethods] = useState({
    upi: false,
    bank: false,
    qr: false
  });

  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        preferredMethod: initialData.preferredMethod || 'UPI',
        upiId: initialData.upiId || '',
        accountHolderName: initialData.accountHolderName || '',
        bankName: initialData.bankName || '',
        accountNumber: initialData.accountNumber || '',
        ifscCode: initialData.ifscCode || '',
        qrImageUrl: initialData.qrImageUrl || '',
        ...initialData
      }));
      setMethods({
        upi: initialData.upiEnabled ?? !!initialData.upiId,
        bank: initialData.bankEnabled ?? !!initialData.accountNumber,
        qr: initialData.qrEnabled ?? !!initialData.qrImageUrl
      });
    }
  }, [initialData]);

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!methods.upi && !methods.bank && !methods.qr) {
      alert("Please select and fill at least one payment method (UPI, Bank Account, or QR Code).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        upiEnabled: methods.upi,
        bankEnabled: methods.bank,
        qrEnabled: methods.qr
      };
      console.log("Submitting payment details payload:", payload);
      await API.put('/api/v1/salaries/writer/payment-details', payload);
      alert("Payment details updated successfully!");
      onSave();
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Error saving payment details");
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const data = await API.post('/api/upload', {
          fileName: file.name,
          fileContent: base64String
        });
        setFormData(prev => ({ ...prev, qrImageUrl: data.url }));
      } catch (e) {
        console.error("Upload failed", e);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button 
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-all group"
      >
        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
        Back to My Salary
      </button>

      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Payment Details</h1>
        <p className="text-sm text-slate-500 mt-1">Select and fill at least one payment method to receive your salary payouts.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-8">
        {/* Preferred Payment Method Dropdown */}
        <div className="space-y-2 pb-6 border-b border-slate-100">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Preferred Payout Method</label>
          <select 
            value={formData.preferredMethod || 'UPI'}
            onChange={(e) => setFormData(prev => ({ ...prev, preferredMethod: e.target.value as any }))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
          >
            <option value="UPI">UPI Method</option>
            <option value="BANK">Bank Account Transfer</option>
            <option value="QR">QR Code Scanner</option>
          </select>
        </div>

        {/* UPI Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input 
                type="checkbox" 
                checked={methods.upi}
                onChange={(e) => setMethods(prev => ({ ...prev, upi: e.target.checked }))}
                className="w-5 h-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-sm font-black text-slate-900 uppercase tracking-widest group-hover:text-blue-600 transition-colors">UPI Method</span>
            </label>
            <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">OPTIONAL</span>
          </div>
          
          <AnimatePresence>
            {methods.upi && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">UPI ID (Google Pay / PhonePe / Paytm)</label>
                  <input 
                    type="text"
                    value={formData.upiId}
                    onChange={(e) => setFormData(prev => ({ ...prev, upiId: e.target.value }))}
                    placeholder="e.g. rahul@okicici"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bank Account Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input 
                type="checkbox" 
                checked={methods.bank}
                onChange={(e) => setMethods(prev => ({ ...prev, bank: e.target.checked }))}
                className="w-5 h-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-sm font-black text-slate-900 uppercase tracking-widest group-hover:text-blue-600 transition-colors">Bank Account Transfer</span>
            </label>
            <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">OPTIONAL</span>
          </div>

          <AnimatePresence>
            {methods.bank && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bank Name</label>
                    <input 
                      type="text"
                      value={formData.bankName}
                      onChange={(e) => setFormData(prev => ({ ...prev, bankName: e.target.value }))}
                      placeholder="e.g. State Bank of India"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Account Holder Name</label>
                    <input 
                      type="text"
                      value={formData.accountHolderName}
                      onChange={(e) => setFormData(prev => ({ ...prev, accountHolderName: e.target.value }))}
                      placeholder="Full name as per bank"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Account Number</label>
                    <input 
                      type="text"
                      value={formData.accountNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                      placeholder="Enter Account Number"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">IFSC Code</label>
                    <input 
                      type="text"
                      value={formData.ifscCode}
                      onChange={(e) => setFormData(prev => ({ ...prev, ifscCode: e.target.value }))}
                      placeholder="e.g. SBIN000123"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* QR Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input 
                type="checkbox" 
                checked={methods.qr}
                onChange={(e) => setMethods(prev => ({ ...prev, qr: e.target.checked }))}
                className="w-5 h-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-sm font-black text-slate-900 uppercase tracking-widest group-hover:text-blue-600 transition-colors">QR Code Scanner Image</span>
            </label>
            <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">OPTIONAL</span>
          </div>

          <AnimatePresence>
            {methods.qr && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div 
                  onClick={() => document.getElementById('qr-upload')?.click()}
                  className="group relative border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/50 transition-all"
                >
                  <input 
                    id="qr-upload"
                    type="file" 
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {formData.qrImageUrl ? (
                    <div className="relative inline-block">
                      <img src={formData.qrImageUrl} alt="QR Code" className="w-32 h-32 object-cover rounded-xl shadow-md border border-slate-200" />
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setFormData(prev => ({ ...prev, qrImageUrl: '' })); }}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                        <Camera className="w-8 h-8 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      </div>
                      <p className="text-sm font-bold text-slate-900">Click to upload QR Code Scanner Image</p>
                      <p className="text-xs text-slate-400 mt-1">Supports PNG, JPG, or JPEG (Max 5MB)</p>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-100">
          <button 
            type="button" 
            onClick={onBack}
            className="px-6 py-3 bg-slate-50 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all border border-slate-200"
          >
            Cancel
          </button>
          <button 
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all active:scale-95 shadow-lg shadow-emerald-200 flex items-center gap-2 disabled:opacity-50 disabled:active:scale-100"
          >
            {saving ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Selected Methods
          </button>
        </div>
      </form>
    </div>
  );
};
