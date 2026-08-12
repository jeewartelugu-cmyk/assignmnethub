import React, { useState, useEffect, useMemo } from 'react';
import { User, Order, College, AssignmentPricing, OrderStatus, Application, SystemSettings, Coupon } from '../../../../shared/types';
import API from '../../services/api';
import { OrderChatView } from '../../components/chat/OrderChatView';

interface UserDashboardProps {
  user: User;
  orders: Order[];
  colleges: College[];
  pricing: AssignmentPricing;
  upiId: string;
  qrCode: string;
  onOrderPlaced: (order: Order) => void;
  onApply: (app: Application) => void;
  onDeleteOrder?: (id: string) => void;
  view: 'ORDER' | 'APPLY' | 'HISTORY' | 'CHECKOUT' | 'DASHBOARD_USER' | 'TRACKING' | 'PROFILE_USER' | 'SUPPORT' | 'SETTINGS_USER' | 'MESSAGES' | string;
  setView: (v: any) => void;
  settings: SystemSettings;
  addOrderMessage: (orderId: string, text: string, sender: User) => void;
  onAddCollege?: (c: College) => void;
  refreshState?: () => Promise<void>;
}

const UserDashboard: React.FC<UserDashboardProps> = ({ user, orders, colleges, pricing, upiId, qrCode, onOrderPlaced, onApply, onDeleteOrder, view, setView, settings, addOrderMessage, onAddCollege, refreshState }) => {
  const [showToast, setShowToast] = useState(false);
  const triggerToast = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const [formData, setFormData] = useState({
    fullName: user.name || '',
    email: user.email || '',
    phone: '',
    college: '',
    customCollege: '',
    subject: '',
    assignmentType: 'Soft Copy',
    customService: '',
    deadline: '',
    description: '',
    files: [] as string[],
    isUrgent: false,
    pageCount: 1,
    needHardCopy: false,
    hardCopyPages: 1,
    needMaterial: false,
    couponCode: ''
  });

  useEffect(() => {
    if (user.id !== 'guest') {
      setFormData(prev => ({ ...prev, fullName: user.name || '', email: user.email || '' }));
    }
  }, [user]);

  const [appData, setAppData] = useState({
    name: '',
    email: '',
    contact: '',
    college: '',
    motivation: '',
    handwritingSampleUrl: '',
    dob: ''
  });

  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    const fetchMyOrders = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers: any = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const uId = user?._id || user?.id;
        if (uId) headers['x-user-id'] = uId;
        if (user?.email) headers['x-user-email'] = user.email;
        if (user?.role) headers['x-user-role'] = user.role;

        const res = await fetch('/api/orders/my-orders', {
          headers,
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setMyOrders(data.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
            return;
          }
        }
        // Fallback filtering from global orders prop or localStorage
        if (orders && orders.length > 0) {
          const filtered = orders.filter(o => 
            o.userId === uId || (user?.userId && o.userId === user.userId)
          );
          setMyOrders(filtered.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
        } else {
          const storedOrders = localStorage.getItem('all_orders');
          if (storedOrders) {
            try {
              const parsed = JSON.parse(storedOrders);
              const filtered = parsed.filter((o: any) => 
                o.userId === uId || (user?.userId && o.userId === user.userId)
              );
              setMyOrders(filtered.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
            } catch (e) {
              setMyOrders([]);
            }
          } else {
            setMyOrders([]);
          }
        }
      } catch (e) {
        console.error(e);
        if (orders && orders.length > 0) {
          const filtered = orders.filter(o => 
            o.userId === user?.id || 
            (user?.userId && o.userId === user.userId) || 
            (user?.email && o.userEmail?.toLowerCase() === user.email.toLowerCase())
          );
          setMyOrders(filtered.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
        } else {
          setMyOrders([]);
        }
      }
    };
    if (user && user.id !== 'guest') {
      fetchMyOrders();
    }
  }, [user, orders, view]);

  useEffect(() => {
    console.log("STATE UPDATED", myOrders);
  }, [myOrders]);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');

  const [isCheckout, setIsCheckout] = useState(false);
  const [checkoutView, setCheckoutView] = useState<'PAY' | 'PROOF'>('PAY');
  const [checkoutTab, setCheckoutTab] = useState<'SCANNER' | 'UPI'>('SCANNER');
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const [txTab, setTxTab] = useState<'tab-qr' | 'tab-upi'>('tab-qr');
  const [timerDuration, setTimerDuration] = useState<number>(180);

  useEffect(() => {
    if (!isCheckout) {
      setTimerDuration(180);
      return;
    }
    const timerInterval = setInterval(() => {
      setTimerDuration(prev => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          alert('Transaction time expired! Please try again.');
          setIsCheckout(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerInterval);
  }, [isCheckout]);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Technical Issue');
  const [ticketDescription, setTicketDescription] = useState('');

  const [tickets, setTickets] = useState<any[]>([]); // Added if needed later
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    if (view === 'ORDER' && refreshState) {
      refreshState().catch(console.error);
    }
  }, [view, refreshState]);

  useEffect(() => {
    API.get('/api/campaigns')
      .then(data => {
        if (Array.isArray(data)) {
          setCoupons(data);
        }
      })
      .catch(console.error);
  }, []);

  const handleSupportTicket = async () => {
    if(!ticketSubject || !ticketDescription) {
       alert("Please fill in subject and description");
       return;
    }
    const newTicket = { id: Math.random().toString(36).substr(2, 9), userId: user.id, userName: user.name, userEmail: user.email, subject: ticketSubject, category: ticketCategory, description: ticketDescription, status: 'OPEN', timestamp: Date.now() };
    try {
      await fetch('/api/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newTicket) });
      alert("Ticket submitted successfully!");
      setTicketSubject('');
      setTicketDescription('');
    } catch(e) {
      alert("Error submitting ticket.");
    }
  };

  const calculatePricingDetails = () => {
    const engine = settings.pricingEngine;
    if (!engine) return null;

    const selectedService = engine.services.find(s => s.name === formData.assignmentType) || engine.services[0];
    
    // Paper Cost: (Paper Price * Pages) if enabled AND needHardCopy is selected
    const paperCharge = (selectedService.paperPricingEnabled && formData.needHardCopy)
      ? (selectedService.paperPricePerPage * Math.max(1, formData.hardCopyPages || 1))
      : 0;
      
    // Material Cost: Fixed amount if enabled AND needMaterial is selected
    const materialCost = (selectedService.materialCostEnabled && formData.needMaterial)
      ? selectedService.materialCost
      : 0;

    // Urgency Charge: Fixed amount if enabled and checked
    const urgencyCharge = (formData.isUrgent && selectedService.urgencyChargeEnabled)
      ? selectedService.urgencyCharge
      : 0;
    
    const subtotal = selectedService.price + paperCharge + materialCost + urgencyCharge;

    // Find applied coupon
    const appliedCoupon = coupons.find(c => c.couponCode === formData.couponCode && c.isActive);
    let couponDiscount = 0;

    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'PERCENTAGE') {
        couponDiscount = (subtotal * appliedCoupon.discountValue) / 100;
        if (appliedCoupon.maximumDiscount) couponDiscount = Math.min(couponDiscount, appliedCoupon.maximumDiscount);
      } else {
        couponDiscount = appliedCoupon.discountValue;
      }
    }
    
    const finalTotal = Math.max(0, subtotal - couponDiscount);
                
    return {
      serviceId: selectedService.id,
      serviceLabel: selectedService.name,
      priceType: selectedService.priceType,
      basePrice: selectedService.price,
      pageCount: formData.hardCopyPages,
      paperCost: paperCharge,
      paperCharge,
      paperPricePerPage: selectedService.paperPricePerPage,
      materialCost,
      materialName: selectedService.materialName,
      urgencyCharge,
      couponDiscount,
      finalTotal
    };
  };

  const pricingSnapshot = useMemo(() => calculatePricingDetails(), [formData, settings.pricingEngine, coupons]);
  
  const selectedService = useMemo(() => {
      const engine = settings.pricingEngine;
      if (!engine) return null;
      return engine.services.find(s => s.name === formData.assignmentType) || engine.services[0];
  }, [formData.assignmentType, settings.pricingEngine]);

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user.id === 'guest') {
      alert("Please login to place an order.");
      return;
    }
    if (!settings?.general?.allowNewOrders) {
      alert("System Order Reception is currently paused.");
      return;
    }
    
    if (!formData.description.trim()) {
      alert("Please describe your service requirement.");
      return;
    }

    const orderSubmitAction = async () => {
      let finalCollegeId = user.collegeId;
      let finalCollegeName = colleges.find(c => c.id === user.collegeId)?.name || 'N/A';

      if (formData.college === 'CUSTOM' && formData.customCollege) {
        const newCollege: College = {
          id: Math.random().toString(36).substr(2, 9),
          name: formData.customCollege,
          shortName: formData.customCollege.substring(0, 3).toUpperCase(),
          status: 'active',
          isFrozen: false,
          isApproved: false
        };
        try {
           await fetch('/api/colleges', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newCollege) });
           if (onAddCollege) onAddCollege(newCollege);
           finalCollegeId = newCollege.id;
           finalCollegeName = newCollege.name;
        } catch(e) { console.error(e); }
      }

      const selectedCollege = colleges.find(c => c.id === finalCollegeId);
      if (selectedCollege?.isFrozen) {
        alert("This college is currently frozen and not accepting new orders.");
        return;
      }

      const prefix = selectedCollege?.shortName || 'ORD';
      const existingOrdersCount = orders.filter(o => o.collegeId === finalCollegeId).length + 1;
      const newId = `${prefix}${existingOrdersCount.toString().padStart(3, '0')}`;
      const uId = user._id || user.id;
      const order: Order = {
        id: newId,
        userId: uId,
        userName: user.name,
        userEmail: user.email,
        userPhone: formData.phone,
        collegeId: finalCollegeId || 'PENDING',
        collegeName: finalCollegeName,
        subject: formData.subject,
        assignmentType: formData.assignmentType === 'Other' ? formData.customService : formData.assignmentType,
        deadline: formData.deadline,
        description: formData.description,
        files: formData.files,
        amount: pricingSnapshot?.finalTotal || 0,
        status: settings?.orderControl?.defaultStatus || OrderStatus.PENDING_PAYMENT,
        createdAt: Date.now(),
        isUrgent: formData.isUrgent,
        pricingSnapshot: pricingSnapshot || undefined,
        couponCode: formData.couponCode || undefined,
        discountAmount: pricingSnapshot?.couponDiscount || 0,
        // Pricing Breakdown
        needHardCopy: formData.needHardCopy,
        hardCopyPages: formData.hardCopyPages,
        paperPricePerPage: selectedService.paperPricePerPage,
        paperCharge: pricingSnapshot?.paperCharge,
        needMaterial: formData.needMaterial,
        materialName: selectedService.materialName,
        materialCost: pricingSnapshot?.materialCost,
        urgencyCharge: pricingSnapshot?.urgencyCharge,
        finalDueAmount: pricingSnapshot?.finalTotal,
        timeline: [{
          status: settings?.orderControl?.defaultStatus || OrderStatus.PENDING_PAYMENT,
          updatedBy: user.name,
          updatedById: user.id,
          timestamp: Date.now(),
          remarks: 'Order submitted by customer'
        }]
      };
      
      setCurrentOrder(order);
      if (!settings?.orderControl?.requirePaymentBeforeSubmission) {
        onOrderPlaced(order);
      }
      setIsCheckout(true);
    };

    orderSubmitAction();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files) as File[];
    for (const file of fileList) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileName: file.name, fileContent: reader.result })
          }).then(r => r.json());
          
          if (res.url) {
            setFormData(prev => ({ ...prev, files: [...prev.files, res.url] }));
          }
        } catch (err) {
          console.error("Upload failed", err);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      ...appData,
      id: Math.random().toString(36).substr(2, 9),
      status: 'PENDING',
      timestamp: Date.now()
    } as Application);
    alert("Application submitted successfully.");
    setView('ORDER');
  };

  if (user.id === 'guest' && view === 'ORDER') {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center space-y-6">
        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
          <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
        </div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Login Required</h2>
        <p className="text-slate-500 max-w-md mx-auto">To place an order and track your assignments, please sign in to your account or create a new one.</p>
        <button onClick={() => window.dispatchEvent(new CustomEvent('open-login'))} className="btn-primary px-12 py-4">Sign In to Continue</button>
      </div>
    );
  }

  if (isCheckout && currentOrder) {
    const o = currentOrder;
    const orderRef = o.id.startsWith('ORD') ? o.id : `ORD-${o.id}`;
    const amountStr = Number(o.amount || 0).toFixed(2);
    const upiIdVal = settings?.payment?.upiId || '9493442754@fam';
    const accountNameVal = settings?.payment?.accountHolder || 'AssignServiceHub';
    const defaultDynamicQr = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`upi://pay?pa=${upiIdVal}&pn=${encodeURIComponent(accountNameVal)}&am=${amountStr}&cu=INR`)}`;
    const qrCodeUrlVal = (settings?.payment?.qrCodeUrl && !settings.payment.qrCodeUrl.includes('imgbb'))
      ? settings.payment.qrCodeUrl
      : defaultDynamicQr;

    const formattedMinutes = Math.floor(timerDuration / 60).toString().padStart(2, '0');
    const formattedSeconds = (timerDuration % 60).toString().padStart(2, '0');

    const handleCopyUpi = () => {
      navigator.clipboard.writeText(upiIdVal);
      alert('UPI ID copied to clipboard!');
    };

    const handleOrderFinish = (e: React.FormEvent) => {
      e.preventDefault();
      if (settings?.orderControl?.requirePaymentBeforeSubmission && currentOrder) {
        onOrderPlaced(currentOrder);
      }
      setIsCheckout(false);
      setCheckoutView('PAY');
      setView('HISTORY');
      alert('Order payment submitted! Redirecting to confirmation page...');
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
        <style>{`
          .tx-container {
            background: #ffffff !important;
            border-radius: 16px;
            border: 1px solid #cbd5e1;
            box-shadow: 0 20px 30px rgba(15, 23, 42, 0.08);
            width: 100%;
            max-width: 760px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            position: relative;
          }
          .tx-header {
            background: #0f766e !important;
            color: #ffffff;
            padding: 16px 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
          }
          .tx-header-info h3 {
            font-size: 1.1rem;
            font-weight: 800;
            letter-spacing: 0.03em;
            margin: 0;
            color: #ffffff !important;
          }
          .tx-header-info p {
            font-size: 0.8rem;
            opacity: 0.85;
            margin: 0;
            color: #ffffff !important;
          }
          .timer-badge {
            background: rgba(255, 255, 255, 0.15);
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 6px 14px;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 6px;
            color: #ffffff !important;
          }
          .amount-bar {
            background: #f0fdf4;
            border-bottom: 2px solid #ccfbf1;
            padding: 12px 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .amount-title {
            font-size: 0.8rem;
            font-weight: 700;
            color: #0f766e;
            text-transform: uppercase;
          }
          .amount-value {
            font-size: 1.25rem;
            font-weight: 900;
            color: #0d9488;
          }
          .tx-body {
            display: flex;
            flex-direction: row;
            min-height: 300px;
            width: 100%;
          }
          .tx-nav {
            width: 180px;
            flex-shrink: 0;
            background: #f8fafc;
            border-right: 2px solid #e2e8f0;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 8px;
          }
          .tx-nav-btn {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px;
            border-radius: 10px;
            background: transparent;
            border: 2px solid transparent;
            color: #475569;
            font-size: 0.875rem;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s ease;
            text-align: left;
          }
          .tx-nav-btn:hover {
            background-color: #f1f5f9;
            color: #0d9488;
          }
          .tx-nav-btn.active {
            background-color: #ccfbf1 !important;
            color: #0f766e !important;
            border-color: #0d9488 !important;
          }
          .tx-content {
            flex: 1;
            min-width: 0;
            padding: 24px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          }
          .tx-tab {
            display: none;
            width: 100%;
            text-align: center;
          }
          .tx-tab.active {
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .qr-card {
            background: #ffffff;
            border: 2px dashed #0d9488;
            border-radius: 12px;
            padding: 12px;
            box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
            margin-bottom: 12px;
            display: inline-block;
          }
          .qr-card img {
            width: 150px;
            height: 150px;
            display: block;
            max-width: 100%;
          }
          .upi-box {
            background: #f8fafc;
            border: 2px solid #94a3b8;
            border-radius: 10px;
            padding: 16px;
            width: 100%;
            max-width: 340px;
            text-align: left;
            margin-bottom: 12px;
          }
          .upi-label {
            font-size: 0.75rem;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
          }
          .upi-field {
            display: flex;
            gap: 6px;
            margin-top: 4px;
            margin-bottom: 12px;
          }
          .upi-field input {
            flex: 1;
            min-width: 0;
            padding: 8px 10px;
            font-size: 0.9rem;
            font-weight: 700;
            color: #0f172a;
            background: #ffffff;
            border: 1.5px solid #0d9488;
            border-radius: 6px;
            outline: none;
          }
          .copy-btn {
            background: #0d9488;
            color: #ffffff;
            border: none;
            padding: 0 14px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 0.8rem;
            cursor: pointer;
            flex-shrink: 0;
          }
          .copy-btn:hover {
            background: #0f766e;
          }
          .sub-note {
            font-size: 0.8rem;
            color: #64748b;
          }
          .tx-footer {
            background: #f8fafc;
            border-top: 2px solid #e2e8f0;
            padding: 18px 24px;
          }
          .footer-label {
            font-size: 0.75rem;
            font-weight: 800;
            color: #334155;
            text-transform: uppercase;
            margin-bottom: 8px;
          }
          .upload-group {
            display: flex;
            gap: 10px;
            width: 100%;
          }
          .upload-group input[type="file"] {
            flex: 1;
            min-width: 0;
            padding: 8px 10px;
            background: #ffffff;
            border: 2px solid #cbd5e1;
            border-radius: 8px;
            font-size: 0.825rem;
            color: #334155;
          }
          .submit-btn {
            background: #0d9488;
            color: #ffffff;
            border: none;
            padding: 10px 20px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 0.9rem;
            cursor: pointer;
            flex-shrink: 0;
            box-shadow: 0 4px 10px rgba(13, 148, 136, 0.25);
            transition: background 0.2s;
          }
          .submit-btn:hover {
            background: #0f766e;
          }
          @media (max-width: 580px) {
            .tx-body {
              flex-direction: column;
            }
            .tx-nav {
              width: 100%;
              flex-direction: row;
              border-right: none;
              border-bottom: 2px solid #e2e8f0;
              padding: 8px;
            }
            .tx-nav-btn {
              flex: 1;
              justify-content: center;
              padding: 10px 6px;
              font-size: 0.825rem;
            }
            .upload-group {
              flex-direction: column;
            }
            .submit-btn {
              width: 100%;
            }
          }
        `}</style>

        <div className="tx-container">
          {/* Close button */}
          <button 
            onClick={() => { setIsCheckout(false); setCheckoutView('PAY'); }}
            className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full p-1.5 transition-colors z-10"
            title="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>

          {/* Top Header */}
          <div className="tx-header">
            <div className="tx-header-info">
              <h3>PAYMENT PAGE</h3>
              <p>Order Ref: <strong>#{orderRef}</strong></p>
            </div>
            <div className="timer-badge">
              <span>⏱️</span> <span id="countdown">{formattedMinutes}:{formattedSeconds}</span>
            </div>
          </div>

          {/* Amount Row */}
          <div className="amount-bar">
            <span className="amount-title">Total Payable Amount</span>
            <span className="amount-value">₹{amountStr}</span>
          </div>

          {/* Body Layout */}
          <div className="tx-body">
            {/* Left Navigation */}
            <nav className="tx-nav">
              <button 
                type="button"
                className={`tx-nav-btn ${txTab === 'tab-qr' ? 'active' : ''}`} 
                onClick={() => setTxTab('tab-qr')}
              >
                <span>📷</span> QR Code
              </button>
              <button 
                type="button"
                className={`tx-nav-btn ${txTab === 'tab-upi' ? 'active' : ''}`} 
                onClick={() => setTxTab('tab-upi')}
              >
                <span>💳</span> UPI Direct
              </button>
            </nav>

            {/* Right Display Content */}
            <div className="tx-content">
              {/* Tab 1: QR */}
              <div id="tab-qr" className={`tx-tab ${txTab === 'tab-qr' ? 'active' : ''}`}>
                <div className="qr-card">
                  <img 
                    src={qrCodeUrlVal} 
                    onError={(e: any) => { e.currentTarget.src = defaultDynamicQr; }} 
                    alt="QR Code" 
                  />
                </div>
                <p className="sub-note">Scan with PhonePe, Paytm, Google Pay, or any UPI App</p>
              </div>

              {/* Tab 2: UPI & Bank */}
              <div id="tab-upi" className={`tx-tab ${txTab === 'tab-upi' ? 'active' : ''}`}>
                <div className="upi-box">
                  <span className="upi-label">Merchant UPI ID</span>
                  <div className="upi-field">
                    <input type="text" id="upi-val" value={upiIdVal} readOnly />
                    <button type="button" className="copy-btn" onClick={handleCopyUpi}>Copy</button>
                  </div>

                  <span className="upi-label">Account Name</span>
                  <p style={{ fontWeight: 800, color: '#0f172a', marginTop: '2px', marginBottom: '8px' }}>{accountNameVal}</p>

                  {(settings?.payment?.bankName || settings?.payment?.accountNumber) && (
                    <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #cbd5e1' }}>
                      <span className="upi-label">Direct Bank Details</span>
                      <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: '2px 0' }}>
                        Bank: <strong>{settings?.payment?.bankName || 'N/A'}</strong>
                      </p>
                      <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: '2px 0' }}>
                        A/C No: <strong>{settings?.payment?.accountNumber || 'N/A'}</strong>
                      </p>
                      {settings?.payment?.ifscCode && (
                        <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: '2px 0' }}>
                          IFSC: <strong>{settings?.payment?.ifscCode}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <p className="sub-note">Transfer exact amount via your preferred UPI or Banking App</p>
              </div>
            </div>
          </div>

          {/* Footer Upload */}
          <div className="tx-footer">
            <div className="footer-label">Upload Transaction Receipt / Proof</div>
            <form onSubmit={handleOrderFinish} className="upload-group">
              <input type="file" accept="image/*,.pdf" required={settings?.payment?.proofMandatory !== false} />
              <button type="submit" className="submit-btn">Verify & Submit</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'HISTORY') {
    const selectedOrder = myOrders.find(o => o.id === selectedOrderId);
    console.log("RENDER", myOrders);
    console.log("LENGTH", myOrders.length);
    if (!selectedOrder && myOrders.length > 0) {
      console.log("MAP", myOrders);
    }

    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Order History</h2>
          {selectedOrderId && (
            <button onClick={() => setSelectedOrderId(null)} className="text-blue-600 font-bold text-sm hover:underline">← Back to List</button>
          )}
        </div>

        {selectedOrder ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order Status</p>
                  <span className={`badge ${selectedOrder.status === OrderStatus.COMPLETED ? 'badge-success' : 'badge-info'}`}>{(selectedOrder.status ?? "").replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Assignment</p>
                  <p className="font-bold text-slate-900">{selectedOrder.subject}</p>
                  <p className="text-xs text-slate-500">{selectedOrder.assignmentType}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Deadline</p>
                  <p className="font-bold text-slate-900">{new Date(selectedOrder.deadline).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Amount Paid</p>
                  <p className="text-2xl font-black text-slate-900">₹{selectedOrder.amount}</p>
                </div>
                {selectedOrder.adminMessage && (
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                    <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-1">Staff Note</p>
                    <p className="text-xs font-bold text-blue-900">{selectedOrder.adminMessage}</p>
                  </div>
                )}
                
                {selectedOrder.finalFileUrl && (
                  <div className="p-5 bg-green-50 border border-green-100 rounded-2xl shadow-sm space-y-3">
                    <p className="text-[9px] font-black text-green-600 uppercase tracking-widest">Completed Assignment</p>
                    <div className="flex flex-col gap-2">
                       <a href={selectedOrder.finalFileUrl} target="_blank" rel="noreferrer" className="w-full py-2.5 bg-green-600 text-white text-center rounded-xl text-xs font-bold shadow-md hover:bg-green-700 transition-all">Open/View File</a>
                       <a href={selectedOrder.finalFileUrl} download className="w-full py-2.5 bg-white text-green-700 border border-green-200 text-center rounded-xl text-xs font-bold hover:bg-green-100 transition-all">Download Results</a>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">My Uploaded Resources</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedOrder.files && selectedOrder.files.length > 0 ? (
                      selectedOrder.files.map((file, i) => (
                        <a key={i} href={file} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold border border-slate-200 hover:bg-slate-200 flex items-center gap-2">
                           <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                           File {i+1}
                        </a>
                      ))
                    ) : <span className="text-[10px] text-slate-400 italic">No files provided.</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              <OrderChatView order={selectedOrder} currentUser={user} />
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {myOrders.length === 0 ? (
              <div className="p-20 text-center bg-white rounded-3xl border border-slate-100 text-slate-300 italic">No orders found.</div>
            ) : (
              myOrders.map(o => (
                <div 
                  key={o.id} 
                  onClick={() => setSelectedOrderId(o.id)}
                  className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center justify-between shadow-sm hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="space-y-1">
                     <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{o.subject} {o.isUrgent && <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-black ml-1">URGENT</span>}</p>
                     <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">#{o.id} • {o.assignmentType} • {new Date(o.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                       <span className={`badge ${o.status === OrderStatus.COMPLETED ? 'badge-success' : 'badge-info'} mb-1`}>{(o.status ?? "").replace(/_/g, ' ')}</span>
                       <p className="text-lg font-black text-slate-900">₹{o.amount}</p>
                    </div>
                    <div className="flex flex-col items-center gap-2 ml-4">
                      <svg className="w-5 h-5 text-slate-300 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                      {onDeleteOrder && (
                        <button onClick={(e) => { 
                          e.stopPropagation(); 
                          if (o.status === OrderStatus.DRAFT || o.status === OrderStatus.PENDING || o.status === OrderStatus.PENDING_PAYMENT) {
                            setOrderToDelete(o.id);
                          } else {
                            alert("Can't be deleted after payment verification.");
                          }
                        }} className="text-red-400 hover:text-red-600 p-1 bg-red-50 rounded-full hover:bg-red-100 transition-colors" title="Delete Order">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {orderToDelete && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 text-center mb-2">Delete Order</h3>
              <p className="text-sm text-slate-500 text-center mb-8">
                Are you sure you want to cancel this order?
                <br/><span className="font-semibold text-slate-700">This action cannot be undone.</span>
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setOrderToDelete(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (onDeleteOrder) onDeleteOrder(orderToDelete);
                    setOrderToDelete(null);
                  }}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-lg shadow-red-200"
                >
                  Delete Order
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'ORDER') {
    return (
      <div className="max-w-4xl mx-auto space-y-8 p-6 bg-slate-50 min-h-screen">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">New Order</h2>
        <form onSubmit={handleOrderSubmit} className="bg-white p-6 md:p-10 rounded-2xl border border-slate-200 shadow-xl space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">College</label>
            <select 
              value={user.collegeId || 'PENDING'} 
              onChange={(e) => {
                if (e.target.value === 'CUSTOM') {
                  setFormData({...formData, college: 'CUSTOM'});
                }
              }}
              className="w-full bg-slate-50 text-slate-500 cursor-not-allowed border border-slate-400 rounded-md px-3 py-3 transition-all duration-200" 
              disabled
            >
              {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="CUSTOM">Other / Custom College</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Assignment Type</label>
            <select value={formData.assignmentType} onChange={(e)=>setFormData({...formData, assignmentType: e.target.value})} className="w-full border border-slate-400 rounded-md bg-white px-3 py-3 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none">
              {settings.pricingEngine.services.filter(s => s.isActive).map(service => (
                <option key={service.id} value={service.name}>{service.name}</option>
              ))}
              <option value="Other">Other / Custom Service</option>
            </select>
          </div>
        </div>

        {user.collegeId === 'CUSTOM' && (
          <div className="space-y-2 animate-in slide-in-from-left-4 duration-300">
             <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-1">Custom College Name</label>
             <input required value={formData.customCollege || ''} onChange={(e)=>setFormData({...formData, customCollege: e.target.value})} className="w-full border border-slate-400 rounded-md bg-white px-3 py-3 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none" placeholder="Enter your college name here" />
          </div>
        )}

        {formData.assignmentType === 'Other' && (
          <div className="space-y-2 animate-in slide-in-from-left-4 duration-300">
             <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-1">Assignment Details</label>
             <input required value={formData.customService || ''} onChange={(e)=>setFormData({...formData, customService: e.target.value})} className="w-full border border-slate-400 rounded-md bg-white px-3 py-3 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none" placeholder="e.g. Thesis / Poster" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
            <input disabled value={user.name || ''} className="w-full bg-slate-50 text-slate-500 cursor-not-allowed border border-slate-400 rounded-md px-3 py-3 transition-all duration-200" placeholder="Student Name" />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
            <input required type="email" value={formData.email || ''} disabled className="w-full bg-slate-50 text-slate-500 cursor-not-allowed border border-slate-400 rounded-md px-3 py-3 transition-all duration-200" placeholder="Email Address" />
          </div>
        </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {selectedService?.paperPricingEnabled && (
                <div className="space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={formData.needHardCopy} 
                          onChange={(e) => setFormData({...formData, needHardCopy: e.target.checked})} 
                          className="w-4 h-4 rounded border-slate-400 text-teal-600 focus:ring-teal-600 cursor-pointer"
                        />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest group-hover:text-teal-600 transition-colors">Need Hard Copy</span>
                    </label>
                    
                    {formData.needHardCopy && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">No of Pages</label>
                        <div className="flex items-center border border-teal-600 rounded-md overflow-hidden w-full h-10 bg-white transition-all duration-200 hover:border-teal-700 focus-within:border-2 focus-within:border-teal-600">
                            <button 
                              type="button"
                              onClick={() => setFormData({...formData, hardCopyPages: Math.max(1, (formData.hardCopyPages || 1) - 1)})}
                              className="w-12 h-full bg-teal-600 text-white hover:bg-teal-700 transition-colors flex items-center justify-center text-lg font-bold"
                            >
                              −
                            </button>
                            <div className="flex-1 text-center font-bold text-slate-800">
                              {formData.hardCopyPages || 1}
                            </div>
                            <button 
                              type="button"
                              onClick={() => setFormData({...formData, hardCopyPages: (formData.hardCopyPages || 1) + 1})}
                              className="w-12 h-full bg-teal-600 text-white hover:bg-teal-700 transition-colors flex items-center justify-center text-lg font-bold"
                            >
                              +
                            </button>
                        </div>
                      </div>
                    )}
                </div>
            )}
            {selectedService?.materialCostEnabled && (
                <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={formData.needMaterial} 
                          onChange={(e) => setFormData({...formData, needMaterial: e.target.checked})} 
                          className="w-4 h-4 rounded border-slate-400 text-teal-600 focus:ring-teal-600 cursor-pointer"
                        />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest group-hover:text-teal-600 transition-colors">Need {selectedService.materialName}</span>
                    </label>
                </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Due Date</label>
              <input 
                required 
                type="date" 
                value={formData.deadline} 
                min={new Date().toISOString().split('T')[0]} 
                onChange={(e)=>{
                  const date = e.target.value;
                  const today = new Date();
                  today.setHours(0,0,0,0);
                  const tomorrow = new Date(today);
                  tomorrow.setDate(tomorrow.getDate() + 1);
                  
                  const selected = new Date(date);
                  selected.setHours(0,0,0,0);
                  
                  const isUrgent = selected.getTime() === today.getTime() || selected.getTime() === tomorrow.getTime();
                  setFormData({...formData, deadline: date, isUrgent: isUrgent});
                }} 
                className="w-full border border-slate-400 rounded-md bg-white px-3 py-3 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none" 
              />
            </div>
          </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Describe Your Service (Mandatory)</label>
          <textarea 
            required 
            value={formData.description} 
            onChange={(e)=>setFormData({...formData, description: e.target.value})} 
            className="w-full h-32 border border-slate-400 rounded-md bg-white px-3 py-3 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none resize-none" 
            placeholder="Explain your assignment or work requirement in your own words..."
          ></textarea>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Supporting Files (Optional)</label>
          <div className="border border-dashed border-teal-600 rounded-md p-8 text-center hover:border-teal-700 transition-all bg-teal-50/30">
            <input 
              type="file" 
              multiple 
              onChange={handleFileUpload} 
              className="hidden" 
              id="file-upload" 
              accept=".pdf,.doc,.docx,.jpg,.png"
            />
            <label htmlFor="file-upload" className="cursor-pointer space-y-3 block">
              <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/></svg>
              </div>
              <p className="text-xs font-bold text-slate-600">Click to upload or drag and drop</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest">PDF, DOCX, JPG, PNG (Max 10MB)</p>
            </label>
          </div>
          {formData.files.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {formData.files.map((f, i) => (
                <div key={i} className="px-3 py-1.5 bg-blue-50 border border-blue-100 rounded-lg flex items-center gap-2">
                  <span className="text-[10px] font-bold text-blue-700">File {i+1}</span>
                  <button type="button" onClick={() => setFormData(prev => ({ ...prev, files: prev.files.filter((_, idx) => idx !== i) }))} className="text-blue-400 hover:text-blue-600">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

          {/* Price Summary */}
          <div className="mt-8 border border-teal-600 rounded-md bg-teal-50/10 p-6 space-y-4 shadow-sm">
             <h3 className="text-sm font-black text-teal-800 uppercase tracking-wider mb-4">Price Summary</h3>
             
             <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Enter Coupon Code" 
                  value={formData.couponCode}
                  onChange={(e) => setFormData({...formData, couponCode: e.target.value})}
                  className="flex-1 px-4 py-2 bg-white rounded-md border border-slate-400 transition-all duration-200 hover:border-teal-500 focus:border-2 focus:border-teal-600 focus:outline-none text-sm"
                />
                <button 
                  type="button"
                  className="px-6 py-2 bg-teal-600 text-white font-bold rounded-md hover:bg-teal-700 transition-colors text-sm"
                >
                  Apply
                </button>
             </div>

             <div className="space-y-3 pt-2">
               <div className="flex justify-between items-center text-sm">
                 <span className="font-bold text-slate-700">Base Price</span>
                 <div className="w-20 py-1 px-2 border border-teal-600 rounded text-center font-bold text-slate-900 bg-white">
                   ₹{pricingSnapshot?.basePrice}
                 </div>
               </div>
               
               {pricingSnapshot?.paperCharge! > 0 && (
                 <div className="flex justify-between items-center text-sm">
                   <span className="font-bold text-slate-700">Paper Charge</span>
                   <div className="w-20 py-1 px-2 border border-teal-600 rounded text-center font-bold text-slate-900 bg-white">
                     ₹{pricingSnapshot?.paperCharge}
                   </div>
                 </div>
               )}
               
               {pricingSnapshot?.materialCost! > 0 && (
                 <div className="flex justify-between items-center text-sm">
                   <span className="font-bold text-slate-700">{pricingSnapshot?.materialName} Charge</span>
                   <div className="w-20 py-1 px-2 border border-teal-600 rounded text-center font-bold text-slate-900 bg-white">
                     ₹{pricingSnapshot?.materialCost}
                   </div>
                 </div>
               )}

               {pricingSnapshot?.urgencyCharge! > 0 && (
                 <div className="flex justify-between items-center text-sm">
                   <span className="font-bold text-slate-700">Urgency Charge</span>
                   <div className="w-20 py-1 px-2 border border-teal-600 rounded text-center font-bold text-slate-900 bg-white">
                     ₹{pricingSnapshot?.urgencyCharge}
                   </div>
                 </div>
               )}

               {pricingSnapshot?.couponDiscount! > 0 && (
                 <div className="flex justify-between items-center text-sm text-green-600">
                   <span className="font-bold">Discount Applied</span>
                   <div className="w-20 py-1 px-2 border border-green-600 rounded text-center font-bold text-green-700 bg-white">
                     -₹{pricingSnapshot?.couponDiscount}
                   </div>
                 </div>
               )}

               <div className="pt-4 border-t border-teal-200 border-dashed">
                 <div className="bg-teal-600 rounded-lg p-4 flex justify-between items-center text-white shadow-lg">
                    <span className="text-lg font-black uppercase tracking-wide">Total Amount</span>
                    <span className="text-2xl font-black">₹{pricingSnapshot?.finalTotal}</span>
                 </div>
               </div>

               <div className="flex items-start gap-3 bg-white/60 border border-teal-100 rounded-lg p-3 text-[10px] text-teal-700 leading-relaxed">
                  <div className="w-4 h-4 rounded-full bg-teal-600 text-white flex items-center justify-center flex-shrink-0 text-[8px] font-bold mt-0.5">i</div>
                  <p>Payment via UPI/QR code after order placement. Upload proof in the Payments section.</p>
               </div>
             </div>
          </div>
        
        <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-16 py-4 text-[15px] font-bold shadow-lg transition-all duration-200">Place Order</button>
      </form>
      </div>
    );
  }

  // --- Start new views ---
  if (view === 'DASHBOARD_USER') {
    console.log("RENDER", myOrders);
    return (
      <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Welcome back, {user.name.split(' ')[0]}</h2>
            <p className="text-slate-500 mt-2">Here is a summary of your recent activity.</p>
          </div>
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-bold text-xl">
             {user.name.charAt(0)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-400 uppercase">Active Orders</h3>
            <p className="text-4xl font-black text-slate-900 mt-4">{myOrders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED).length}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-400 uppercase">Completed</h3>
            <p className="text-4xl font-black text-slate-900 mt-4">{myOrders.filter(o => o.status === OrderStatus.COMPLETED).length}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-400 uppercase">Pending Approval</h3>
            <p className="text-4xl font-black text-slate-900 mt-4">{myOrders.filter(o => o.status === OrderStatus.PENDING_PAYMENT).length}</p>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'TRACKING') {
    console.log("RENDER", myOrders);
    console.log("LENGTH", myOrders.length);
    if (myOrders.length > 0) {
      console.log("MAP", myOrders);
    }
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Order Tracking</h2>
        {myOrders.length === 0 ? (
          <div className="p-20 text-center bg-white rounded-3xl border border-slate-100 text-slate-300 italic">No active orders to track.</div>
        ) : (
          myOrders.map(o => (
             <div key={o.id} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-bold text-slate-900 text-lg">{o.subject}</p>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Order #{o.id}</p>
                  </div>
                  <span className={`badge ${o.status === OrderStatus.DELIVERED ? 'badge-success' : 'badge-info'}`}>{(o.status ?? "").replace(/_/g, ' ')}</span>
                </div>
                
                <div className="relative pt-6 pb-2">
                   <div className="flex justify-between items-center relative">
                     {/* Connector lines */}
                     <div className="absolute top-1/2 left-0 w-full h-[2px] bg-slate-100 -translate-y-1/2 z-0"></div>
                     <div 
                       className="absolute top-1/2 left-0 h-[2px] bg-blue-500 -translate-y-1/2 z-0 transition-all duration-1000"
                       style={{ 
                         width: 
                           o.status === OrderStatus.DRAFT ? '0%' :
                           o.status === OrderStatus.PENDING ? '20%' :
                           o.status === OrderStatus.ORDER_ACCEPTED ? '40%' :
                           o.status === OrderStatus.IN_PROGRESS ? '60%' :
                           o.status === OrderStatus.COMPLETED ? '80%' :
                           o.status === OrderStatus.DELIVERED ? '100%' : '0%'
                       }}
                     ></div>

                     {/* Steps */}
                     {[
                       { label: 'Draft', status: OrderStatus.DRAFT },
                       { label: 'Pending', status: OrderStatus.PENDING },
                       { label: 'Accepted', status: OrderStatus.ORDER_ACCEPTED },
                       { label: 'Working', status: OrderStatus.IN_PROGRESS },
                       { label: 'Review', status: OrderStatus.COMPLETED },
                       { label: 'Delivered', status: OrderStatus.DELIVERED }
                     ].map((step, idx) => {
                       const stepIdxs = [OrderStatus.DRAFT, OrderStatus.PENDING, OrderStatus.ORDER_ACCEPTED, OrderStatus.IN_PROGRESS, OrderStatus.COMPLETED, OrderStatus.DELIVERED];
                       const currentIdx = stepIdxs.indexOf(o.status);
                       const isActive = currentIdx >= idx;

                       return (
                         <div key={idx} className="relative z-10 flex flex-col items-center gap-2">
                           <div className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${isActive ? 'bg-blue-600 border-blue-600' : 'bg-white border-slate-200'}`}>
                             {isActive && <svg className="w-2 h-2 text-white mx-auto mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"/></svg>}
                           </div>
                           <span className={`text-[9px] font-black uppercase tracking-tighter ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                             {step.label}
                           </span>
                         </div>
                       );
                     })}
                   </div>
                </div>

                {/* Timeline in Tracking View */}
                <div className="pt-8 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6">Activity Timeline</h4>
                  <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-50">
                    {o.timeline && o.timeline.length > 0 ? (
                      [...o.timeline].reverse().map((entry, idx) => (
                        <div key={idx} className="relative pl-8 group">
                          <div className={`absolute left-0 top-1 w-6 h-6 rounded-full border-2 border-white shadow-sm flex items-center justify-center z-10 ${idx === 0 ? 'bg-blue-600' : 'bg-slate-100'}`}>
                             <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                          </div>
                          <div className="flex flex-col gap-0.5">
                             <div className="flex justify-between items-center">
                               <span className="text-[10px] font-black text-slate-900 uppercase">{(entry.status ?? "").replace(/_/g, ' ')}</span>
                               <span className="text-[9px] text-slate-400 font-bold">{new Date(entry.timestamp).toLocaleString()}</span>
                             </div>
                             {entry.remarks && <p className="text-[10px] text-slate-500 italic">{entry.remarks}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic pl-8">No activity recorded yet.</p>
                    )}
                  </div>
                </div>
             </div>
          ))
        )}
      </div>
    );
  }

  if (view === 'PROFILE_USER') {
    return (
      <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 relative">
        {/* Saved Successfully Floating Toast */}
        {showToast && (
          <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="bg-green-600 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-green-500/20 flex items-center gap-3 border border-green-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/></svg>
              <span className="font-bold text-sm">Saved Successfully</span>
            </div>
          </div>
        )}

        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
             <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center">
               <div className="w-24 h-24 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-3xl mx-auto mb-4 custom-shadow">
                 {user.name.charAt(0)}
               </div>
               <h3 className="text-xl font-bold text-slate-900">{user.name}</h3>
               <p className="text-sm text-slate-500 mb-4">{user.email}</p>
               <div className="text-[10px] font-bold text-slate-400 uppercase bg-slate-50 inline-block px-3 py-1 rounded">Customer</div>
             </div>
          </div>
          <div className="md:col-span-2 space-y-8">
             <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6 w-full pb-4 border-b border-slate-100">Edit Profile</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Full Name</label>
                    <input 
                      value={formData.fullName || ''} 
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="w-full form-input" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Phone Number</label>
                    <input 
                      value={formData.phone || ''} 
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full form-input" 
                      placeholder="e.g. +91 9876543210"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Email Address</label>
                    <input disabled value={user.email} className="w-full form-input bg-slate-50 cursor-not-allowed text-slate-500" />
                  </div>
                </div>
                <div className="mt-8">
                  <button 
                    onClick={() => {
                      // Logic would go here to sync with App.tsx state
                      // For now we trigger the toast as requested
                      triggerToast();
                    }}
                    className="btn-primary"
                  >
                    Save Changes
                  </button>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'SUPPORT') {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Help & Support</h2>
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8">
           <h3 className="text-lg font-bold text-slate-900">Raise a Support Ticket</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Subject *</label>
                <input value={ticketSubject} onChange={e => setTicketSubject(e.target.value)} className="w-full form-input" placeholder="Brief description of the issue" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Category</label>
                <select value={ticketCategory} onChange={e => setTicketCategory(e.target.value)} className="w-full form-input">
                  <option>Technical Issue</option>
                  <option>Order Inquiry</option>
                  <option>Payment Problem</option>
                  <option>Other</option>
                </select>
              </div>
           </div>
           <div className="space-y-1.5">
             <label className="text-xs font-bold text-slate-500">Description *</label>
             <textarea value={ticketDescription} onChange={e => setTicketDescription(e.target.value)} className="w-full form-input h-32" placeholder="Explain the issue in detail..."></textarea>
           </div>
           <button onClick={handleSupportTicket} className="btn-primary flex items-center gap-2">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
             Submit Ticket
           </button>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
           <h3 className="text-lg font-bold text-slate-900 mb-6">Frequently Asked Questions</h3>
           <div className="space-y-4">
             {['How long does it take for my assignment to be completed?', 'What payment methods are accepted?', 'Can I get a refund if I am not satisfied?', 'How do I track my order status?', 'Is my data secure?'].map((q, i) => (
                <div key={i} className="p-4 border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50">
                  <p className="font-semibold text-slate-700 text-sm">{q}</p>
                </div>
             ))}
           </div>
        </div>
      </div>
    );
  }

  if (view === 'SETTINGS_USER') {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Settings</h2>
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
           <div className="border-b border-slate-100 pb-4">
             <h3 className="text-lg font-bold text-slate-900">Notification Preferences</h3>
             <p className="text-sm text-slate-500">Control which notifications you receive</p>
           </div>
           
           <div className="space-y-6">
             <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Order Updates</p>
                  <p className="text-xs text-slate-500">Get notified when your order status changes</p>
                </div>
                <div className="w-12 h-6 bg-blue-600 rounded-full relative cursor-pointer">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                </div>
             </div>
             <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Payment Alerts</p>
                  <p className="text-xs text-slate-500">Notifications for payment verification and receipts</p>
                </div>
                <div className="w-12 h-6 bg-blue-600 rounded-full relative cursor-pointer">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                </div>
             </div>
             <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Message Alerts</p>
                  <p className="text-xs text-slate-500">In-app alerts when admin or writer sends you a message</p>
                </div>
                <div className="w-12 h-6 bg-blue-600 rounded-full relative cursor-pointer">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                </div>
             </div>
           </div>
        </div>
      </div>
    );
  }

  if (view === 'MESSAGES') {
    return (
      <div className="max-w-6xl mx-auto h-[80vh] flex bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-500">
        <div className="w-1/3 border-r border-slate-100 flex flex-col">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Messages</h2>
            <input className="w-full form-input bg-slate-50 text-sm py-2" placeholder="Search orders..." />
          </div>
          <div className="flex-1 overflow-y-auto">
             {orders.filter(o => o.userEmail === user.email).map(o => (
                <div key={o.id} className="p-4 border-b border-slate-50 cursor-pointer hover:bg-slate-50 bg-blue-50/50">
                   <p className="font-bold text-blue-800 text-sm truncate">{o.subject}</p>
                   <p className="text-xs text-slate-500 truncate mt-1">Order #{o.id}</p>
                </div>
             ))}
          </div>
        </div>
        <div className="w-2/3 flex flex-col items-center justify-center bg-slate-50/50">
           <svg className="w-16 h-16 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
           <p className="text-slate-500 font-medium">Select an order from the list or view your My Orders tab to chat.</p>
        </div>
      </div>
    );
  }

  return null;
};

export default UserDashboard;