export interface User {
  id: number;
  uid: string;
  email: string;
  displayName?: string;
  photoUrl?: string;
  role: 'donor' | 'admin' | 'manager';
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  title: string;
  slug: string;
  category: string;
  shortDesc: string;
  storyHtml: string;
  targetAmount: number;
  collectedAmount: number;
  donorCount: number;
  daysLeft: number;
  endDate: string;
  imageUrl: string;
  galleryImages: string[];
  organizer: {
    name: string;
    isVerified: boolean;
    avatarUrl: string;
    badge: string;
  };
  isVerified: boolean;
  isFeatured: boolean;
  status: 'active' | 'completed' | 'urgent';
  location: string;
  updates: any[];
  createdAt: string;
  updatedAt: string;
}

export interface Donation {
  id: string;
  invoiceCode: string;
  campaignId: string;
  campaignTitle: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  isAnonymous: boolean;
  amount: number;
  uniqueCode: number;
  totalAmount: number;
  paymentMethod: string;
  paymentChannelId: string;
  paymentChannelName: string;
  paymentStatus: 'pending' | 'success' | 'expired' | 'failed';
  doa?: string;
  paymentDetails: any;
  createdAt: string;
  paidAt?: string;
}

export interface Disbursement {
  id: string;
  receiptNumber: string;
  campaignId: string;
  campaignTitle: string;
  category: string;
  title: string;
  amount: number;
  date: string;
  recipient: string;
  location: string;
  description: string;
  proofImages: string[];
  status: 'verified' | 'in_progress';
  verifiedBy: string;
  auditNotes?: string;
  createdAt: string;
}

export interface DonorPrayer {
  id: string;
  donationId: string;
  donorName: string;
  campaignTitle: string;
  amount: number;
  doa: string;
  likesCount: number;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  appTagline: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBannerUrl: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  qrisStaticUrl: string;
  qrisImageUrl?: string;
  qrisNmid?: string;
  qrisMerchantName?: string;
  isPaymentGatewayEnabled?: boolean;
  activePaymentGateway?: 'midtrans' | 'xendit' | 'tripay' | 'duitku' | 'manual';
  paymentGatewayMode?: 'sandbox' | 'production';
  midtransClientKey?: string;
  midtransServerKey?: string;
  midtransMerchantId?: string;
  xenditPublicKey?: string;
  xenditSecretKey?: string;
  xenditWebhookToken?: string;
  tripayApiKey?: string;
  tripayPrivateKey?: string;
  tripayMerchantCode?: string;
  duitkuMerchantCode?: string;
  duitkuApiKey?: string;
  enabledPaymentChannels?: string[];
  gasWebhookUrl: string;
  isGasSyncEnabled: boolean;
  aboutText: string;
  operationalDeductionPercent?: number;
  bankAccounts: {
    id: string;
    bank: string;
    accountNumber: string;
    accountHolder: string;
    logo: string;
  }[];
  adminPin: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  whatsappPopupEnabled: boolean;
  whatsappAutoNotifyAdmin: boolean;
  faviconUrl?: string;
  pwaIcon192Url?: string;
  pwaIcon512Url?: string;
  appleTouchIconUrl?: string;
}
