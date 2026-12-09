export type ShopContent = Record<string, string>;

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  productCount?: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  story: string;
  ingredients: string;
  allergens: string;
  priceCents: number;
  stock: number;
  imagePath: string;
  weightGrams: number | null;
  cocoaPercent: number | null;
  featured: boolean;
  isExample: boolean;
  draft?: boolean;
  category: { id: string; slug: string; name: string };
  active?: boolean;
  categoryId?: string;
  sortOrder?: number;
};

export type QuoteItem = {
  slug: string;
  name: string;
  imagePath: string;
  unitPriceCents: number;
  quantity: number;
  stock: number;
  lineCents: number;
};

export type PaymentMethodInfo = {
  provider: string;
  mode: 'mock' | 'live' | 'unavailable';
  label: string;
};

export type OrderView = {
  number: string;
  publicToken: string;
  email: string;
  customerName: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfillment: string;
  subtotalCents: number;
  totalCents: number;
  provider: string;
  providerMode: string;
  createdAt: string;
  items: Array<{ name: string; unitPriceCents: number; quantity: number; lineCents: number }>;
};

export type PaymentStart = {
  method: string;
  provider: string;
  mode: 'mock' | 'live';
  kind: 'mock' | 'redirect' | 'form' | 'instructions';
  redirectUrl?: string;
  form?: { action: string; fields: Record<string, string> };
  instructions?: {
    iban: string;
    accountHolder: string;
    bankName: string;
    reference: string;
    amountCents: number;
  };
};
