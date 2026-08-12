export enum UserRole {
  DBA = 'DBA',
  WRITER = 'WRITER',
  CUSTOMER = 'CUSTOMER'
}

export interface ServicePricing {
  id: string;
  name: string;
  priceType: 'PER_PAGE' | 'FIXED';
  price: number;
  isActive: boolean;
  // Paper Pricing
  paperPricingEnabled: boolean;
  paperPricePerPage: number;
  // Material Cost
  materialCostEnabled: boolean;
  materialName: string;
  materialCost: number;
  // Urgency Charge
  urgencyChargeEnabled: boolean;
  urgencyCharge: number;
}

export interface PricingEngineConfig {
  services: ServicePricing[];
  updatedAt: number;
}

export interface PricingSnapshot {
  serviceId: string;
  serviceLabel: string;
  priceType: 'PER_PAGE' | 'FIXED';
  basePrice: number;
  pageCount: number;
  paperCost: number; // Original
  paperCharge: number; // New
  paperPricePerPage?: number;
  materialCost: number;
  materialName?: string; // New
  urgencyCharge: number;
  couponDiscount: number;
  finalTotal: number;
}

export type IndianRupee = number;

export enum OrderStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  ORDER_ACCEPTED = 'ORDER_ACCEPTED',
  WRITER_ASSIGNED = 'WRITER_ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  DELIVERED = 'DELIVERED',
  WAITING_CUSTOMER_CONFIRMATION = 'WAITING_CUSTOMER_CONFIRMATION',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED'
}

export interface OrderTimeline {
  status: OrderStatus;
  updatedBy: string;
  updatedById: string;
  timestamp: number;
  remarks?: string;
}

export interface AuditLog {
  id: string;
  action: string;
  adminId: string;
  adminName: string;
  timestamp: number;
  details?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: number;
  attachmentUrl?: string;
  attachmentName?: string;
  read?: boolean;
}

export interface AttachmentFile {
  id: string;
  name: string;
  url: string;
  size: number;
  mimeType: string;
}

export interface OrderChatMessage {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  writerId?: string;
  text: string;
  attachments: AttachmentFile[];
  isDeliveryFile?: boolean;
  createdAt: number;
  readBy: string[];
}

export interface WriterCommunityChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  writerId?: string;
  avatarUrl?: string;
  text: string;
  attachments: AttachmentFile[];
  isPinned?: boolean;
  pinnedBy?: string;
  replyTo?: {
    messageId: string;
    senderName: string;
    text: string;
  };
  createdAt: number;
  readBy: string[];
}

export interface PageDesignConfig {
  fontFamilyHeading?: string;
  fontFamilyBody?: string;
  fontSizeBase?: number;
  fontWeightBase?: number;
  letterSpacing?: number;
  lineHeight?: number;
  backgroundColor?: string;
  textColor?: string;
  buttonColor?: string;
  borderColor?: string;
  surfaceColor?: string;
  borderRadius?: number;
  padding?: number;
  shadowDepth?: 'none' | 'soft' | 'medium' | 'heavy';
}

export interface PageAccessControl {
  enabled: boolean;
  allowedRoles: UserRole[];
}

export interface DesignConfig {
  fontFamilyHeading: string;
  fontFamilyBody: string;
  fontFamilyNav: string;
  fontSizeBase: number;
  fontSizeMobile: number;
  fontWeightBase: number;
  fontWeightHeading: number;
  letterSpacing: number;
  lineHeight: number;
  textSmoothing: boolean;
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    accent: string;
    border: string;
    success: string;
    warning: string;
    error: string;
    sidebar: string;
    header: string;
  };
  layoutMode: 'compact' | 'comfortable' | 'spacious';
  borderRadius: number;
  sidebarWidth: number;
  sidebarPosition: 'left' | 'right';
  headerHeight: number;
  pagePadding: number;
  cardSpacing: number;
  shadowDepth: 'none' | 'soft' | 'medium' | 'heavy';
  pageOverrides: Record<string, PageDesignConfig>;
  pageAccess: Record<string, PageAccessControl>;
  animationIntensity: 'none' | 'low' | 'medium' | 'high';
  transitionDuration: number;
  easingStyle: string;
  visibility: {
    showDashboardWidgets: boolean;
    showRevenueCharts: boolean;
    showPayoutCharts: boolean;
    showEmptyStateIcons: boolean;
    showSkeletonScreens: boolean;
  };
  highContrast: boolean;
  reducedMotion: boolean;
  increasedClickableArea: boolean;
  focusOutlineVisible: boolean;
}

