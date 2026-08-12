import React, { useState } from 'react';
import { Announcement, UserRole, SystemSettings } from '../../../../shared/types';
import { Bell, Megaphone, Trash2, Plus, X, Check, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

interface AnnouncementManagerProps {
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
}

const AnnouncementManager: React.FC<AnnouncementManagerProps> = ({ settings, setSettings }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>(settings?.announcements || []);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<Partial<Announcement>>({
    level: 'info',
    audience: 'ALL',
    targetPages: ['GLOBAL'],
    pinToTop: false,
    dismissible: true,
    isActive: true
  });

  const handleCreate = () => {
    const newAnnouncement: Announcement = {
      id: Math.random().toString(36).substr(2, 9),
      headline: formData.headline || '',
      content: formData.content || '',
      level: formData.level as any,
      audience: formData.audience as any,
      targetPages: formData.targetPages || ['GLOBAL'],
      pinToTop: !!formData.pinToTop,
      dismissible: !!formData.dismissible,
      isActive: true,
      createdBy: 'HEAD01',
      createdAt: Date.now(),
      startDate: formData.startDate,
      expiryDate: formData.expiryDate
    };
    const nextAnnouncements = [newAnnouncement, ...announcements];
    setAnnouncements(nextAnnouncements);
    setSettings({ ...settings, announcements: nextAnnouncements });
    setShowModal(false);
    setFormData({
      level: 'info',
      audience: 'ALL',
      targetPages: ['GLOBAL'],
      pinToTop: false,
      dismissible: true,
      isActive: true
    });
  };

  const toggleStatus = (id: string) => {
    const nextAnnouncements = announcements.map(a => a.id === id ? { ...a, isActive: !a.isActive } : a);
    setAnnouncements(nextAnnouncements);
    setSettings({ ...settings, announcements: nextAnnouncements });
  };

  const deleteAnnouncement = (id: string) => {
    if (confirm('Permanently delete this announcement?')) {
      const nextAnnouncements = announcements.filter(a => a.id !== id);
      setAnnouncements(nextAnnouncements);
      setSettings({ ...settings, announcements: nextAnnouncements });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-[#0f172a] text-white p-10 rounded-3xl shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:opacity-20 transition-opacity">
          <Megaphone size={120} />
        </div>
        <div className="relative z-10 flex justify-between items-center">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-black tracking-tight mb-4 uppercase">Announcement Banners</h1>
            <p className="text-slate-400 text-sm font-medium leading-relaxed">
              Publish system-wide notifications, schedule start/end timelines, target specific user cohorts, and specify active sections of the platform.
            </p>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="px-8 py-4 bg-white text-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-2xl flex items-center gap-3 active:scale-95"
          >
            Publish New Notice
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Active Bulletins & Alerts</h3>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{announcements.length} Published Notices</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-8 py-5">Headline & Message</th>
                <th className="px-8 py-5 text-center">Level</th>
                <th className="px-8 py-5 text-center">Audience Scope</th>
                <th className="px-8 py-5 text-center">Target Pages</th>
                <th className="px-8 py-5 text-center">Pins & Dismiss</th>
                <th className="px-8 py-5 text-center">Status</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {announcements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-slate-300 italic text-sm">No announcements published yet.</td>
                </tr>
              ) : (
                announcements.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="max-w-xs">
                        <p className="font-bold text-slate-900 uppercase text-xs mb-1">{a.headline}</p>
                        <p className="text-[10px] text-slate-500 font-medium line-clamp-1">{a.content}</p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase ${
                        a.level === 'error' ? 'bg-red-100 text-red-600' : 
                        a.level === 'warning' ? 'bg-amber-100 text-amber-600' : 
                        a.level === 'success' ? 'bg-green-100 text-green-600' : 
                        'bg-blue-100 text-blue-600'
                      }`}>
                        {a.level}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[8px] font-black uppercase">
                        {a.audience}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{a.targetPages.join(', ')}</span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {a.pinToTop && <span className="text-blue-600 text-[8px] font-black uppercase">Pinned</span>}
                        {a.dismissible && <span className="text-slate-400 text-[8px] font-black uppercase">Dismissible</span>}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <button 
                        onClick={() => toggleStatus(a.id)}
                        className={`w-10 h-5 rounded-full relative transition-colors ${a.isActive ? 'bg-green-500' : 'bg-slate-200'}`}
                      >
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${a.isActive ? 'right-1' : 'left-1'}`} />
                      </button>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button onClick={() => deleteAnnouncement(a.id)} className="text-slate-300 hover:text-red-500 transition-colors">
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-4xl rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">New Notice Builder</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"><X size={20} /></button>
            </div>
            
            <div className="p-10 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Banner Headline *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Server Maintenance Scheduled"
                    value={formData.headline}
                    onChange={e => setFormData({...formData, headline: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Priority Category</label>
                  <select 
                    value={formData.level}
                    onChange={e => setFormData({...formData, level: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="info">Information (Blue)</option>
                    <option value="success">Success (Green)</option>
                    <option value="warning">Warning (Yellow)</option>
                    <option value="error">Critical (Red)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Message Content *</label>
                <textarea 
                  placeholder="Provide complete descriptive details regarding the notification banner..."
                  value={formData.content}
                  onChange={e => setFormData({...formData, content: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold h-32 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Audience</label>
                  <select 
                    value={formData.audience}
                    onChange={e => setFormData({...formData, audience: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none"
                  >
                    <option value="ALL">All Users (Students, Writers, Admins)</option>
                    <option value="CUSTOMERS">Students / Customers Only</option>
                    <option value="WRITERS">Writers Only</option>
                    <option value="COLLEGE_ADMINS">College Administrators Only</option>
                    <option value="DBA_ADMINS">DBA Administrators Only</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Display Start (Optional)</label>
                  <input 
                    type="date" 
                    onChange={e => setFormData({...formData, startDate: new Date(e.target.value).getTime()})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Display End (Optional)</label>
                  <input 
                    type="date" 
                    onChange={e => setFormData({...formData, expiryDate: new Date(e.target.value).getTime()})}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Pages / Views</label>
                  <div className="flex flex-wrap gap-2">
                    {['All Views', 'Landing', 'Dashboard_User', 'Order', 'Checkout'].map(page => (
                      <button 
                        key={page}
                        onClick={() => {
                          const val = page.toUpperCase().replace(' ', '_');
                          const current = formData.targetPages || [];
                          if (current.includes(val)) {
                            setFormData({...formData, targetPages: current.filter(p => p !== val)});
                          } else {
                            setFormData({...formData, targetPages: [...current, val]});
                          }
                        }}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                          formData.targetPages?.includes(page.toUpperCase().replace(' ', '_')) 
                            ? 'bg-blue-600 border-blue-600 text-white' 
                            : 'bg-white border-slate-200 text-slate-500 hover:border-blue-400'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-10">
                  <div className="flex items-start gap-3">
                    <input 
                      type="checkbox" 
                      id="pin" 
                      checked={formData.pinToTop}
                      onChange={e => setFormData({...formData, pinToTop: e.target.checked})}
                      className="mt-1 w-4 h-4 rounded text-blue-600" 
                    />
                    <div>
                      <label htmlFor="pin" className="text-xs font-bold text-slate-900 block">Pin to Top</label>
                      <p className="text-[9px] text-slate-400 font-medium leading-tight">Anchor this banner above all other notification prompts.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <input 
                      type="checkbox" 
                      id="dismiss" 
                      checked={formData.dismissible}
                      onChange={e => setFormData({...formData, dismissible: e.target.checked})}
                      className="mt-1 w-4 h-4 rounded text-blue-600" 
                    />
                    <div>
                      <label htmlFor="dismiss" className="text-xs font-bold text-slate-900 block">Dismissible</label>
                      <p className="text-[9px] text-slate-400 font-medium leading-tight">Allow users to dismiss the announcement banner manually.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-200 transition-all">Close</button>
              <button 
                onClick={handleCreate}
                disabled={!formData.headline || !formData.content}
                className="px-8 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Publish Notice Banner
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnouncementManager;
