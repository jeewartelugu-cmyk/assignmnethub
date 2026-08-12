import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, UserRole, College, SystemSettings, CountdownOffer } from '../../../shared/types';
import { OTPVerification } from '../components/OTPVerification';

interface LandingPageProps {
  settings: SystemSettings;
  users: User[];
  colleges: College[];
  onJoinClick: () => void;
  onCustomerLogin: (user: User) => void;
  onAdminLogin: (user: User) => void;
  maintenanceMode?: boolean;
  onAddCollege?: (college: College) => void;
}

const LandingCountdownBanner: React.FC<{ offer: CountdownOffer }> = ({ offer }) => {
  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0 });

  React.useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const diff = offer.expiryDate - now;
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
  }, [offer.expiryDate]);

  return (
    <div className="rounded-3xl p-8 md:p-10 relative overflow-hidden text-left bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-xl animate-in fade-in duration-300">
      <div className="absolute top-0 right-0 p-8 opacity-10">
        <svg className="w-24 h-24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </div>
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="px-3 py-1 bg-white/20 text-white rounded-full text-[10px] font-black uppercase tracking-wider">Limited Time Offer</span>
          <h3 className="text-xl md:text-2xl font-extrabold tracking-tight leading-tight">{offer.headline}</h3>
          <p className="text-white/85 text-sm leading-relaxed">{offer.subtitle}</p>
        </div>
        
        <div className="flex flex-col md:items-end gap-3 shrink-0">
          <div className="text-[10px] font-black text-white/70 uppercase tracking-widest">Closing In</div>
          <div className="flex items-center gap-2">
            <div className="bg-black/25 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center min-w-[55px]">
              <div className="text-lg font-black">{timeLeft.h.toString().padStart(2, '0')}</div>
              <div className="text-[8px] font-bold uppercase opacity-60">Hrs</div>
            </div>
            <div className="bg-black/25 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center min-w-[55px]">
              <div className="text-lg font-black">{timeLeft.m.toString().padStart(2, '0')}</div>
              <div className="text-[8px] font-bold uppercase opacity-60">Mins</div>
            </div>
            <div className="bg-black/25 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center min-w-[55px]">
              <div className="text-lg font-black">{timeLeft.s.toString().padStart(2, '0')}</div>
              <div className="text-[8px] font-bold uppercase opacity-60">Secs</div>
            </div>
          </div>
          <div className="bg-white text-red-600 font-extrabold text-[11px] uppercase tracking-wide px-4 py-2 rounded-xl shadow mt-1">
            {offer.discountCallout}
          </div>
        </div>
      </div>
    </div>
  );
};

