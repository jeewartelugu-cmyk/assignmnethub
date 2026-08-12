import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import { User, UserRole, Order, College, Application, SalaryLog, OrderStatus, SystemSettings, AuditLog, DesignConfig, ChatMessage } from '../../../shared/types';
import { INITIAL_COLLEGES, INITIAL_PRICING_ENGINE, HEAD_DBA, UPI_ID, QR_CODE_URL } from '../../../shared/constants';
import Sidebar from '../components/layout/Sidebar';
import UserDashboard from '../features/customer/UserDashboard';
import AdminDashboard from '../features/dba/AdminDashboard';
import LoginScreen from '../pages/LoginPage';
import LandingPage from '../pages/LandingPage';
import ApplyScreen from '../pages/ApplyPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import API from '../services/api';
import { useRealtime } from '../hooks/useRealtime';

const DEFAULT_DESIGN: DesignConfig = {
  fontFamilyHeading: 'Inter',
  fontFamilyBody: 'Inter',
  fontFamilyNav: 'Inter',
  fontSizeBase: 16,
  fontSizeMobile: 14,
  fontWeightBase: 400,
  fontWeightHeading: 700,
  letterSpacing: -0.02,
  lineHeight: 1.6,
  textSmoothing: true,
  colors: {
    primary: '#2563eb',
    secondary: '#4f46e5',
    background: '#f8fafc',
    surface: '#ffffff',
    text: '#1e293b',
    accent: '#2563eb',
    border: '#e2e8f0',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    sidebar: '#0f172a',
    header: '#ffffff'
  },
  layoutMode: 'comfortable',
  borderRadius: 12,
  sidebarWidth: 280,
  sidebarPosition: 'left',
  headerHeight: 72,
  pagePadding: 32,
  cardSpacing: 24,
  shadowDepth: 'soft',
  pageOverrides: {},
  pageAccess: {
  'LANDING': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'ORDER': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'ORDERS': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'HISTORY': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'APPLY': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'DASHBOARD': { enabled: true, allowedRoles: [UserRole.DBA, UserRole.WRITER] },
  'ANALYTICS': { enabled: true, allowedRoles: [UserRole.DBA] },
  'SETTINGS': { enabled: true, allowedRoles: [UserRole.DBA] },
  'CHAT': { enabled: true, allowedRoles: [UserRole.DBA, UserRole.WRITER] },
  'WRITER_CHAT': { enabled: true, allowedRoles: [UserRole.DBA, UserRole.WRITER] },
  'ADMIN_PAYMENTS': { enabled: true, allowedRoles: [UserRole.DBA] },
  'MY_PAYMENTS': { enabled: true, allowedRoles: [UserRole.DBA, UserRole.WRITER] },
  'PROFILE': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
  'MY_PROFILE': { enabled: true, allowedRoles: [UserRole.CUSTOMER, UserRole.DBA, UserRole.WRITER] },
},
  animationIntensity: 'low',
  transitionDuration: 200,
  easingStyle: 'ease',
  visibility: {
    showDashboardWidgets: true,
    showRevenueCharts: true,
    showPayoutCharts: true,
    showEmptyStateIcons: true,
    showSkeletonScreens: true
  },
  highContrast: false,
  reducedMotion: false,
  increasedClickableArea: false,
  focusOutlineVisible: true
};

