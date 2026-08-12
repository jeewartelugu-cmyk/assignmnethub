import React, { useState, useRef, useEffect } from 'react';
import { SystemSettings, AssignmentPricing, User, UserRole, College, Order, Application, SalaryLog, ServicePrice, OrderStatus } from '../../../../shared/types';
import API from '../../services/api';

interface SettingsPanelProps {
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => Promise<boolean> | void;
  pricing: AssignmentPricing;
  setPricing: (p: AssignmentPricing) => Promise<boolean> | void;
  adminUsers: User[];
  setAdminUsers: React.Dispatch<React.SetStateAction<User[]>>;
  colleges: College[];
  setColleges: React.Dispatch<React.SetStateAction<College[]>>;
  onUpdateAdminPassword: (uid: string, pass: string) => void;
  activeMainTab?: string;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  applications: Application[];
  setApplications: React.Dispatch<React.SetStateAction<Application[]>>;
  salaries: SalaryLog[];
  setSalaries: React.Dispatch<React.SetStateAction<SalaryLog[]>>;
  onResetAdmin: (uid: string) => void;
  admin?: User;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  settings, setSettings, pricing, setPricing, adminUsers, setAdminUsers, colleges, setColleges, onUpdateAdminPassword, activeMainTab,
  orders, setOrders, applications, setApplications, salaries, setSalaries, onResetAdmin, admin
}) => {
  const [activeSec, setActiveSec] = useState('A');
  const [passForm, setPassForm] = useState({ userId: '', newPass: '' });
  const [showToast, setShowToast] = useState(false);
  const qrUploadRef = useRef<HTMLInputElement>(null);

  const [toastMessage, setToastMessage] = useState('Settings saved successfully!');
  const triggerToast = (msg?: string) => {
    if (msg) setToastMessage(msg);
    else setToastMessage('Settings saved successfully!');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const layers = [
    { id: 'A', label: 'General', icon: '🌐' },
    { id: 'C', label: 'Payments', icon: '💳' },
    { id: 'E', label: 'Economics', icon: '📊' },
    { id: 'L', label: 'Maintenance', icon: '🛠️' },
    { id: 'R', label: 'Data Retention', icon: '🧹' }
  ];

  // Local buffers to prevent re-render disturbance
  const [localSettings, setLocalSettings] = useState(() => {
    const s = { ...settings };
    if (!s.dataRetention) {
      s.dataRetention = {
        completedOrders: 365,
        chats: 90,
        supportTickets: 180,
        notifications: 30,
        salaryLogs: 365,
        writerPayments: "NEVER",
        activityLogs: 365,
        auditLogs: "NEVER",
        coupons: 30,
        announcements: 30,
        otpRecords: 1,
        sessions: 30,
        temporaryUploads: 7,
        rejectedApplications: 180,
        inactiveDrafts: 30
      };
    }
    return s;
  });

  const [stats, setStats] = useState<any>(null);
  const [isFetchingStats, setIsFetchingStats] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const fetchStats = async () => {
    setIsFetchingStats(true);
    try {
      const data = await API.get('/api/system/maintenance/stats');
      setStats(data);
    } catch (e: any) {
      console.error("Failed to fetch stats:", e);
    } finally {
      setIsFetchingStats(false);
    }
  };

  useEffect(() => {
    if (activeSec === 'R') {
      fetchStats();
    }
  }, [activeSec]);

  const handleManualCleanup = async () => {
    if (confirm("Run manual lifecycle cleanup now? This will archive expired orders/chats and delete expired temp records.")) {
      setIsCleaning(true);
      try {
        const res = await API.post('/api/system/maintenance/cleanup', {});
        alert(`Cleanup successful! Archived: ${res.archivedCount}, Deleted: ${res.deletedCount}`);
        fetchStats();
      } catch (e: any) {
        alert("Cleanup failed: " + e.message);
      } finally {
        setIsCleaning(false);
      }
    }
  };

  const handleOptimizeDb = async () => {
    if (confirm("Optimize database collections now? This might take a few seconds.")) {
      setIsOptimizing(true);
      try {
        await API.post('/api/system/maintenance/optimize', {});
        alert("Database optimized successfully!");
      } catch (e: any) {
        alert("Optimization failed: " + e.message);
      } finally {
        setIsOptimizing(false);
      }
    }
  };

  const saveAllChanges = async () => {
    const sSuccess = await (setSettings as any)(localSettings);
    if (sSuccess) triggerToast();
  };

  const [qrImageError, setQrImageError] = useState(false);

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, fileContent: base64Data })
        });
        const data = await res.json();
        const uploadedUrl = data.url || base64Data;

        setQrImageError(false);
        const updatedPayment = { ...localSettings?.payment, qrCodeUrl: uploadedUrl };
        const updatedSettings = { ...localSettings, payment: updatedPayment };

        setLocalSettings(updatedSettings);
        const success = await (setSettings as any)(updatedSettings);
        if (success) triggerToast("QR Code image uploaded & saved successfully!");
      } catch (err: any) {
        console.error("QR Upload error:", err);
        setQrImageError(false);
        const updatedPayment = { ...localSettings?.payment, qrCodeUrl: base64Data };
        const updatedSettings = { ...localSettings, payment: updatedPayment };
        setLocalSettings(updatedSettings);
        await (setSettings as any)(updatedSettings);
        triggerToast("QR Code updated!");
      }
    };
    reader.readAsDataURL(file);
  };

  const InputWrapper = ({ label, children, helper }: { label: string, children?: React.ReactNode, helper?: string }) => (
    <div className="space-y-2">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">{label}</label>
      <div className="bg-white rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all overflow-hidden">
        {children}
      </div>
      {helper && <p className="text-[10px] text-slate-400 font-medium ml-1 italic">{helper}</p>}
    </div>
  );

  const Toggle = ({ label, checked, onChange, sub }: { label: string, checked: boolean, onChange: (v: boolean) => void, sub?: string }) => (
    <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-200">
       <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900">{label}</p>
          {sub && <p className="text-xs text-slate-500 font-medium">{sub}</p>}
       </div>
       <div 
         onClick={() => onChange(!checked)}
         className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-all duration-200 flex items-center ${checked ? 'bg-blue-600' : 'bg-slate-300'}`}
       >
         <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${checked ? 'translate-x-6' : 'translate-x-0'}`}></div>
       </div>
    </div>
  );

  return (
    <div className="w-full space-y-8 relative">
      {/* Saved Successfully Floating Toast */}
      {showToast && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-green-600 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-green-500/20 flex items-center gap-3 border border-green-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/></svg>
            <span className="font-bold text-sm">{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 p-2 bg-slate-100 rounded-2xl border border-slate-200 overflow-x-auto no-scrollbar">
        {layers.map(layer => (
          <button key={layer.id} onClick={() => setActiveSec(layer.id)} className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeSec === layer.id ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}>
            <span>{layer.icon}</span> {layer.label}
          </button>
        ))}
      </div>

      <div className="bg-white p-6 md:p-10 rounded-3xl border border-slate-200 shadow-sm min-h-[600px]">
        <div className="border-b border-slate-100 pb-8 mb-10 flex justify-between items-center">
           <h3 className="text-2xl font-bold text-slate-900 uppercase tracking-tighter">
             {layers.find(l => l.id === activeSec)?.label}
           </h3>
           <button 
             onClick={saveAllChanges}
             className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95 flex items-center gap-2"
           >
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
             Save Changes
           </button>
        </div>

         {activeSec === 'A' && (
           <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <InputWrapper label="Website Name">
                    <input 
                      value={localSettings?.general?.websiteName || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, general: {...localSettings.general, websiteName: e.target.value}})} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                 </InputWrapper>
                 <InputWrapper label="Logo Image URL" helper="Link to an image file (PNG/JPG/SVG)">
                    <input 
                      value={localSettings?.general?.logoUrl || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, general: {...localSettings.general, logoUrl: e.target.value}})} 
                      placeholder="https://..." 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                 </InputWrapper>
                 <InputWrapper label="Support Email">
                    <input 
                      type="email" 
                      value={localSettings?.general?.supportEmail || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, general: {...localSettings.general, supportEmail: e.target.value}})} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                 </InputWrapper>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <Toggle 
                   label="Maintenance Mode" 
                   sub="Blocks access for students" 
                   checked={!!localSettings?.general?.maintenanceMode} 
                   onChange={v => setLocalSettings({...localSettings, general: {...localSettings.general, maintenanceMode: v}})} 
                 />
                 <Toggle 
                   label="Allow New Orders" 
                   sub="Allows students to place new orders" 
                   checked={!!localSettings?.general?.allowNewOrders} 
                   onChange={v => setLocalSettings({...localSettings, general: {...localSettings.general, allowNewOrders: v}})} 
                 />
                 <Toggle 
                   label="Block New Registrations" 
                   sub="Stops new student signups" 
                   checked={!!localSettings?.general?.blockNewRegistrations} 
                   onChange={v => setLocalSettings({...localSettings, general: {...localSettings.general, blockNewRegistrations: v}})} 
                 />
                 <Toggle 
                   label="Enable Notifications" 
                   sub="Global email/browser notifications" 
                   checked={!!localSettings?.general?.enableNotifications} 
                   onChange={v => setLocalSettings({...localSettings, general: {...localSettings.general, enableNotifications: v}})} 
                 />
              </div>
            </div>
         )}

         {activeSec === 'C' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <InputWrapper label="UPI ID" helper="Shown to users if QR scanning fails">
                    <input 
                      value={localSettings?.payment?.upiId || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, payment: {...localSettings.payment, upiId: e.target.value}})} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                  <Toggle 
                    label="Show QR to Users" 
                    checked={!!localSettings?.payment?.qrEnabled} 
                    onChange={v => setLocalSettings({...localSettings, payment: {...localSettings.payment, qrEnabled: v}})} 
                  />
                  <Toggle 
                    label="Require Payment Before Submission" 
                    sub="User must pay to submit order" 
                    checked={!!localSettings?.orderControl?.requirePaymentBeforeSubmission} 
                    onChange={v => setLocalSettings({...localSettings, orderControl: {...localSettings.orderControl, requirePaymentBeforeSubmission: v}})} 
                  />
                  <InputWrapper label="Auto-Lock Hours" helper="Lock order if payment not verified within X hours">
                    <input 
                      type="number" 
                      value={localSettings?.orderControl?.autoLockHours || 0} 
                      onChange={(e) => setLocalSettings({...localSettings, orderControl: {...localSettings.orderControl, autoLockHours: parseInt(e.target.value)}})} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                </div>
                <div className="space-y-4">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">QR Code Image</label>
                  <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group flex flex-col items-center justify-center min-h-[300px]" onClick={() => qrUploadRef.current?.click()}>
                    {localSettings?.payment?.qrCodeUrl && !qrImageError && !localSettings.payment.qrCodeUrl.includes('imgbb') ? (
                      <div className="relative group/qr">
                        <img 
                          src={localSettings.payment.qrCodeUrl} 
                          onError={() => setQrImageError(true)}
                          className="w-64 h-64 mx-auto rounded-xl shadow-2xl border-8 border-white object-contain bg-white" 
                          alt="QR Code" 
                        />
                        <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover/qr:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-xs uppercase tracking-widest">
                          Click to Replace Image
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 flex flex-col items-center">
                         <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"/></svg>
                         </div>
                         <div>
                            <p className="text-sm font-black text-slate-900 uppercase">Click to upload QR image</p>
                            <p className="text-[10px] text-slate-400 font-medium">{qrImageError || (localSettings?.payment?.qrCodeUrl && localSettings.payment.qrCodeUrl.includes('imgbb')) ? '⚠️ Previous image link broken. Click to upload new QR Scanner' : 'PNG, JPG, JPEG supported'}</p>
                         </div>
                      </div>
                    )}
                    <input type="file" ref={qrUploadRef} className="hidden" accept="image/*" onChange={handleQrUpload} />
                  </div>
                </div>
              </div>

              {/* Bank Account Details Section */}
              <div className="pt-8 border-t border-slate-100 space-y-6">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Bank Account Details (Direct Transfer)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputWrapper label="Account Holder Name">
                    <input 
                      value={localSettings?.payment?.accountHolder || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, payment: {...localSettings.payment, accountHolder: e.target.value}})} 
                      placeholder="e.g. Rehan Anantapuramu"
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                  <InputWrapper label="Bank Name">
                    <input 
                      value={localSettings?.payment?.bankName || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, payment: {...localSettings.payment, bankName: e.target.value}})} 
                      placeholder="e.g. State Bank of India"
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                  <InputWrapper label="Account Number">
                    <input 
                      value={localSettings?.payment?.accountNumber || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, payment: {...localSettings.payment, accountNumber: e.target.value}})} 
                      placeholder="e.g. 123456789012"
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                  <InputWrapper label="IFSC Code">
                    <input 
                      value={localSettings?.payment?.ifscCode || ''} 
                      onChange={(e) => setLocalSettings({...localSettings, payment: {...localSettings.payment, ifscCode: e.target.value}})} 
                      placeholder="e.g. SBIN0001234"
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                  </InputWrapper>
                </div>
              </div>
            </div>
          )}
          {activeSec === 'E' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 mb-6">
                 <h4 className="text-sm font-black text-blue-900 uppercase mb-1">Economics - Revenue Sharing</h4>
                 <p className="text-[10px] text-blue-700 font-medium italic">Configure the revenue sharing model between Writers and DBA. The total must always equal 100%.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <InputWrapper label="Writer Share (%)">
                    <input 
                      type="number" 
                      value={localSettings?.economics?.writerShare ?? 70} 
                      onChange={(e) => {
                        const writerShare = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                        const dbaShare = 100 - writerShare;
                        setLocalSettings({
                          ...localSettings,
                          economics: {
                            ...localSettings.economics,
                            writerShare,
                            dbaShare,
                            updatedBy: admin?.name || 'System',
                            updatedAt: new Date().toISOString()
                          }
                        });
                      }} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                 </InputWrapper>
                 <InputWrapper label="DBA Share (%)">
                    <input 
                      type="number" 
                      value={localSettings?.economics?.dbaShare ?? 30} 
                      onChange={(e) => {
                        const dbaShare = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                        const writerShare = 100 - dbaShare;
                        setLocalSettings({
                          ...localSettings,
                          economics: {
                            ...localSettings.economics,
                            writerShare,
                            dbaShare,
                            updatedBy: admin?.name || 'System',
                            updatedAt: new Date().toISOString()
                          }
                        });
                      }} 
                      className="w-full bg-transparent p-4 text-sm font-bold outline-none" 
                    />
                 </InputWrapper>
              </div>
              
              <div className="p-10 bg-blue-50 rounded-3xl border border-blue-100 space-y-4">
                 <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest">Revenue Share Preview</h4>
                 <div className="space-y-1">
                    <p className="text-sm text-blue-700 font-bold">For ₹1000 order: Writer ₹{Math.round(1000 * (localSettings?.economics?.writerShare ?? 70) / 100)} • DBA ₹{Math.round(1000 * (localSettings?.economics?.dbaShare ?? 30) / 100)}</p>
                    {localSettings?.economics?.updatedBy && (
                       <p className="text-[10px] text-slate-500 font-medium mt-2">Last updated by {localSettings.economics.updatedBy} on {new Date(localSettings.economics.updatedAt || '').toLocaleString()}</p>
                    )}
                 </div>
              </div>
            </div>
          )}

          {activeSec === 'L' && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="p-8 bg-amber-50 border border-amber-200 rounded-[2.5rem] space-y-6">
                  <div className="flex items-center gap-3 text-amber-700">
                     <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                     <h4 className="text-lg font-black uppercase tracking-tight">Maintenance Control</h4>
                  </div>
                  <p className="text-xs text-amber-600 font-medium">When enabled, non-admin users will see the maintenance screen. Admins continue to access the full platform.</p>
                  
                  <div className={`p-6 rounded-3xl border flex items-center justify-between transition-all ${localSettings?.general?.maintenanceMode ? 'bg-amber-100 border-amber-200' : 'bg-emerald-50 border-emerald-100'}`}>
                     <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${localSettings?.general?.maintenanceMode ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
                        <p className="text-xs font-black uppercase tracking-widest text-slate-900">Maintenance is: <span className={localSettings?.general?.maintenanceMode ? 'text-amber-600' : 'text-emerald-600'}>{localSettings?.general?.maintenanceMode ? 'ACTIVE' : 'INACTIVE'}</span></p>
                     </div>
                     <Toggle label="" checked={!!localSettings?.general?.maintenanceMode} onChange={v => setLocalSettings({...localSettings, general: {...localSettings.general, maintenanceMode: v}})} />
                  </div>
               </div>

               <div className="space-y-8">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Enable Maintenance Mode</h4>
                  <div className="space-y-6">
                     <InputWrapper label="Estimated End Time">
                        <input
                           type="datetime-local"
                           value={localSettings?.general?.maintenanceEndTime || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, maintenanceEndTime: e.target.value}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                     <InputWrapper label="Reason (optional)">
                        <input
                           placeholder="e.g. Upgrading payment system, database migration..."
                           value={localSettings?.general?.maintenanceReason || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, maintenanceReason: e.target.value}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                     <InputWrapper label="Maintenance Message">
                        <textarea
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm h-32"
                           value={localSettings?.general?.maintenanceMessage ?? 'We are performing scheduled maintenance to improve your experience.'}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, maintenanceMessage: e.target.value}})}
                        ></textarea>
                     </InputWrapper>
                  </div>
                  <button onClick={saveAllChanges} className="px-6 py-3 bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-95">
                     Save Maintenance Settings
                  </button>
               </div>

               <div className="pt-10 border-t border-slate-100">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-6">Maintenance History</h4>
                  {(localSettings?.general?.maintenanceHistory || []).length === 0 ? (
                    <div className="p-10 border-2 border-dashed border-slate-100 rounded-[2.5rem] text-center text-slate-300 italic text-sm">
                       No maintenance history yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {[...(localSettings?.general?.maintenanceHistory || [])].reverse().map((h: any, i: number) => (
                        <div key={i} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                           <div>
                              <p className="text-xs font-black text-slate-900">{h.action === 'ENABLED' ? 'Maintenance Enabled' : 'Maintenance Disabled'}</p>
                              <p className="text-[10px] text-slate-500 font-medium">{h.reason ? `Reason: ${h.reason}` : 'No reason provided'} · by {h.performedBy || 'DBA'}</p>
                           </div>
                           <span className="text-[10px] text-slate-400 font-bold">{new Date(h.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
               </div>

               <div className="p-8 bg-blue-50 border border-blue-100 rounded-[2.5rem] space-y-6">
                  <div className="flex items-center gap-3">
                     <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                     <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase">Emergency Contact Options</h4>
                        <p className="text-[10px] text-slate-500 font-medium italic">These will appear on the maintenance page so users can still reach you.</p>
                     </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <InputWrapper label="WhatsApp Number">
                        <input
                           placeholder="+91 XXXXX XXXXX"
                           value={localSettings?.general?.emergencyContacts?.whatsappNumber || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, emergencyContacts: {...(localSettings.general?.emergencyContacts || {}), whatsappNumber: e.target.value}}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                     <InputWrapper label="WhatsApp Link">
                        <input
                           placeholder="https://wa.me/91XXXXXXXXXX"
                           value={localSettings?.general?.emergencyContacts?.whatsappLink || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, emergencyContacts: {...(localSettings.general?.emergencyContacts || {}), whatsappLink: e.target.value}}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                     <InputWrapper label="Support Email">
                        <input
                           placeholder="support@assignservicehub.com"
                           value={localSettings?.general?.emergencyContacts?.supportEmail || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, emergencyContacts: {...(localSettings.general?.emergencyContacts || {}), supportEmail: e.target.value}}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                     <InputWrapper label="Support Form URL">
                        <input
                           placeholder="https://assignflow.com/support"
                           value={localSettings?.general?.emergencyContacts?.supportFormUrl || ''}
                           onChange={e => setLocalSettings({...localSettings, general: {...localSettings.general, emergencyContacts: {...(localSettings.general?.emergencyContacts || {}), supportFormUrl: e.target.value}}})}
                           className="w-full bg-transparent p-4 font-bold outline-none text-sm"
                        />
                     </InputWrapper>
                  </div>
                  <button onClick={saveAllChanges} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-500/20 active:scale-95 flex items-center gap-2">
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
                     Save Contact Options
                  </button>
               </div>

               <div className="pt-10 border-t border-slate-100">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-6">System Actions</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                     <button className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:bg-slate-50 transition-all font-bold text-xs text-slate-700">
                        <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"/></svg>
                        Backup Database
                     </button>
                     <button className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:bg-slate-50 transition-all font-bold text-xs text-slate-700">
                        <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                        Clear Cache
                     </button>
                     <button className="p-4 bg-white border border-rose-200 rounded-2xl flex items-center gap-3 hover:bg-rose-50 transition-all font-bold text-xs text-rose-700">
                        <svg className="w-5 h-5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        Reset to Defaults
                     </button>
                  </div>
               </div>
            </div>
          )}

          {activeSec === 'R' && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="p-8 bg-blue-50 border border-blue-100 rounded-[2.5rem] space-y-4">
                  <div className="flex items-center gap-3 text-blue-800">
                     <span className="text-xl">🧹</span>
                     <h4 className="text-lg font-black uppercase tracking-tight">Data Lifecycle Management</h4>
                  </div>
                  <p className="text-xs text-blue-600 font-medium leading-relaxed">
                     Configure how long records are stored in MongoDB. Auto-cleanup runs every night to archive old entries and delete temporary data. Users, colleges, payments, and financial history are always preserved.
                  </p>
               </div>

               {/* Configurations */}
               <div className="bg-white rounded-[2rem] border border-slate-200 p-8 space-y-8">
                  <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                     <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Retention Configurations</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Completed Orders</label>
                        <select 
                          value={localSettings.dataRetention?.completedOrders ?? 365}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, completedOrders: e.target.value === 'NEVER' ? 'NEVER' : Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="90">Archive after 90 Days</option>
                           <option value="180">Archive after 180 Days</option>
                           <option value="365">Archive after 365 Days</option>
                           <option value="NEVER">Never Archive / Delete</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Chats & Messages</label>
                        <select 
                          value={localSettings.dataRetention?.chats ?? 90}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, chats: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="30">Delete after 30 Days</option>
                           <option value="60">Delete after 60 Days</option>
                           <option value="90">Delete after 90 Days</option>
                           <option value="180">Delete after 180 Days</option>
                           <option value="365">Delete after 365 Days</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Support Tickets</label>
                        <select 
                          value={localSettings.dataRetention?.supportTickets ?? 180}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, supportTickets: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="90">Delete after 90 Days</option>
                           <option value="180">Delete after 180 Days</option>
                           <option value="365">Delete after 365 Days</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Notifications</label>
                        <select 
                          value={localSettings.dataRetention?.notifications ?? 30}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, notifications: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="30">Delete after 30 Days</option>
                           <option value="60">Delete after 60 Days</option>
                           <option value="90">Delete after 90 Days</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Salary Logs</label>
                        <select 
                          value={localSettings.dataRetention?.salaryLogs ?? 365}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, salaryLogs: e.target.value === 'NEVER' ? 'NEVER' : Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="365">Archive after 365 Days</option>
                           <option value="730">Archive after 730 Days</option>
                           <option value="NEVER">Never Delete</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Audit Logs</label>
                        <select value="NEVER" disabled className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none text-slate-400 cursor-not-allowed">
                           <option value="NEVER">Never Delete (Default)</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Coupons (Expired)</label>
                        <select 
                          value={localSettings.dataRetention?.coupons ?? 30}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, coupons: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="30">Delete 30 Days After Expiration</option>
                           <option value="60">Delete 60 Days After Expiration</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Announcements (Expired)</label>
                        <select 
                          value={localSettings.dataRetention?.announcements ?? 30}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, announcements: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="30">Delete 30 Days After Expiration</option>
                           <option value="60">Delete 60 Days After Expiration</option>
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Inactive Draft Orders</label>
                        <select 
                          value={localSettings.dataRetention?.inactiveDrafts ?? 30}
                          onChange={e => setLocalSettings({
                            ...localSettings,
                            dataRetention: { ...localSettings.dataRetention, inactiveDrafts: Number(e.target.value) }
                          })}
                          className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs font-bold outline-none"
                        >
                           <option value="30">Delete after 30 Days</option>
                           <option value="60">Delete after 60 Days</option>
                        </select>
                     </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100 flex justify-center">
                     <button 
                       onClick={saveAllChanges}
                       className="px-10 py-4.5 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg active:scale-95"
                     >
                       Save Retention Rules
                     </button>
                  </div>
               </div>

               {/* Manual Cleanups & Optimization */}
               <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                  <div className="xl:col-span-2 bg-white rounded-[2rem] border border-slate-200 p-8 space-y-6">
                     <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider pb-4 border-b border-slate-100">Maintenance & Manual Actions</h3>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button 
                          onClick={handleManualCleanup}
                          disabled={isCleaning}
                          className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-left hover:bg-slate-100/70 transition-all font-bold space-y-2 disabled:opacity-50"
                        >
                           <div className="text-lg">🧹</div>
                           <h5 className="text-xs font-black uppercase tracking-wide text-slate-900">Run Lifecycle Cleanup</h5>
                           <p className="text-[10px] text-slate-500 font-medium">Archive completed orders, delete expired OTPs, sessions, and temp logs.</p>
                        </button>

                        <button 
                          onClick={handleOptimizeDb}
                          disabled={isOptimizing}
                          className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-left hover:bg-slate-100/70 transition-all font-bold space-y-2 disabled:opacity-50"
                        >
                           <div className="text-lg">⚙️</div>
                           <h5 className="text-xs font-black uppercase tracking-wide text-slate-900">Optimize Database</h5>
                           <p className="text-[10px] text-slate-500 font-medium">Rebuild indexes, release unused Mongoose allocations, and compact collections.</p>
                        </button>
                     </div>
                  </div>

                  {/* MongoDB statistics */}
                  <div className="bg-[#0f172a] text-white rounded-[2rem] p-8 space-y-6 flex flex-col justify-between">
                     <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Database Stats</h4>
                        {isFetchingStats ? (
                           <div className="py-10 text-center text-slate-400 text-xs font-bold tracking-widest animate-pulse">
                              FETCHING MONGO STATS...
                           </div>
                        ) : stats ? (
                           <div className="space-y-3.5">
                              <div className="flex justify-between items-center text-xs font-bold">
                                 <span className="text-slate-400">Total Db Size:</span>
                                 <span>{(stats.dbSize / (1024 * 1024)).toFixed(2)} MB</span>
                              </div>
                              <div className="flex justify-between items-center text-xs font-bold">
                                 <span className="text-slate-400">Temp Uploads Size:</span>
                                 <span>{(stats.storageUsed / (1024 * 1024)).toFixed(2)} MB</span>
                              </div>
                              <div className="flex justify-between items-center text-xs font-bold">
                                 <span className="text-slate-400">Total Documents:</span>
                                 <span>{stats.totalDocuments}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs font-bold">
                                 <span className="text-slate-400">Archived Documents:</span>
                                 <span className="text-blue-400">{stats.archivedDocuments}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs font-bold">
                                 <span className="text-slate-400">Deleted Logs Count:</span>
                                 <span className="text-red-400">{stats.deletedDocuments}</span>
                              </div>
                           </div>
                        ) : (
                           <div className="py-4 text-slate-400 text-xs italic">
                              Stats unavailable.
                           </div>
                        )}
                     </div>

                     <button 
                       onClick={fetchStats}
                       className="w-full py-3 border border-white/20 hover:bg-white/5 transition-all rounded-xl text-[10px] font-black uppercase tracking-widest"
                     >
                       Refresh Stats
                     </button>
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>
    );
  };

export default SettingsPanel;