import { AssignmentPricing, College, User, UserRole } from './types';

export const UPI_ID = '9493442754@fam';
export const QR_CODE_URL = 'https://i.ibb.co/3sS7K8L/qr-new.png';

export const BUSINESS_NAME = 'AssignServiceHub';
export const DOMAIN_NAME = 'assignservicehub.com';

export const INITIAL_COLLEGES: College[] = [
  { 
    id: '1', 
    name: 'SRM University AP', 
    shortName: 'SRMAP',
    adminName: 'Admin', 
    adminEmail: 'admin@srmap.edu.in', 
    status: 'active', 
    addedDate: '2024-01-01',
    isApproved: true,
    isFrozen: false
  },
  { 
    id: '2', 
    name: 'VIT University', 
    shortName: 'VIT',
    adminName: 'Admin', 
    adminEmail: 'admin@vit.edu.in', 
    status: 'active', 
    addedDate: '2024-01-01',
    isApproved: true,
    isFrozen: false
  }
];

export const INITIAL_PRICING: AssignmentPricing = {
  'Hard Copy': { base: 500, urgency: 150 },
  'Soft Copy': { base: 300, urgency: 100 },
  'Record Writing': { base: 800, urgency: 200 },
  'Notes Writing': { base: 400, urgency: 120 },
  'Other': { base: 500, urgency: 150 }
};

export const INITIAL_PRICING_ENGINE = {
  services: [
    { id: '1', name: 'Assignment Soft Copy', priceType: 'PER_PAGE' as const, price: 10, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialName: '', materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
    { id: '2', name: 'Assignment Hard Copy', priceType: 'PER_PAGE' as const, price: 10, isActive: true, paperPricingEnabled: true, paperPricePerPage: 2, materialCostEnabled: false, materialName: '', materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
    { id: '3', name: 'Record Writing', priceType: 'PER_PAGE' as const, price: 15, isActive: true, paperPricingEnabled: true, paperPricePerPage: 1, materialCostEnabled: true, materialName: 'Record Book', materialCost: 120, urgencyChargeEnabled: true, urgencyCharge: 200 },
    { id: '4', name: 'Notes Writing', priceType: 'PER_PAGE' as const, price: 12, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: true, materialName: 'Notebook', materialCost: 80, urgencyChargeEnabled: true, urgencyCharge: 120 },
    { id: '5', name: 'Research Paper', priceType: 'FIXED' as const, price: 500, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialName: '', materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
    { id: '6', name: 'Project', priceType: 'FIXED' as const, price: 1000, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialName: '', materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
  ],
  updatedAt: Date.now(),
};

export const DBA_CREDENTIALS = {
  email: 'mhdrihan2007@gmail.com',
  password: 'Rehan@2007'
};

export const HEAD_DBA: User = {
  id: 'main-head',
  adminId: 'HEAD01',
  name: 'Anantapuramu Mohammad Rehan',
  email: DBA_CREDENTIALS.email,
  role: UserRole.DBA,
  password: DBA_CREDENTIALS.password,
  permissions: {
    canViewOrders: true,
    canUpdateStatus: true,
    canViewPayments: true,
    canManageColleges: true,
    canManageSettings: true,
    canViewAnalytics: true
  }
};