const DEFAULT_SETTINGS: SystemSettings = {
  general: {
    websiteName: "AssignServiceHub",
    logoUrl: "",
    supportEmail: "support@assignservicehub.com",
    supportPhone: "+91 0000000000",
    maintenanceMode: false,
    allowNewOrders: true,
    allowApplications: true,
    collegeApprovalNotification: true,
  },
  design: DEFAULT_DESIGN,
  orderControl: { 
    pauseOrders: false, 
    maxOrdersPerDay: 50, 
    maxOrdersPerCollege: 20, 
    allowMultiplePerDay: true, 
    minDeadlineDays: 1,
    defaultStatus: OrderStatus.PENDING_PAYMENT,
    requirePaymentBeforeSubmission: true,
    urgencyChargeEnabled: true,
    urgencyChargeAmount: 150,
    autoCloseDays: 7,
    autoLockHours: 24,
  },
  displayControl: {
    customLabels: {},
    visibleAssignmentTypes: ['Hard Copy', 'Soft Copy', 'Record Writing', 'Notes Writing', 'Other'],
  },
  userData: { 
    autoFillEnabled: true, 
    allowEditAutoFill: true, 
    enforceGmailOnly: true,
    enforceNumericPhone: true,
    showOrderHistory: true,
    enforceDeadlineValidation: true,
  },
  payment: { 
    upiId: UPI_ID,
    qrCodeUrl: QR_CODE_URL,
    qrEnabled: true,
    manualUpiEnabled: true,
    proofMandatory: false,
    verificationMode: 'MANUAL', 
    timeoutMinutes: 15, 
    refundEnabled: false,
    paymentWaitingTime: 60,
  },
  finance: {
    adminCommissionPct: 15,
    payoutHistory: [],
  },
  economics: {
    globalCommissionPct: 50,
    pauseSalaryCalc: false,
    writerPayoutPct: 40,
    adminPayoutPct: 10,
    sharingConfig: {
      headAdminPct: 5,
      collegeAdminPct: 5
    },
    writerShare: 70,
    dbaShare: 30
  },
  recruitment: {
    joinFormEnabled: true,
    requireHandwriting: true,
    autoApproveApplications: false,
    requireUpiForSalary: true,
  },
  writerMgmt: { allowSelfUpload: true, maxTasksPerWriter: 5, lockAfterIncomplete: 3 },
  fileUpload: { allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMB: 10, allowMultiple: false, autoDeleteFiles: false },
  branding: { 
    homepageHeadline: "Assignment Writing Services", 
    serviceDescription: "Get your assignments done by experts.", 
    footerText: "© 2024 AssignServiceHub • Premium Infrastructure" 
  },
  security: { 
    twoFactor: false, 
    sessionTimeoutMinutes: 60,
    lockAccountAfterFailedAttempts: 5,
    auditLoggingEnabled: true,
    forcePasswordChangeOnFirstLogin: true,
    defaultAdminPassword: 'ChangeMe@123',
    forcePasswordResetAll: false,
    otp: {
      mode: 'EMAIL',
      length: 6,
      expiryMinutes: 10,
      maxAttempts: 3,
      resendCooldownSeconds: 60,
      registrationEnabled: true,
      forgotPasswordEnabled: true
    }
  },
  chat: {
    messages: []
  },
  pricingEngine: INITIAL_PRICING_ENGINE,
  auditLogs: []
};