const LandingPage: React.FC<LandingPageProps> = ({ 
  settings, users, colleges, onJoinClick, onCustomerLogin, onAdminLogin, maintenanceMode, onAddCollege 
}) => {
  const [activeCoupons, setActiveCoupons] = useState<any[]>([]);
  const [customerMode, setCustomerMode] = useState<'SIGN_IN' | 'CREATE'>('SIGN_IN');
  const [registrationStep, setRegistrationStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [otp, setOtp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');
  const [customerConfirmPassword, setCustomerConfirmPassword] = useState('');

  React.useEffect(() => {
    fetch('/api/campaigns')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const now = Date.now();
          setActiveCoupons(data.filter(c => c.isActive && (!c.expiryDate || c.expiryDate > now)));
        }
      })
      .catch(() => null);
  }, []);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCollege, setCustomerCollege] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [otherCollegeName, setOtherCollegeName] = useState('');
  const [customerError, setCustomerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [orderQueryId, setOrderQueryId] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [tempAdminUser, setTempAdminUser] = useState<User | null>(null);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');

  const navigate = useNavigate();

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    setIsLoading(true);

    if (customerMode === 'SIGN_IN') {
        try {
            const response = await fetch('/api/login/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: customerEmail, password: customerPassword, rememberMe })
            });
            const data = await response.json();
            if (response.ok) {
                if (data.accessToken) {
                    localStorage.setItem('token', data.accessToken);
                }
                onCustomerLogin(data.user);
            } else {
                setCustomerError(data.error || 'Login failed.');
            }
        } catch (err) {
            setCustomerError('Login failed.');
        } finally {
            setIsLoading(false);
        }
    } else {
        // CREATE ACCOUNT
        if (registrationStep === 'DETAILS') {
            if (customerPassword !== customerConfirmPassword) {
                setCustomerError('Passwords do not match.');
                setIsLoading(false);
                return;
            }

            try {
                const response = await fetch('/api/login/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: customerName, email: customerEmail, password: customerPassword, mobile: customerPhone, collegeId: customerCollege })
                });
                if (response.ok) {
                    setRegistrationStep('OTP');
                    setCustomerError('');
                } else {
                    const data = await response.json();
                    setCustomerError(data.error || 'Registration failed.');
                }
            } catch (err) {
                setCustomerError('Registration failed.');
            } finally {
                setIsLoading(false);
            }
        }
    }
  };

  const handleVerifyOTP = async (otpValue: string) => {
    setIsLoading(true);
    setCustomerError('');
    try {
        const response = await fetch('/api/login/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: customerEmail, otp: otpValue })
        });
        if (response.ok) {
            setCustomerMode('SIGN_IN');
            setRegistrationStep('DETAILS');
            setCustomerError('Account verified. Please sign in.');
        } else {
            const data = await response.json();
            setCustomerError(data.error || 'Verification failed.');
        }
    } catch (err) {
        setCustomerError('Verification failed.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    setCustomerError('');
    try {
      const response = await fetch('/api/login/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: customerEmail })
      });
      if (response.ok) {
          setCustomerError('OTP resent successfully.');
      } else {
          const data = await response.json();
          setCustomerError(data.error || 'Failed to resend OTP.');
      }
    } catch (err) {
      setCustomerError('Failed to resend OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/login/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: adminEmail, password: adminPassword })
      });
      const data = await response.json();
      
      if (response.ok) {
        const admin = data.user;
        if (admin.role === UserRole.CUSTOMER) {
          setAdminError('Unauthorized access');
          return;
        }
        
        if (admin.isFirstLogin || admin.mustChangePassword) {
          setTempAdminUser(admin);
        } else {
          onAdminLogin(admin);
        }
      } else {
        setAdminError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setAdminError('Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPassword.length < 6) {
      setAdminError('Password must be at least 6 characters.');
      return;
    }
    if (newAdminPassword !== confirmAdminPassword) {
      setAdminError('Passwords do not match.');
      return;
    }
    if (tempAdminUser) {
      const updatedAdmin = { ...tempAdminUser, password: newAdminPassword, isFirstLogin: false, mustChangePassword: false };
      
      try {
        await fetch(`/api/users/${updatedAdmin.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedAdmin)
        });
        setTempAdminUser(null);
        onAdminLogin(updatedAdmin);
      } catch (e) {
        setAdminError('Failed to update password');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] font-sans selection:bg-blue-100 selection:text-blue-900">
      <div className="bg-[#121826] text-white overflow-hidden relative">
        <nav className="min-h-[6rem] flex flex-wrap gap-4 items-center justify-between px-6 md:px-20 py-4">
          <div className="flex items-center gap-3">
            {settings?.general?.logoUrl ? (
               <img src={settings.general.logoUrl} alt="Logo" className="h-9 object-contain rounded" />
            ) : (
               <div className="bg-[#3b82f6] w-9 h-9 rounded text-white flex items-center justify-center shrink-0">
                 <span className="font-bold text-sm leading-none">A</span>
               </div>
            )}
            <span className="text-lg md:text-xl font-bold tracking-tight">{settings?.general?.websiteName || 'AssignServiceHub'}</span>
          </div>
          <div className="flex justify-end w-full sm:w-auto">
             <button onClick={onJoinClick} className="py-2.5 px-6 font-semibold text-sm transition-all rounded bg-[#3b82f6] hover:bg-blue-600 shadow-[0_4px_14px_0_rgba(59,130,246,0.39)] whitespace-nowrap">
               Join as Writer
             </button>
          </div>
        </nav>

        <main className="max-w-[76rem] mx-auto px-6 pt-16 pb-32 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left Copy */}
            <div className="space-y-6">
              <h1 className="text-4xl md:text-[54px] lg:text-[60px] font-bold tracking-tight leading-[1.1]">
                Academic Assignment <br />
                <span className="text-[#60a5fa]">Management Platform</span>
              </h1>
              <p className="text-[17px] text-[#94a3b8] font-medium leading-relaxed">
                Written by Experts, Trusted by Students
              </p>
              <div className="pt-6">
                {/* Free spacer instead of track button */}
              </div>
            </div>

            {/* Right Auth Box */}
            <div className="bg-[#1c2438]/60 rounded-[20px] border border-white/5 p-8 relative w-full xl:max-w-[460px] mx-auto ml-auto">
              <div className="flex bg-[#121826]/40 rounded-lg border border-white/10 overflow-hidden mb-6">
                 <button 
                  onClick={() => { setCustomerMode('SIGN_IN'); setCustomerError(''); }}
                  className={`flex-1 py-3 text-[13px] font-bold transition-colors ${customerMode === 'SIGN_IN' ? 'bg-[#3b82f6] text-white' : 'text-slate-400 hover:text-white'}`}>
                   Sign In
                 </button>
                 <button 
                  onClick={() => { setCustomerMode('CREATE'); setCustomerError(''); }}
                  className={`flex-1 py-3 text-[13px] font-bold transition-colors ${customerMode === 'CREATE' ? 'bg-[#3b82f6] text-white' : 'text-slate-400 hover:text-white'}`}>
                   Create Account
                 </button>
              </div>

              <form onSubmit={handleCustomerSubmit} className="space-y-5">
                {customerMode === 'CREATE' && registrationStep === 'DETAILS' && (
                  <>
                    <div className="space-y-1.5">
                      <input type="text" required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Full Name" className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] placeholder-slate-400" />
                    </div>
                    <div className="space-y-1.5">
                      <input type="tel" required value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="Phone Number" className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] placeholder-slate-400" />
                    </div>
                    <div className="space-y-1.5">
                      <select required value={customerCollege} onChange={e => setCustomerCollege(e.target.value)} className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6]">
                        <option value="" className="text-slate-400">Select College</option>
                        {colleges.filter(c => c.status === 'active' && !c.isFrozen).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        <option value="OTHER" className="text-blue-400 font-semibold">Other College</option>
                      </select>
                    </div>
                  </>
                )}
                
                {customerMode === 'CREATE' && registrationStep === 'OTP' && (
                  <OTPVerification 
                    identifier={customerEmail}
                    onVerify={handleVerifyOTP}
                    onResend={handleResendOTP}
                  />
                )}
                
                {!(customerMode === 'CREATE' && registrationStep === 'OTP') && (
                  <div className="space-y-2 relative">
                    <label className="text-[11px] font-bold text-slate-300 ml-1 block">Email Address</label>
                    <input type="email" required value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} placeholder="student@college.edu" className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] placeholder-slate-400" />
                  </div>
                )}
                
                {!(customerMode === 'CREATE' && registrationStep === 'OTP') && (
                    <div className="space-y-2 relative">
                        <label className="text-[11px] font-bold text-slate-300 ml-1 block">Password</label>
                        <div className="relative">
                            <input type={showPass ? "text" : "password"} required value={customerPassword} onChange={e => setCustomerPassword(e.target.value)} placeholder="••••••••" className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] placeholder-slate-400 pr-10" />
                            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                                {showPass ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>
                )}

                {customerMode === 'CREATE' && registrationStep === 'DETAILS' && (
                  <div className="space-y-2 relative">
                      <label className="text-[11px] font-bold text-slate-300 ml-1 block">Confirm Password</label>
                      <div className="relative">
                          <input type={showConfirmPass ? "text" : "password"} required value={customerConfirmPassword} onChange={e => setCustomerConfirmPassword(e.target.value)} placeholder="••••••••" className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] placeholder-slate-400 pr-10" />
                          <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                            {showConfirmPass ? "Hide" : "Show"}
                          </button>
                      </div>
                  </div>
                )}

                {customerMode === 'SIGN_IN' && (
                    <div className="flex items-center justify-between text-xs text-slate-400">
                        <label className="flex items-center gap-2">
                            <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                            Remember Me
                        </label>
                        <button type="button" onClick={() => navigate('/forgot-password')} className="hover:underline">Forgot Password?</button>
                    </div>
                )}

                {customerError && (
                  <p className="text-sm font-medium text-red-400 text-center">{customerError}</p>
                )}

                {!(customerMode === 'CREATE' && registrationStep === 'OTP') && (
                    <button type="submit" disabled={isLoading} className="w-full py-3.5 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-lg font-bold text-[15px] transition-colors flex items-center justify-center gap-2 mt-2">
                    {isLoading ? 'Processing...' : customerMode === 'SIGN_IN' ? 'Sign In' : (registrationStep === 'DETAILS' ? 'Get OTP' : 'Create Account')}
                    {!isLoading && <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>}
                    </button>
                )}
              </form>

              <div className="mt-8 text-center pb-2">
                <p className="text-[12px] font-medium text-[#64748b]">Secure • No password required for students</p>
              </div>
            </div>
          </div>
        </main>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-24 space-y-32">
        {/* Announcements & Offers Section */}
        <section className="space-y-8 text-center max-w-4xl mx-auto">
          {/* 1. Active Announcement Banners */}
          {settings?.announcements && settings.announcements.filter(a => a.isActive && (a.audience === 'ALL' || a.audience === 'CUSTOMERS')).map(a => {
            let levelColor = 'bg-blue-50 border-blue-200 text-blue-900';
            if (a.level === 'warning') levelColor = 'bg-amber-50 border-amber-200 text-amber-900';
            if (a.level === 'error') levelColor = 'bg-red-50 border-red-200 text-red-900';
            if (a.level === 'success') levelColor = 'bg-emerald-50 border-emerald-200 text-emerald-900';
            return (
              <div key={a.id} className={`p-6 rounded-2xl border ${levelColor} shadow-sm text-left flex items-start gap-4 transition-all duration-300`}>
                <span className="text-xl">📢</span>
                <div>
                  <h4 className="font-extrabold text-sm uppercase tracking-wider">{a.headline}</h4>
                  <p className="text-xs mt-1.5 opacity-90 leading-relaxed font-medium">{a.content}</p>
                </div>
              </div>
            );
          })}

          {/* 2. Active Countdown Offers */}
          {settings?.countdownOffers && settings.countdownOffers.filter(o => o.isActive && o.expiryDate > Date.now()).map(o => (
            <LandingCountdownBanner key={o.id} offer={o} />
          ))}

          {/* 3. Coupon Offers & Active Promotions */}
          {activeCoupons.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              {activeCoupons.map(coupon => (
                <div key={coupon.id} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm text-left hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="px-3.5 py-1 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-wider">
                        {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}% Off` : `Flat $${coupon.discountValue} Off`}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        Min. Order: ${coupon.minimumOrderAmount}
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900">{coupon.title || 'Special Promotion'}</h4>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">{coupon.description || 'Use coupon code during order checkout for instant discounts.'}</p>
                  </div>
                  
                  <div className="mt-5 pt-4 border-t border-slate-50 flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400">Code:</span>
                    <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-mono text-xs font-bold tracking-wider">
                      {coupon.couponCode}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {(!settings?.announcements?.some(a => a.isActive) && 
            !settings?.countdownOffers?.some(o => o.isActive && o.expiryDate > Date.now()) && 
            activeCoupons.length === 0) && (
              <div className="py-8 text-center text-slate-400 text-xs font-bold tracking-wide">
                No active announcements or promotional campaigns running at the moment.
              </div>
          )}
        </section>

        {/* DBA Section */}
        <section className="bg-white rounded-xl shadow-[0_2px_20px_-4px_rgba(0,0,0,0.05),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-200 p-10 max-w-5xl mx-auto">
           <div className="flex items-center gap-4 mb-7">
             <div className="w-10 h-10 bg-[#0f172a] rounded-[10px] flex items-center justify-center text-white shrink-0 shadow-sm">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
             </div>
             <div>
               <h3 className="text-[17px] font-bold text-slate-900 leading-snug">Staff Access</h3>
               <p className="text-[13px] text-slate-500 font-medium">Restricted to authorized staff only</p>
             </div>
           </div>

           {tempAdminUser ? (
             <form onSubmit={handleForceChange} className="space-y-4 animate-in fade-in zoom-in-95 duration-300">
               <div className="p-4 bg-amber-50 text-amber-800 text-[14px] font-bold rounded-lg mb-4">
                 Security Update Required: Please change your temporary DOB password.
               </div>
               <div className="space-y-1.5">
                 <label className="text-[13px] font-semibold text-slate-700 ml-1">New Password</label>
                 <input type="password" required value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3.5 text-slate-900 text-[15px] focus:outline-none focus:border-slate-500" placeholder="Min 6 characters" />
               </div>
               <div className="space-y-1.5">
                 <label className="text-[13px] font-semibold text-slate-700 ml-1">Confirm Password</label>
                 <input type="password" required value={confirmAdminPassword} onChange={(e) => setConfirmAdminPassword(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3.5 text-slate-900 text-[15px] focus:outline-none focus:border-slate-500" placeholder="Repeat new password" />
               </div>
               {adminError && <p className="text-[14px] font-medium text-red-500">{adminError}</p>}
               <button type="submit" className="w-full py-3.5 bg-[#0f172a] hover:bg-slate-800 text-white rounded-lg font-bold text-[15px] transition-colors flex items-center justify-center gap-2 mt-2">
                 Update Password & Sign In <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
               </button>
             </form>
           ) : (
             <form onSubmit={handleAdminSubmit} className="space-y-5">
               <div className="space-y-1.5">
                 <label className="text-[13px] font-semibold text-slate-600 block ml-1">Staff Email</label>
                 <input type="email" required value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="Enter Staff Email" className="w-full border border-slate-300 rounded-lg p-3.5 text-slate-900 text-[15px] focus:outline-none focus:border-slate-500" />
               </div>
               <div className="space-y-1.5">
                 <label className="text-[13px] font-semibold text-slate-600 block ml-1">Password</label>
                 <div className="relative flex items-center">
                   <input type="password" required value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="••••••••" className="w-full border border-slate-300 rounded-lg p-3.5 text-slate-900 text-[15px] focus:outline-none focus:border-slate-500 pr-10" />
                   <button type="button" className="absolute right-4 text-slate-400">
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.478 0-8.268-2.943-9.542 7-4.478 0-8.268-2.943-9.542-7z"/></svg>
                   </button>
                 </div>
               </div>
               
               {adminError && <p className="text-[14px] font-medium text-red-500 text-center">{adminError}</p>}

               <button type="submit" className="w-full py-4 bg-[#0f172a] hover:bg-slate-800 text-white rounded-[10px] font-bold text-[15px] transition-colors flex items-center justify-center gap-2 mt-6">
                 <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                 <span>Staff Sign In</span>
                 <svg className="w-4 h-4 ml-1 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
               </button>

               <div className="pt-2 text-center space-y-3.5">
                 <p className="text-[12px] font-semibold text-slate-400">Database Administrator (DBA)</p>
                 <div className="bg-[#fffbeb] rounded-[8px] py-2.5 px-4 border border-[#fef3c7] flex items-center justify-center gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] text-center max-w-full">
                   <span className="text-[#f59e0b] text-[15px]">💡</span> <span className="text-[12px] text-[#92400e] font-semibold">For Newly Approved Staff, password is your DOB (DDMMYYYY)</span>
                 </div>
               </div>
             </form>
           )}
        </section>
      </main>

      <footer className="py-20 bg-[#f0f4f8] text-center border-t border-slate-200">
        <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.2em]">
          {settings?.branding?.footerText || '© 2024 AssignServiceHub • Premium Infrastructure'}
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