export interface PayoutRecord {
  id: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  status: 'PENDING' | 'PAID';
  timestamp: number;
  method: string;
}

export interface SystemSettings {
  general: {
    websiteName: string;
    logoUrl: string;
    supportEmail: string;
    supportPhone: string;
    maintenanceMode: boolean;
    allowNewOrders: boolean;
    allowApplications: boolean;
    collegeApprovalNotification: boolean;
    blockNewRegistrations?: boolean;
    enableNotifications?: boolean;
    maintenanceEndTime?: string | number;
    maintenanceReason?: string;
    maintenanceMessage?: string;
    maintenanceHistory?: any[];
    emergencyContacts?: {
      whatsappNumber?: string;
      whatsappLink?: string;
      supportEmail?: string;
      supportFormUrl?: string;
    };
  };
  design: DesignConfig;
  orderControl: {
    pauseOrders: boolean;
    maxOrdersPerDay: number;
    maxOrdersPerCollege: number;
    allowMultiplePerDay: boolean;
    minDeadlineDays: number;
    defaultStatus: OrderStatus;
    urgencyChargeEnabled: boolean;
    urgencyChargeAmount: number;
    autoCloseDays: number;
    requirePaymentBeforeSubmission: boolean;
    autoLockHours: number;
  };
  displayControl: {
    customLabels: Record<string, string>;
    visibleAssignmentTypes: string[];
  };
  userData: {
    autoFillEnabled: boolean;
    allowEditAutoFill: boolean;
    enforceGmailOnly: boolean;
    enforceNumericPhone: boolean;
    showOrderHistory: boolean;
    enforceDeadlineValidation: boolean;
  };
  payment: {
    upiId: string;
    qrCodeUrl: string;
    qrEnabled: boolean;
    manualUpiEnabled: boolean;
    proofMandatory: boolean;
    verificationMode: 'MANUAL' | 'AUTO';
    timeoutMinutes: number;
    refundEnabled: boolean;
    paymentWaitingTime: number;
    accountHolder?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  finance: {
    adminCommissionPct: number;
    payoutHistory: PayoutRecord[];
  };
  economics: {
    globalCommissionPct: number;
    pauseSalaryCalc: boolean;
    writerPayoutPct: number;
    adminPayoutPct: number;
    sharingConfig: {
      headAdminPct: number;
      collegeAdminPct: number;
    };
    writerShare?: number;
    dbaShare?: number;
    updatedBy?: string;
    updatedAt?: string;
  };
  recruitment: {
    joinFormEnabled: boolean;
    requireHandwriting: boolean;
    autoApproveApplications: boolean;
    requireUpiForSalary: boolean;
  };
  writerMgmt: {
    allowSelfUpload: boolean;
    maxTasksPerWriter: number;
    lockAfterIncomplete: number;
  };
  fileUpload: {
    allowedTypes: string[];
    maxSizeMB: number;
    allowMultiple: boolean;
    autoDeleteFiles: boolean;
  };
  branding: {
    homepageHeadline: string;
    serviceDescription: string;
    footerText: string;
  };
  security: {
    twoFactor: boolean;
    sessionTimeoutMinutes: number;
    lockAccountAfterFailedAttempts: number;
    auditLoggingEnabled: boolean;
    forcePasswordChangeOnFirstLogin: boolean;
    defaultAdminPassword: string;
    forcePasswordResetAll: boolean;
    otp: {
      mode: 'EMAIL' | 'PHONE' | 'BOTH';
      length: number;
      expiryMinutes: number;
      maxAttempts: number;
      resendCooldownSeconds: number;
      registrationEnabled: boolean;
      forgotPasswordEnabled: boolean;
    };
  };
  chat: {
    messages: ChatMessage[];
  };
  pricingEngine: PricingEngineConfig;
  dataRetention?: any;
  announcements?: Announcement[];
  countdownOffers?: CountdownOffer[];
  auditLogs: AuditLog[];
}

export interface UserPermissions {
  canViewOrders: boolean;
  canUpdateStatus: boolean;
  canViewPayments: boolean;
  canManageColleges: boolean;
  canManageSettings: boolean;
  canViewAnalytics: boolean;
}

export interface User {
  _id?: string;
  id: string;
  userId?: string; // New sequential format e.g. SRMU001
  adminId?: string; // Generated ID like SRMAP01 or SRMU001
  name: string;
  email: string;
  role: UserRole;
  collegeId?: string;
  collegeName?: string;
  password?: string;
  upiId?: string;
  qrCodeUrl?: string;
  bankDetails?: string;
  dob?: string; // YYYY-MM-DD
  phone?: string;
  mobile?: string;
  createdAt?: number;
  isFirstLogin?: boolean;
  status?: 'active' | 'inactive';
  lastLogin?: number;
  mustChangePassword?: boolean;
  permissions?: UserPermissions;
  hiddenOrders?: string[];
  skills?: string[];
  // New auth fields
  emailVerified?: boolean;
  phoneVerified?: boolean;
  accountStatus?: 'PENDING' | 'ACTIVE' | 'VERIFIED' | 'LOCKED';
  failedLoginAttempts?: number;
  otp?: string;
  otpExpiry?: number;
  otpMethod?: 'email' | 'phone';
  refreshToken?: string;
  updatedAt?: number;
}

export interface College {
  id: string;
  name: string;
  shortName: string; // Used for Admin ID generation
  adminName?: string;
  adminEmail?: string;
  adminId?: string;
  status: 'active' | 'inactive';
  addedDate?: string;
  isApproved: boolean;
  isFrozen: boolean;
}

export interface ServicePrice {
  base: number;
  urgency: number;
}

export type AssignmentPricing = Record<string, ServicePrice>;

export interface Campaign {
  id: string;
  name: string;
  discountPercentage: number;
  totalCoupons: number;
  remainingCoupons: number;
  expiryDate: number;
  isActive: boolean;
  createdAt: number;
}

export interface ClaimedCoupon {
  id: string;
  campaignId: string;
  campaignName: string;
  discountPercentage: number;
  userId: string;
  status: 'AVAILABLE' | 'USED';
  claimedAt: number;
  usedAt?: number;
  orderId?: string;
}

export interface Coupon {
  id: string;
  couponCode: string;
  title: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscount?: number;
  applicableServices: string[];
  applicableColleges: string[];
  usageLimit: number;
  usedCount: number;
  oneTimePerCustomer: boolean;
  expiryDate: number;
  startDate: number;
  isActive: boolean;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Order {
  id: string;
  orderId?: string;
  collegePrefix?: string;
  orderSequence?: number;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  collegeId: string;
  collegeName: string;
  customCollegeName?: string;
  subject: string;
  assignmentType: string;
  customServiceLabel?: string;
  deadline: string;
  description: string;
  files?: string[];
  amount: number;
  status: OrderStatus;
  createdAt: number;
  writerId?: string;
  writerCollegeId?: string;
  currentOwnerId?: string;
  ownershipHistory?: { ownerId: string; assignedAt: number; leftAt?: number; leaveReason?: string; }[];
  acceptanceTime?: number;
  leaveReason?: string;
  reassignmentHistory?: { fromWriterId?: string; toWriterId: string; reassignedAt: number; reason?: string; }[];
  paymentVerification?: { verifiedBy: string; verifiedAt: number; isValid: boolean; reason?: string; };
  completedFiles?: string[];
  workingFiles?: string[];
  deliveryNotes?: string;
  deliveryHistory?: {
    deliveredAt: number;
    files: string[];
    notes: string;
    deliveredBy: string;
    deliveredById: string;
  }[];
  revisions?: {
    id: string;
    reason: string;
    requestedBy: string;
    requestedById: string;
    requestedAt: number;
    status: 'PENDING' | 'RESOLVED';
    files?: string[];
    resolvedAt?: number;
    resolutionNotes?: string;
  }[];
  activityLogs?: {
    id: string;
    action: string;
    previousStatus?: string;
    newStatus?: string;
    performedBy: string;
    userRole: UserRole | string;
    timestamp: number;
    remarks?: string;
  }[];
  deliveryTime?: number;
  isUrgent?: boolean;
  adminMessage?: string;
  messages?: ChatMessage[];
  paymentProofUrl?: string;
  paymentScreenshotUrl?: string;
  transactionId?: string;
  paymentMethod?: string;
  paymentTime?: number;
  statusHistory?: { status: OrderStatus; timestamp: number }[];
  timeline: OrderTimeline[];
  pricingSnapshot?: PricingSnapshot;
  rejectedBy?: string[]; // Array of writer IDs who rejected this order
  couponCode?: string;
  discountAmount?: number;
  originalAmount?: number;
  finalAmount?: number;
  couponId?: string;
  // Pricing Breakdown
  needHardCopy?: boolean;
  hardCopyPages?: number;
  paperPricePerPage?: number;
  paperCharge?: number;
  needMaterial?: boolean;
  materialName?: string;
  materialCost?: number;
  urgencyCharge?: number;
  finalDueAmount?: number;
  // Commission & Earnings
  totalAmount?: number;
  writerPercentage?: number;
  dbaPercentage?: number;
  writerShare?: number;
  dbaShare?: number;
  writerEarnings?: number;
  dbaEarnings?: number;
  paymentStatus?: string;
  salaryStatus?: string;
  finalFileUrl?: string;
  deadlineTime?: string;
  // New fields for delivery confirmation workflow
  assignmentFiles?: string[];
  proofFiles?: string[];
  proofImages?: string[];
  deliveryMethod?: string;
  deliveryProofVerified?: boolean;
  deliveryProofVerifiedAt?: number;
  customerConfirmed?: boolean;
  customerConfirmedAt?: number;
  customerConfirmedBy?: string;
  salaryReleased?: boolean;
  salaryReleasedAt?: number;
  completedByRole?: 'WRITER' | 'DBA';
  completedById?: string;
  completedAt?: number;
  receivedIP?: string;
  receivedDevice?: string;
}

export interface WriterPaymentDetails {
  id: string;
  writerId: string;
  writerUserId?: string;
  writerName?: string;
  collegeId?: string;
  collegeName?: string;
  upiEnabled?: boolean;
  upiId?: string;
  bankEnabled?: boolean;
  accountHolderName?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  qrEnabled?: boolean;
  qrImageUrl?: string;
  preferredMethod: 'UPI' | 'BANK' | 'QR';
  isVerified: boolean;
  createdAt: number;
  updatedAt: number;
}

export enum WriterPaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED'
}

export interface WriterPayment {
  id: string;
  paymentId: string;
  writerId: string;
  writerUserId?: string;
  userId?: string;
  writerName: string;
  userName?: string;
  collegeId: string;
  collegeName: string;
  month: string; // e.g. "July"
  year: number; // e.g. 2026
  completedOrders: number;
  totalSalary: number;
  paidAmount: number;
  pendingAmount: number;
  transactionId?: string;
  paymentMethod?: string;
  paymentStatus: WriterPaymentStatus;
  paymentDate?: number;
  paidBy?: string;
  remarks?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SalaryLog {
  id: string;
  userId: string;
  userName: string;
  collegeId: string;
  amount: number;
  orderId?: string;
  paidStatus: 'PENDING' | 'PAID' | 'COMPLETED' | 'REJECTED';
  timestamp: number;
  proofUrl?: string;
  paymentMethod?: string;
  paymentDetails?: string;
}

export interface Application {
  id: string;
  name: string;
  email: string;
  contact: string;
  college: string;
  motivation: string;
  handwritingSampleUrl?: string;
  resumeUrl?: string;
  additionalFiles?: { name: string; url: string }[];
  skills?: string[];
  upiId?: string;
  dob?: string; // YYYY-MM-DD
  phone?: string;
  mobile?: string;
  adminId?: string;
  department?: string;
  year?: string;
  aboutMe?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  timestamp: number;
}

export interface Announcement {
  id: string;
  headline: string;
  content: string;
  level: 'info' | 'warning' | 'error' | 'success';
  audience: 'ALL' | 'CUSTOMERS' | 'WRITERS' | 'COLLEGE_ADMINS' | 'DBA_ADMINS';
  targetPages: string[];
  pinToTop: boolean;
  dismissible: boolean;
  isActive: boolean;
  startDate?: number;
  expiryDate?: number;
  createdBy: string;
  createdAt: number;
}

export interface CountdownOffer {
  id: string;
  headline: string;
  subtitle: string;
  discountCallout: string;
  bannerImageUrl?: string;
  startDate: number;
  expiryDate: number;
  applicableServices: string[];
  isActive: boolean;
  createdBy: string;
  createdAt: number;
}