const deepMergeSettings = (base: SystemSettings, incoming: any): SystemSettings => {
  if (!incoming || typeof incoming !== 'object') return base;
  const baseDesign = base.design || DEFAULT_DESIGN;
  const incomingDesign = incoming.design || {};
  return {
    ...base,
    ...incoming,
    general: { ...base.general, ...(incoming.general || {}) },
    design: {
      ...baseDesign,
      ...incomingDesign,
      colors: {
        ...baseDesign.colors,
        ...(incomingDesign.colors || {})
      },
      pageOverrides: {
        ...baseDesign.pageOverrides,
        ...(incomingDesign.pageOverrides || {})
      },
      pageAccess: {
        ...baseDesign.pageAccess,
        ...(incomingDesign.pageAccess || {})
      },
      visibility: {
        ...baseDesign.visibility,
        ...(incomingDesign.visibility || {})
      }
    },
    orderControl: { ...base.orderControl, ...(incoming.orderControl || {}) },
    displayControl: { ...base.displayControl, ...(incoming.displayControl || {}) },
    userData: { ...base.userData, ...(incoming.userData || {}) },
    payment: { ...base.payment, ...(incoming.payment || {}) },
    finance: { ...base.finance, ...(incoming.finance || {}) },
    economics: { ...base.economics, ...(incoming.economics || {}) },
    recruitment: { ...base.recruitment, ...(incoming.recruitment || {}) },
    writerMgmt: { ...base.writerMgmt, ...(incoming.writerMgmt || {}) },
    fileUpload: { ...base.fileUpload, ...(incoming.fileUpload || {}) },
    branding: { ...base.branding, ...(incoming.branding || {}) },
    security: {
      ...base.security,
      ...(incoming.security || {}),
      otp: {
        ...base.security?.otp,
        ...(incoming.security?.otp || {})
      }
    },
    chat: { ...base.chat, ...(incoming.chat || {}) },
    pricingEngine: incoming.pricingEngine || base.pricingEngine,
    auditLogs: incoming.auditLogs || base.auditLogs || []
  };
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [view, setView] = useState<string>('LANDING');
  
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [colleges, setColleges] = useState<College[]>(INITIAL_COLLEGES);
  const [applications, setApplications] = useState<Application[]>([]);
  const [salaries, setSalaries] = useState<SalaryLog[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([HEAD_DBA]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([]);
  
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      return;
    }
    API.get('/api/notifications')
      .then(data => Array.isArray(data) ? setNotifications(data) : setNotifications([]))
      .catch(() => setNotifications([]));
  }, [currentUser]);

  useRealtime({
    onOrderCreated: (order) => {
      setOrders(prev => {
        if (prev.some(o => o.id === order.id)) return prev;
        return [order, ...prev];
      });
    },
    onOrderUpdated: (order) => {
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, ...order } : o));
    },
    onOrderDeleted: ({ id }) => {
      setOrders(prev => prev.filter(o => o.id !== id));
    },
    onPaymentVerified: (order) => {
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, ...order } : o));
    },
    onApplicationSubmitted: (app) => {
      setApplications(prev => {
        if (prev.some(a => a.id === app.id)) return prev;
        return [app, ...prev];
      });
    },
    onApplicationApproved: (app) => {
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, ...app } : a));
    },
    onApplicationRejected: (app) => {
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, ...app } : a));
    },
    onApplicationMoved: (app) => {
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, ...app } : a));
    },
    onNotification: (notif) => {
      setNotifications(prev => {
        if (prev.some((n: any) => n.id === notif.id)) return prev;
        return [notif, ...prev];
      });
    },
    onSalaryPending: (data) => {
      setSalaries(prev => {
        if (prev.some((s: any) => s.orderId === data.orderId)) return prev;
        return [data, ...prev];
      });
    },
    onSalaryPaid: () => {
      API.get('/api/salaries').then(data => {
        if (Array.isArray(data)) setSalaries(data);
      }).catch(() => null);
    },
    onSettingsUpdated: ({ data }) => {
      if (data) setSettings(prev => deepMergeSettings(prev, data));
    },
    onCollegeCreated: (college) => {
      setColleges(prev => {
        if (prev.some(c => c.id === college.id)) return prev;
        return [...prev, college];
      });
    },
    onCollegeUpdated: (college) => {
      setColleges(prev => prev.map(c => c.id === college.id ? { ...c, ...college } : c));
    },
    onCampaignUpdated: () => {
      API.get('/api/settings').then(data => {
        if (data) setSettings(prev => deepMergeSettings(prev, data));
      }).catch(() => null);
    },
  });

  const createNotification = (targetUserId: string | null, isGlobal: boolean, title: string, message: string) => {
    API.post('/api/notifications', { id: Math.random().toString(36).substr(2, 9), targetUserId, isGlobal, title, message, isRead: false, timestamp: Date.now() })
      .catch(()=>null);
  };
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const effectiveDesign = useMemo(() => ({
    ...DEFAULT_DESIGN,
    ...(settings?.design || {}),
    colors: { ...DEFAULT_DESIGN.colors, ...(settings?.design?.colors || {}) },
    pageOverrides: { ...DEFAULT_DESIGN.pageOverrides, ...(settings?.design?.pageOverrides || {}) },
    pageAccess: { ...DEFAULT_DESIGN.pageAccess, ...(settings?.design?.pageAccess || {}) },
    visibility: { ...DEFAULT_DESIGN.visibility, ...(settings?.design?.visibility || {}) },
  }), [settings?.design]);

  useEffect(() => {
    const root = document.documentElement;
    const d = effectiveDesign;
    const pageOverrides = d.pageOverrides || DEFAULT_DESIGN.pageOverrides;
    const overrides = pageOverrides[view] || {};
    
    root.style.setProperty('--primary-color', overrides.buttonColor || d.colors?.primary || '#2563eb');
    root.style.setProperty('--bg-color', overrides.backgroundColor || d.colors?.background || '#f8fafc');
    root.style.setProperty('--sidebar-color', d.colors?.sidebar || '#0f172a');
    root.style.setProperty('--text-color', overrides.textColor || d.colors?.text || '#1e293b');
    root.style.setProperty('--border-color', overrides.borderColor || d.colors?.border || '#e2e8f0');
    root.style.setProperty('--accent-color', d.colors?.accent || '#2563eb');
    root.style.setProperty('--surface-color', overrides.surfaceColor || d.colors?.surface || '#ffffff');

    root.style.setProperty('--font-family', `'${overrides.fontFamilyBody || d.fontFamilyBody || 'Inter'}', sans-serif`);
    root.style.setProperty('--font-family-heading', `'${overrides.fontFamilyHeading || d.fontFamilyHeading || 'Inter'}', sans-serif`);
    root.style.setProperty('--font-size-base', `${overrides.fontSizeBase || d.fontSizeBase || 16}px`);
    
    root.style.setProperty('--border-radius', `${overrides.borderRadius || d.borderRadius || 12}px`);
    root.style.setProperty('--sidebar-width', `${d.sidebarWidth || 280}px`);
    root.style.setProperty('--header-height', `${d.headerHeight || 72}px`);
    root.style.setProperty('--page-padding', `${overrides.padding || d.pagePadding || 32}px`);
    root.style.setProperty('--transition-speed', `${d.reducedMotion ? 0 : (d.transitionDuration || 200)}ms`);

    document.body.style.backgroundColor = overrides.backgroundColor || d.colors?.background || '#f8fafc';
    document.body.style.color = overrides.textColor || d.colors?.text || '#1e293b';
  }, [effectiveDesign, view]);

  const [, setIsInitialLoad] = useState(true);

  const refreshState = useCallback(async (retries = 3) => {
    try {
      const parsed = await API.get('/api/state');
      if (parsed && typeof parsed === 'object' && !parsed.error) {
        setOrders(parsed.orders || []);
        setApplications(parsed.applications || []);
        setSalaries(parsed.salaries || []);
        setColleges(parsed.colleges || []);
        setAdminUsers(parsed.users || []);
        setMaintenanceLogs(parsed.maintenance_logs || []);
        if (parsed.settings && Object.keys(parsed.settings).length > 0) {
          setSettings(prev => deepMergeSettings(prev, parsed.settings));
        }
      } else if (parsed && parsed.error) {
        throw new Error(parsed.error);
      }
    } catch (e: any) {
      console.error("Failed to refresh state", e);
      if (retries > 0) {
        console.log(`Retrying state refresh... (${retries} attempts left)`);
        setTimeout(() => refreshState(retries - 1), 2000);
      }
    }
  }, []);

  useEffect(() => {
    refreshState().finally(() => setIsInitialLoad(false));
  }, [refreshState]);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = localStorage.getItem('token');
        const storedUserJson = localStorage.getItem('user');
        const storedView = localStorage.getItem('view');

        if (token) {
          const data = await API.get('/api/login/me');
          if (data && data.user) {
            setCurrentUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            if (storedView && storedView !== 'LANDING') {
              setView(storedView);
            } else if (!data.user.role || data.user.role === UserRole.CUSTOMER) {
              setView('HISTORY');
            } else {
              setView('DASHBOARD');
            }
            return;
          }
        }

        if (storedUserJson) {
          const parsedUser = JSON.parse(storedUserJson);
          if (parsedUser && parsedUser.id && parsedUser.id !== 'guest') {
            setCurrentUser(parsedUser);
            if (storedView && storedView !== 'LANDING') {
              setView(storedView);
            } else if (!parsedUser.role || parsedUser.role === UserRole.CUSTOMER) {
              setView('HISTORY');
            } else {
              setView('DASHBOARD');
            }
          }
        }
      } catch (e) {
        console.error("Session restore error:", e);
      }
    };

    restoreSession();
  }, []);

  useEffect(() => {
    if (view) {
      localStorage.setItem('view', view);
    }
  }, [view]);

  const addAuditLog = useCallback(async (action: string, details?: string) => {
    if (!settings?.security?.auditLoggingEnabled) return;
    const newLog: AuditLog = {
      id: Math.random().toString(36).substr(2, 9),
      action,
      adminId: currentUser?.id || 'system',
      adminName: currentUser?.name || 'System',
      timestamp: Date.now(),
      details
    };
    
    const updatedSettings = { ...settings, auditLogs: [newLog, ...(settings.auditLogs || []).slice(0, 500)] };
    setSettings(updatedSettings);
    API.post('/api/seed', { settings: updatedSettings }).catch(()=>null);
  }, [currentUser, settings]);

  useEffect(() => {
    const handleOpenLogin = () => setShowLogin(true);
    window.addEventListener('open-login', handleOpenLogin);
    return () => window.removeEventListener('open-login', handleOpenLogin);
  }, []);

  const handleLogin = async (user: User, mode?: 'customer' | 'staff') => {
    const updatedUser = { ...user, lastLogin: Date.now() };
    setCurrentUser(updatedUser);
    setShowLogin(false);
    
    let targetView = 'HISTORY';
    const isStaffRole = updatedUser.role === UserRole.DBA || updatedUser.role === UserRole.WRITER;
    if (isStaffRole && mode === 'staff') {
      targetView = 'DASHBOARD';
    } else {
      targetView = 'HISTORY';
    }

    setView(targetView);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    localStorage.setItem('view', targetView);
    if (mode) {
      localStorage.setItem('loginMode', mode);
    }
    setIsMobileMenuOpen(false);
    addAuditLog('LOGIN', `Authorized access for ${user.email} in ${mode || 'customer'} mode`);
    await refreshState();
  };

  const handleCustomerLogin = async (user: User) => {
    if (user.role === UserRole.DBA || user.role === UserRole.WRITER) {
      alert("Access Denied: Staff accounts must use the Staff Login portal at the bottom of the page.");
      API.post('/api/login/logout', {}).catch(() => null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('view');
      return;
    }
    await handleLogin(user, 'customer');
  };

  const handleAdminLogin = async (user: User) => {
    if (user.role !== UserRole.DBA && user.role !== UserRole.WRITER) {
      alert("Access Denied: Customer accounts must use the Student Sign In portal.");
      API.post('/api/login/logout', {}).catch(() => null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('view');
      return;
    }
    await handleLogin(user, 'staff');
  };

  const handleLogout = () => {
    API.post('/api/login/logout', {}).catch(() => null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('view');
    addAuditLog('LOGOUT', `Session terminated for ${currentUser?.email}`);
    setCurrentUser(null);
    setView('LANDING');
    setIsMobileMenuOpen(false);
  };

  const currentRoleUser = useMemo(() => currentUser || { id: 'guest', name: 'Guest User', email: '', role: UserRole.CUSTOMER, profileImage: '', permissions: { canViewOrders: false, canUpdateStatus: false, canViewPayments: false, canManageColleges: false, canManageSettings: false, canViewAnalytics: false } }, [currentUser]);
  const isUnderMaintenance = settings.general?.maintenanceMode && currentRoleUser.role !== UserRole.DBA;
  
  const syncSettings = async (s: SystemSettings) => {
    try {
      await API.post('/api/seed', { settings: s });
      setSettings(s);
      addAuditLog('SETTINGS_UPDATE');
      return true;
    } catch(e: any) { console.error(e); }
    return false;
  };

  const isAdminView = currentRoleUser.role === UserRole.DBA || currentRoleUser.role === UserRole.WRITER;
  const isRightSidebar = effectiveDesign.sidebarPosition === 'right';

  useEffect(() => {
    if (!currentUser && view !== 'LANDING' && view !== 'APPLY' && !showLogin) {
      setShowLogin(true);
    }
  }, [currentUser, view, showLogin]);

  const checkAccess = (targetView: string) => {
  // If user is DBA, allow full access
  if (currentRoleUser.role === UserRole.DBA) return true;

  // Normalize writer tab aliases
  let viewKey = targetView;
  if (targetView === 'WRITER_CHAT') viewKey = 'CHAT';
  if (targetView === 'MY_PAYMENTS') viewKey = 'MY_PAYMENTS';
  if (targetView === 'MY_PROFILE') viewKey = 'PROFILE';

  const pageAccessMap = effectiveDesign.pageAccess || DEFAULT_DESIGN.pageAccess;
  const config = pageAccessMap[viewKey] || pageAccessMap[targetView];

  // Default allow if route isn't explicitly defined
  if (!config) return true;

  if (!config.enabled) return false;
  
  return config.allowedRoles ? config.allowedRoles.includes(currentRoleUser.role) : true;
};

  const authFetch = async (url: string, options: any = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const headers = options.headers;
    const body = options.body ? JSON.parse(options.body) : undefined;

    let data: any;
    if (method === 'GET') data = await API.get(url, headers);
    else if (method === 'POST') data = await API.post(url, body, headers);
    else if (method === 'PUT') data = await API.put(url, body, headers);
    else if (method === 'PATCH') data = await API.patch(url, body, headers);
    else if (method === 'DELETE') data = await API.delete(url, headers);

    return {
      ok: true,
      json: async () => data
    } as any;
  };

  const updateOrderStatus = async (id: string, status: OrderStatus, extra?: Partial<Order>) => {
    try {
      const order = orders.find(o => o.id === id);
      if (!order) return;

      const updated = await authFetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...extra })
      }).then(r => {
        if (!r.ok) return r.json().then((e: any) => { throw new Error(e.error) });
        return r.json();
      });

      setOrders(prev => prev.map(o => o.id === id ? updated : o));
      createNotification(order.userId, false, "Order Update", `Your order for ${order.subject} is now ${(status ?? "").replace(/_/g, ' ')}`);
      addAuditLog('ORDER_STATUS_UPDATE', `Order #${id} moved to ${status}`);
    } catch (e: any) {
      alert(e.message || "Failed to update order status");
    }
  };

  const acceptOrder = async (id: string) => {
    try {
      const updated = await authFetch(`/api/orders/${id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).then(r => {
        if (!r.ok) return r.json().then((e: any) => { throw new Error(e.error) });
        return r.json();
      });
      setOrders(prev => prev.map(o => o.id === id ? updated : o));
      addAuditLog('ORDER_ACCEPTED', `Writer accepted order #${id}`);
    } catch (e: any) {
      alert(e.message || "Failed to accept order");
    }
  };

  const rejectOrder = async (id: string, reason?: string) => {
    try {
      const updated = await authFetch(`/api/orders/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: reason ? JSON.stringify({ reason }) : undefined
      }).then(r => {
        if (!r.ok) return r.json().then((e: any) => { throw new Error(e.error) });
        return r.json();
      });
      setOrders(prev => prev.map(o => o.id === id ? updated : o));
      addAuditLog('ORDER_REJECTED', `Writer rejected/left order #${id}`);
    } catch (e: any) {
      alert(e.message || "Failed to reject order");
    }
  };

  const completeOrder = async (id: string) => {
    try {
      const updated = await authFetch(`/api/orders/${id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).then(r => {
        if (!r.ok) return r.json().then((e: any) => { throw new Error(e.error) });
        return r.json();
      });
      setOrders(prev => prev.map(o => o.id === id ? updated : o));
      addAuditLog('ORDER_COMPLETED', `Writer completed order #${id}`);
    } catch (e: any) {
      alert(e.message || "Failed to complete order");
    }
  };

  const onApproveApp = async (id: string) => {
    const a = applications.find(x => x.id === id);
    if (!a) return;

    try {
      await authFetch(`/api/applications/${id}`, { 
        method: 'PUT', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ status: 'APPROVED' }) 
      });
      await refreshState();
      addAuditLog('APP_APPROVED', `Writer Application approved for ${a.email}`);
    } catch(e: any) { console.error(e); }
  };

  const onRejectApp = async (id: string) => {
    try {
      await authFetch(`/api/applications/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'REJECTED' }) });
      await refreshState();
      addAuditLog('APP_REJECTED', `Application ${id} rejected`);
    } catch(e: any) { console.error(e); }
  };

  const onOrderPlaced = async (o: Order) => {
    try {
      const token = localStorage.getItem('token');
      const headers: any = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const uId = currentUser?._id || currentUser?.id;
      if (uId) headers['x-user-id'] = uId;
      if (currentUser?.email) headers['x-user-email'] = currentUser.email;
      if (currentUser?.role) headers['x-user-role'] = currentUser.role;

      const res = await fetch('/api/orders', { 
        method: 'POST', 
        headers, 
        credentials: 'include',
        body: JSON.stringify(o) 
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to create order");
      }
      await refreshState();
      createNotification(null, true, "New Order Received", `New order for ${o.subject} from ${o.userName}`);
      addAuditLog('ORDER_PLACED', `New job #${o.id}`);
    } catch(e: any) { 
      console.error(e); 
      alert(e.message || "Failed to place order"); 
    }
  };

  const onAddCollege = async (c: College) => {
    try {
      await fetch('/api/colleges', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
      await refreshState();
      addAuditLog('COLLEGE_ADDED', `New college added: ${c.name}`);
    } catch(e: any) { console.error(e); }
  };

  const addChatMessage = async (text: string) => {
    if (!currentUser) return;
    const newMessage: ChatMessage = { id: Math.random().toString(36).substr(2, 9), senderId: currentUser.id, senderName: currentUser.name, senderRole: currentUser.role, text, timestamp: Date.now() };
    const updatedSettings = { ...settings, chat: { ...settings.chat, messages: [...settings.chat.messages, newMessage] } };
    setSettings(updatedSettings);
    await fetch('/api/seed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ settings: updatedSettings }) });
  };

  if (isUnderMaintenance) {
    const generalData = settings.general as any;
    const mc = generalData?.emergencyContacts || {};
    const maintMessage = generalData?.maintenanceMessage || 'We are currently performing scheduled maintenance to improve your experience.';
    const maintReason = generalData?.maintenanceReason;
    const maintEndTime = generalData?.maintenanceEndTime;

    const formatMaintTime = (val: any) => {
      if (!val) return null;
      const d = new Date(val);
      if (isNaN(d.getTime())) return String(val);
      return d.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    };

    const formattedTime = formatMaintTime(maintEndTime);

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white p-12 rounded-3xl text-center space-y-6 max-w-lg border border-slate-200 shadow-xl">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-amber-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">System Maintenance Mode</h2>
          <p className="text-slate-600 font-medium text-sm leading-relaxed">{maintMessage}</p>
          {maintReason && <p className="text-xs text-slate-400 font-medium">Reason: {maintReason}</p>}
          {formattedTime && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                Estimated End Time: {formattedTime}
              </p>
            </div>
          )}
          {(mc.whatsappNumber || mc.whatsappLink || mc.supportEmail || mc.supportFormUrl) && (
            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-left">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mb-2">Emergency Contact Options</p>
              {mc.whatsappLink && <a href={mc.whatsappLink} target="_blank" rel="noreferrer" className="block text-sm font-bold text-emerald-600 text-center hover:underline">💬 WhatsApp: {mc.whatsappNumber || 'Chat with Support'}</a>}
              {!mc.whatsappLink && mc.whatsappNumber && <p className="text-sm font-bold text-emerald-600 text-center">💬 WhatsApp: {mc.whatsappNumber}</p>}
              {mc.supportEmail && <a href={`mailto:${mc.supportEmail}`} className="block text-sm font-bold text-blue-600 text-center hover:underline">✉️ Email: {mc.supportEmail}</a>}
              {mc.supportFormUrl && <a href={mc.supportFormUrl} target="_blank" rel="noreferrer" className="block text-sm font-bold text-indigo-600 text-center hover:underline">📋 Support Form</a>}
            </div>
          )}
          <div className="pt-2 flex flex-col gap-2">
            <button onClick={() => setShowLogin(true)} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors shadow-sm">
              DBA Portal Login (Bypass)
            </button>
          </div>
        </div>

        {showLogin && (
          <LoginScreen 
            onClose={() => setShowLogin(false)}
            onCustomerLogin={handleCustomerLogin}
            onAdminLogin={handleAdminLogin}
            salaries={salaries}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-all duration-200`}>
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/*" element={
          view !== 'LANDING' && view !== 'APPLY' ? (
            <div className={`flex min-h-screen ${isRightSidebar ? 'flex-row-reverse' : 'flex-row'}`}>
              {isMobile && (
                <button 
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg shadow-lg border border-slate-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                  </svg>
                </button>
              )}
    
              <div className="fixed top-4 right-4 z-[60]">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 bg-white text-slate-700 rounded-full shadow-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {notifications.filter(n => (!n.isRead && (n.isGlobal || n.targetUserId === currentRoleUser.id))).length > 0 && (
                    <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
                  )}
                </button>
                {showNotifications && (
                   <div className="absolute top-12 right-0 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-96">
                     <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h3 className="font-bold text-slate-900">Notifications</h3>
                        <button 
                          onClick={() => {
                            fetch(`/api/notifications/readAll/${currentRoleUser.id}`, { method: 'PUT' });
                            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
                          }}
                          className="text-xs text-blue-600 font-semibold hover:underline"
                        >
                          Mark all as read
                        </button>
                     </div>
                     <div className="flex-1 overflow-y-auto w-full">
                        {notifications.filter(n => n.isGlobal || n.targetUserId === currentRoleUser.id).length === 0 ? (
                          <p className="p-4 text-center text-slate-500 text-sm">No notifications yet.</p>
                        ) : (
                          notifications.filter(n => n.isGlobal || n.targetUserId === currentRoleUser.id).sort((a,b)=>b.timestamp-a.timestamp).map(n => (
                            <div key={n.id} className={`p-4 border-b border-slate-50 w-full hover:bg-slate-50 cursor-pointer ${n.isRead ? 'opacity-60' : 'bg-blue-50/30'}`} onClick={() => {
                               fetch(`/api/notifications/${n.id}/read`, { method: 'PUT' });
                               setNotifications(notifications.map(x => x.id === n.id ? { ...x, isRead: true } : x));
                            }}>
                              <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                              <p className="text-[10px] text-slate-400 mt-2">{new Date(n.timestamp).toLocaleString()}</p>
                            </div>
                          ))
                        )}
                     </div>
                   </div>
                )}
              </div>
              
              {isMobile && isMobileMenuOpen && (
                <div 
                  className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
                  onClick={() => setIsMobileMenuOpen(false)}
                />
              )}
    
              <Sidebar 
                user={currentRoleUser} 
                activeTab={view} 
                setActiveTab={(v) => {
                  if (checkAccess(v)) {
                    setView(v);
                    setIsMobileMenuOpen(false);
                  } else {
                    alert("Access Restricted");
                  }
                }} 
                onLogout={handleLogout}
                onLoginClick={() => setShowLogin(true)}
                onHomeClick={() => { setView('LANDING'); setIsMobileMenuOpen(false); }}
                sidebarWidth={effectiveDesign.sidebarWidth || DEFAULT_DESIGN.sidebarWidth}
                isOpen={!isMobile || isMobileMenuOpen}
                isMobile={isMobile}
                settings={settings}
              />
              <main 
                className="flex-1 transition-all duration-200 min-h-screen" 
                style={{ 
                  marginLeft: (isMobile || isRightSidebar) ? '0' : `${effectiveDesign.sidebarWidth || DEFAULT_DESIGN.sidebarWidth}px`,
                  marginRight: (isMobile || !isRightSidebar) ? '0' : `${effectiveDesign.sidebarWidth || DEFAULT_DESIGN.sidebarWidth}px`,
                  padding: isMobile ? '80px 16px 16px' : `var(--page-padding)` 
                }}
              >
                {isAdminView ? (
                  <AdminDashboard 
                    admin={currentUser!} 
                    orders={orders} 
                    colleges={colleges} 
                    pricing={settings.pricingEngine as any} 
                    applications={applications}
                    salaries={salaries}
                    upiId={settings.payment.upiId}
                    qrCode={settings.payment.qrCodeUrl}
                    commissionPct={settings.economics?.writerPayoutPct || 40}
                    websiteName={settings.general?.websiteName || "AssignServiceHub"}
                    maintenanceMode={settings.general?.maintenanceMode || false}
                    settings={settings}
                    setSettings={syncSettings as any}
                    updateOrderStatus={updateOrderStatus}
                    acceptOrder={acceptOrder}
                    rejectOrder={rejectOrder}
                    completeOrder={completeOrder}
                    onApproveApp={onApproveApp}
                    onRejectApp={onRejectApp}
                    onLogout={handleLogout}
                    setView={(v) => checkAccess(v) ? setView(v) : alert("Access Restricted")}
                    activeTab={view}
                    refreshState={refreshState}
                    adminUsers={adminUsers}
                    setAdminUsers={setAdminUsers}
                    setOrders={setOrders}
                    setApplications={setApplications}
                    setSalaries={setSalaries}
                    setColleges={setColleges}
                    setPricing={(p) => syncSettings({...settings, pricingEngine: p as any})}
                    setGlobalUpi={(u) => syncSettings({...settings, payment: {...settings.payment, upiId: u}})}
                    setGlobalQr={(q) => syncSettings({...settings, payment: {...settings.payment, qrCodeUrl: q}})}
                    setCommissionPct={(p) => syncSettings({...settings, economics: {...settings.economics, writerPayoutPct: p}})}
                    setWebsiteName={(n) => syncSettings({...settings, general: {...settings.general, websiteName: n}})}
                    setMaintenanceMode={(m) => syncSettings({...settings, general: {...settings.general, maintenanceMode: m}})}
                    onApproveCollege={async (id) => {
                       await API.put(`/api/colleges/${id}`, { isApproved: true });
                       refreshState();
                    }}
                    onRefresh={refreshState}
                    maintenanceLogs={maintenanceLogs}
                    onUpdateAdminPassword={async (uid, pass) => {
                       await API.put(`/api/users/${uid}`, { password: pass, mustChangePassword: false });
                       refreshState();
                    }}
                    onUpdateDob={async (uid, dob) => {
                       await API.put(`/api/users/${uid}`, { dob });
                       refreshState();
                    }}
                    onResetAdmin={async (uid) => {
                       await API.put(`/api/users/${uid}`, { isFirstLogin: true, mustChangePassword: true });
                       refreshState();
                    }}
                    onUpdateBankDetails={async (d) => {
                       if (currentUser) {
                         await API.put(`/api/users/${currentUser.id}`, { bankDetails: d });
                         refreshState();
                       }
                    }}
                    addChatMessage={addChatMessage}
                    addOrderMessage={async (orderId, text, sender) => {
                      const newMsg: ChatMessage = { id: Math.random().toString(36).substr(2, 9), senderId: sender.id, senderName: sender.name, senderRole: sender.role, text, timestamp: Date.now() };
                      const order = orders.find(o => o.id === orderId);
                      if (order) {
                        await API.put(`/api/orders/${orderId}`, { messages: [...(order.messages || []), newMsg] });
                        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, messages: [...(o.messages || []), newMsg] } : o));
                      }
                    }}
                  />
                ) : (
                  <UserDashboard 
                    user={currentUser!} 
                    orders={orders} 
                    colleges={colleges} 
                    pricing={settings.pricingEngine as any} 
                    upiId={settings.payment.upiId}
                    qrCode={settings.payment.qrCodeUrl}
                    onOrderPlaced={onOrderPlaced} 
                    onApply={async (a) => {
                        await API.post('/api/applications', a);
                        refreshState();
                        addAuditLog('WRITER_APPLICATION', `Application from ${a.email}`);
                     }}
                     onAddCollege={onAddCollege}
                     onDeleteOrder={async (id) => {
                       try {
                         await API.delete(`/api/orders/${id}`);
                         setOrders(prev => prev.filter(o => o.id !== id));
                         addAuditLog('ORDER_DELETED', `Order #${id} deleted by user`);
                       } catch (err: any) {
                         alert(err.message || "Failed to delete order");
                       }
                     }}
                     view={view as any}
                     setView={(v) => checkAccess(v) ? setView(v) : alert("Access Restricted")}
                     settings={settings}
                     refreshState={refreshState}
                     addOrderMessage={async (orderId, text, sender) => {
                       const newMsg: ChatMessage = { id: Math.random().toString(36).substr(2, 9), senderId: sender.id, senderName: sender.name, senderRole: sender.role, text, timestamp: Date.now() };
                       const order = orders.find(o => o.id === orderId);
                       if (order) {
                         await API.put(`/api/orders/${orderId}`, { messages: [...(order.messages || []), newMsg] });
                         setOrders(prev => prev.map(o => o.id === orderId ? { ...o, messages: [...(o.messages || []), newMsg] } : o));
                       }
                     }}
                  />
                )}
              </main>
            </div>
          ) : view === 'APPLY' ? (
            <ApplyScreen 
              colleges={colleges}
              onBack={() => setView(currentUser ? 'ORDER' : 'LANDING')} 
              onSubmit={async (app) => { 
                 try {
                   await API.post('/api/applications', app);
                   await refreshState();
                 } catch (e: any) {
                   console.error("Failed to submit application via API", e);
                   setApplications(prev => [app, ...prev]);
                 }
                 addAuditLog('WRITER_APPLICATION', `Application from ${app.email}`);
                 setView(currentUser ? 'ORDER' : 'LANDING'); 
              }}
              onAddCollege={(c: College) => setColleges(prev => [...prev, c])}
            />
          ) : (
            <LandingPage 
              onAdminLogin={handleAdminLogin} 
              onCustomerLogin={handleCustomerLogin} 
              onJoinClick={() => setView('APPLY')} 
              settings={settings} 
              users={adminUsers}
              colleges={colleges}
              maintenanceMode={settings.general?.maintenanceMode || false}
              onAddCollege={(c) => { setColleges(prev => [...prev, c]); addAuditLog('COLLEGE_ADDED', `New college added: ${c.name}`); }}
            />
          )
        } />
      </Routes>

      {showLogin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => {
             setShowLogin(false);
             if (!currentUser && view !== 'LANDING') setView('LANDING');
           }}></div>
            <LoginScreen 
              onLogin={handleCustomerLogin} 
              onClose={() => {
                setShowLogin(false);
                if (!currentUser && view !== 'LANDING') setView('LANDING');
              }} 
              adminUsers={adminUsers} 
              colleges={colleges} 
              onAddCollege={(c: College) => setColleges(prev => [...prev, c])}
              maintenanceMode={settings.general?.maintenanceMode || false}
            />
        </div>
      )}
    </div>
  );
};

export default App;