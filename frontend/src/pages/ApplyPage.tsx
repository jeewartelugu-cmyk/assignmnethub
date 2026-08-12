import React, { useState, useEffect, useRef } from 'react';
import { Application, College } from '../../../shared/types';

interface ApplyScreenProps {
  onBack: () => void;
  colleges: College[];
  onSubmit: (app: Application) => void;
  onAddCollege?: (c: College) => void;
}

const ALL_SKILLS = [
  "Fast Typing", "English Grammar", "Academic Writing", "Research Skills",
  "Paraphrasing", "Proofreading", "Editing", "Formatting",
  "Citation Management", "Plagiarism Checking", "Microsoft Word",
  "Microsoft Excel", "Microsoft PowerPoint", "PDF Editing", "Data Entry",
  "Document Designing", "Report Writing", "Research Paper Writing",
  "Presentation Design", "Communication Skills", "Client Handling",
  "Time Management", "Critical Thinking", "AI Tool Usage", "Canva Designing",
  "Technical Writing", "Content Writing", "Other"
];

const ApplyScreen: React.FC<ApplyScreenProps> = ({ onBack, colleges: initialColleges, onSubmit, onAddCollege }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    dob: '',
    college: '',
    customCollege: '',
    handwritingSampleUrl: '',
    resumeUrl: ''
  });
  
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  
  // Search & Autocomplete States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<College[]>(initialColleges || []);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [collegeError, setCollegeError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live Search Effect
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(initialColleges || []);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/colleges/search?q=${encodeURIComponent(searchQuery)}`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setSearchResults(json.data);
        }
      } catch (err) {
        console.error("Failed to search colleges", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, initialColleges]);

  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, field: 'resumeUrl' | 'handwritingSampleUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, fileContent: reader.result })
        }).then(r => r.json());
        
        if (res.url) {
          setFormData(prev => ({ ...prev, [field]: res.url }));
        }
      } catch (err) {
        console.error("Upload failed", err);
        alert("File upload failed. Please try again.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCollegeError(null);
    
    if (!formData.handwritingSampleUrl) {
      alert("Handwriting sample URL is mandatory!");
      return;
    }

    let collegeName = formData.college;

    // Handle Custom College Creation
    if (formData.college === 'Other' && formData.customCollege) {
      collegeName = formData.customCollege.trim();
      const newCollege: Partial<College> = {
        name: collegeName,
        shortName: collegeName.substring(0, 3).toUpperCase(),
        status: 'active',
        isFrozen: false,
        isApproved: false
      };
      
      try {
        const res = await fetch('/api/colleges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newCollege)
        });

        const json = await res.json();

        if (!res.ok) {
          if (res.status === 409) {
            setCollegeError(json.message || "This college already exists. Please search and select it from the dropdown.");
            return;
          }
          throw new Error(json.message || "Failed to create custom college.");
        }

        if (onAddCollege && json.data) onAddCollege(json.data);
      } catch (err: any) {
        console.error("Failed to save custom college", err);
        setCollegeError(err.message || "Could not process custom college name.");
        return;
      }
    }

    if (!collegeName) {
      setCollegeError("Please select or enter a valid college name.");
      return;
    }

    try {
      const payload = {
        id: Math.random().toString(36).substring(2, 9),
        name: formData.name,
        contact: formData.phone,
        phone: formData.phone,
        email: formData.email,
        dob: formData.dob,
        college: collegeName,
        collegeName: collegeName,
        handwritingSampleUrl: formData.handwritingSampleUrl,
        resumeUrl: formData.resumeUrl,
        skills: selectedSkills,
        motivation: selectedSkills.join(", "),
        status: 'PENDING',
        timestamp: Date.now()
      };

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (!res.ok || json.success === false) {
        alert(json.message || json.error || "Failed to submit application.");
        return;
      }

      if (onSubmit) onSubmit(json.data || payload as Application);
      alert('Application submitted successfully!');
      onBack();
    } catch (err: any) {
      console.error("Submission error:", err);
      alert(err.message || "Could not submit application. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] font-sans">
      {/* Top Navigation */}
      <nav className="h-[60px] bg-[#121826] text-white flex items-center px-6 border-b border-[#1e293b] sticky top-0 z-50">
        <div className="flex items-center gap-3 w-full max-w-5xl mx-auto">
          <div className="bg-[#3b82f6] w-7 h-7 rounded flex items-center justify-center">
            <span className="font-bold text-xs leading-none">A</span>
          </div>
          <span className="text-[15px] font-bold tracking-tight">AssignServiceHub</span>
          
          <div className="w-1 h-1 bg-slate-600 rounded-full mx-2 hidden sm:block"></div>
          
          <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors text-[13px] flex items-center gap-1.5 hidden sm:flex">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
            Back to Home
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-6 py-12 pb-24">
        
        {/* Header Section */}
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-[12px] font-semibold">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13"/></svg>
            Writer Opportunity
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0f172a] tracking-tight">Apply as Writer</h1>
          <p className="text-[#64748b] text-[15px] max-w-lg mx-auto">
            Help students, write quality assignments, and earn.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-[20px] shadow-[0_2px_20px_-4px_rgba(0,0,0,0.05)] border border-slate-200">
          <form onSubmit={handleSubmit} className="p-8 sm:p-10 space-y-7">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  Full Legal Name *
                </label>
                <input required value={formData.name} onChange={e=>setFormData({...formData, name:e.target.value})} placeholder="Your full name" className="w-full border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-600 block">
                  Phone Number *
                </label>
                <input required value={formData.phone} onChange={e=>setFormData({...formData, phone:e.target.value})} placeholder="+91 98765 43210" className="w-full border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                  Gmail Address *
                </label>
                <input required type="email" value={formData.email} onChange={e=>setFormData({...formData, email:e.target.value})} placeholder="yourname@gmail.com" className="w-full border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  Date of Birth *
                </label>
                <input required type="date" value={formData.dob} onChange={e=>setFormData({...formData, dob:e.target.value})} className="w-full border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500" />
              </div>
            </div>

            {/* College Search Autocomplete Section */}
            <div className="space-y-1.5 relative" ref={dropdownRef}>
              <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                College / University *
              </label>
              
              <div className="relative">
                <input
                  type="text"
                  required={!formData.college}
                  value={formData.college === 'Other' ? 'Other (Enter Custom below)' : formData.college || searchQuery}
                  onChange={(e) => {
                    setFormData({ ...formData, college: '', customCollege: '' });
                    setSearchQuery(e.target.value);
                    setShowDropdown(true);
                    setCollegeError(null);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Type to search your college..."
                  className="w-full border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500 pr-10"
                />
                {isSearching && (
                  <div className="absolute right-3 top-3.5">
                    <svg className="animate-spin h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                )}
              </div>

              {/* Autocomplete Dropdown List */}
              {showDropdown && (
                <div className="absolute z-30 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                  {searchResults.length > 0 ? (
                    searchResults.map(c => (
                      <div
                        key={c.id}
                        onClick={() => {
                          setFormData({ ...formData, college: c.name });
                          setSearchQuery(c.name);
                          setShowDropdown(false);
                          setCollegeError(null);
                        }}
                        className="p-3 text-[14px] text-slate-800 hover:bg-blue-50 cursor-pointer border-b border-slate-100 flex items-center justify-between"
                      >
                        <span className="font-medium">{c.name}</span>
                        {c.shortName && <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded">{c.shortName}</span>}
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-[13px] text-slate-500 text-center">No colleges found</div>
                  )}

                  <div
                    onClick={() => {
                      setFormData({ ...formData, college: 'Other', customCollege: '' });
                      setShowDropdown(false);
                      setCollegeError(null);
                    }}
                    className="p-3 text-[14px] font-semibold text-blue-600 bg-blue-50/50 hover:bg-blue-100/60 cursor-pointer text-center border-t border-slate-200"
                  >
                    + Can't find yours? Add Custom College
                  </div>
                </div>
              )}

              {/* Error Message Display */}
              {collegeError && (
                <p className="text-xs text-red-600 font-semibold mt-1.5 animate-in fade-in">
                  ⚠️ {collegeError}
                </p>
              )}
            </div>

            {/* Custom College Input Field */}
            {formData.college === 'Other' && (
              <div className="space-y-1.5 animate-in slide-in-from-top-2 duration-200">
                <label className="text-[13px] font-semibold text-blue-600 block">
                  Enter Your College Name *
                </label>
                <input 
                  required 
                  value={formData.customCollege} 
                  onChange={e => {
                    setFormData({ ...formData, customCollege: e.target.value });
                    setCollegeError(null);
                  }} 
                  placeholder="Full name of your college" 
                  className="w-full border-2 border-blue-200 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-blue-400 focus:bg-blue-50/10" 
                />
              </div>
            )}

            {/* Resume Upload */}
            <div className="space-y-1.5">
              <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                Resume *
              </label>
              <div className="relative border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center gap-4 cursor-pointer">
                <input 
                  type="file" 
                  title="Resume" 
                  accept=".pdf,.doc,.docx" 
                  required 
                  onChange={(e) => handleFileChange(e, 'resumeUrl')}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-[0px]" 
                />
                <div className="w-8 h-8 rounded shrink-0 flex items-center justify-center border border-slate-300 bg-white">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-slate-700">{formData.resumeUrl ? '✓ Resume Uploaded' : 'Click to upload your resume'}</p>
                  <p className="text-[12px] text-slate-500">{formData.resumeUrl ? 'Click again to change' : 'PDF, DOC, or DOCX only'}</p>
                </div>
              </div>
            </div>

            {/* Handwriting Sample */}
            <div className="space-y-1.5">
              <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>
                Handwritten Notes Sample (Upload or URL) *
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input 
                  required 
                  value={formData.handwritingSampleUrl} 
                  onChange={e=>setFormData({...formData, handwritingSampleUrl:e.target.value})} 
                  placeholder="Paste URL (Google Drive/Dropbox)" 
                  className="flex-1 border border-slate-300 rounded-lg p-3 text-[14px] text-slate-900 focus:outline-none focus:border-slate-500" 
                />
                <div className="relative bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg p-3 flex items-center justify-center cursor-pointer min-w-[120px]">
                  <input 
                    type="file" 
                    onChange={(e) => handleFileChange(e, 'handwritingSampleUrl')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    accept="image/*,.pdf" 
                  />
                  <span className="text-xs font-bold text-slate-600">Upload File</span>
                </div>
              </div>
              <p className="text-[12px] text-slate-500 ml-1 mt-1">Upload a sample or share a link to your previous work.</p>
            </div>

            {/* Skills & Expertise */}
            <div className="space-y-3 pt-2">
              <label className="text-[13px] font-semibold text-slate-600 block flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z"/><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"/></svg>
                Skills & Expertise *
              </label>
              
              <div className="flex flex-wrap gap-2">
                {ALL_SKILLS.map(skill => {
                  const isSelected = selectedSkills.includes(skill);
                  return (
                    <button 
                      key={skill} 
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`text-[12px] px-3.5 py-1.5 border rounded-full transition-colors ${isSelected ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 p-4 border border-slate-300 rounded-lg min-h-[80px] bg-white">
                {selectedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map(s => (
                       <span key={s} className="bg-blue-100 text-blue-700 text-[12px] px-2 py-1 rounded-md font-semibold flex items-center gap-1">
                         {s}
                         <button type="button" onClick={() => toggleSkill(s)} className="hover:text-blue-900 shrink-0">
                           <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                         </button>
                       </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-[14px]">Selected skills will appear here. Use the tags above to choose your expertise.</p>
                )}
              </div>
            </div>

            <button type="submit" disabled={selectedSkills.length === 0} className="w-full py-4 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-lg font-bold text-[15px] transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shadow-[0_4px_14px_0_rgba(59,130,246,0.39)]">
              <svg className="w-5 h-5 -ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
              Submit Application
            </button>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center pb-8">
        <p className="text-[12px] font-semibold text-slate-400">© 2026 AssignServiceHub. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

export default ApplyScreen;