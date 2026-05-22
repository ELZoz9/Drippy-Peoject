export type SellerStats = {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  lowStockItems: number;
};

export type SellerProfile = {
  id: number;
  userId: number;
  storeName: string;
  description?: string | null;
  logoUrl?: string | null;
  phone?: string | null;
  status: string;
  createdAt?: string;
  brand?: {
    id: number;
    name: string;
    slug?: string | null;
    logoUrl?: string | null;
    coverImageUrl?: string | null;
    description?: string | null;
    isFeatured?: number | boolean;
    isActive?: number | boolean;
  } | null;
};

export type SellerProduct = {
  id: number;
  sellerId?: number | null;
  name: string;
  slug?: string | null;
  sku?: string | null;
  description?: string | null;
  department?: string | null;
  season?: string | null;
  fitType?: string | null;
  fit_type?: string | null;
  productKind?: string | null;
  product_kind?: string | null;
  stretchLevel?: string | null;
  stretch_level?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  parentCategoryId?: number | null;
  parentCategoryName?: string | null;
  brandId?: number | null;
  brandName?: string | null;
  basePrice: number;
  compareAtPrice?: number | null;
  status: string;
  createdAt?: string;
  mainImage?: string | null;
  image?: string | null;
  galleryCount?: number;
  sizes?: string[];
  colors?: string[];
  totalStock?: number;
  variantCount?: number;
};

export type SellerProductImage = {
  id: number;
  imageUrl: string;
  isMain: number | boolean;
  sortOrder: number;
  createdAt?: string;
};

export type SellerVariant = {
  id: number;
  productId?: number;
  sku?: string | null;
  size?: string | null;
  color?: string | null;
  price?: number | null;
  stock: number;
  isActive: number | boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type SellerSizeChartMeasurement = {
  id?: number;
  sizeChartRowId?: number;
  measurement_key: string;
  measurement_label: string;
  value_cm?: number | null;
  sort_order: number;
  createdAt?: string;
  updatedAt?: string;
};

export type SellerSizeChartRow = {
  id?: number;
  productId?: number;
  size_label: string;
  chest_cm?: number | null;
  waist_cm?: number | null;
  hip_cm?: number | null;
  shoulder_cm?: number | null;
  sleeve_cm?: number | null;
  length_cm?: number | null;
  inseam_cm?: number | null;
  sort_order: number;
  measurements: SellerSizeChartMeasurement[];
  createdAt?: string;
  updatedAt?: string;
};

export type SellerProductDetailsResponse = {
  product: SellerProduct;
  images: SellerProductImage[];
  variants: SellerVariant[];
  size_chart_rows?: SellerSizeChartRow[];
};

export type SellerOrder = {
  id: number;
  orderNumber: string;
  date: string;
  fullName: string;
  phone: string;
  city: string;
  deliveryAddress: string;
  paymentMethod: string;
  status: string;
  itemsCount: number;
  total: number;
};

export type SellerOrderItem = {
  id: number;
  productId: number;
  name: string;
  image?: string | null;
  price: number;
  qty: number;
  size?: string | null;
  color?: string | null;
  lineTotal: number;
  status: string;
  variantId?: number | null;
  variantLabel?: string | null;
  shipment?: {
    id?: number | null;
    carrierName?: string | null;
    serviceType?: string | null;
    trackingNumber?: string | null;
    shippingLabelUrl?: string | null;
    pickupReference?: string | null;
    shipmentStatus?: string | null;
    pickupScheduledAt?: string | null;
    pickedUpAt?: string | null;
    shippedAt?: string | null;
    outForDeliveryAt?: string | null;
    deliveredAt?: string | null;
    failedAt?: string | null;
    cancelledAt?: string | null;
    lastTrackingUpdateAt?: string | null;
    notes?: string | null;
  } | null;
};

export type SellerOrderDetails = {
  id: number;
  orderNumber: string;
  date: string;
  fullName: string;
  phone: string;
  city: string;
  deliveryAddress: string;
  notes?: string | null;
  paymentMethod: string;
  items: SellerOrderItem[];
};

export type CategoryTreeNode = {
  id: number;
  parentId?: number | null;
  name: string;
  slug?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isFeatured?: number | boolean;
  isActive?: number | boolean;
  children?: CategoryTreeNode[];
};

export type SellerCoupon = {
  id: number;
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  max_uses?: number | null;
  used_count?: number | null;
  min_order_amount?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  is_active?: number | boolean | null;
  created_by?: number | null;
  created_at?: string | null;
  campaign_id?: number | null;
};
export type AdminOrdersSummary = {
  totalOrders: number;
  totalSales: number;
  openOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
};

export type AdminOrderListItem = {
  id: number;
  orderNumber: string;
  createdAt: string;
  fullName: string;
  phone?: string | null;
  city?: string | null;
  deliveryAddress?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  status: string;
  subtotal: number;
  shipment: number;
  discount: number;
  grandTotal: number;
  itemsCount: number;
  itemsTotal: number;
  sellersCount: number;
};

export type AdminOrderDetailsItem = {
  id: number;
  orderId: number;
  sellerId?: number | null;
  storeName?: string | null;
  productId: number;
  name: string;
  image?: string | null;
  price: number;
  qty: number;
  size?: string | null;
  color?: string | null;
  lineTotal: number;
  status: string;
  variantId?: number | null;
  variantLabel?: string | null;
  shipment?: {
    shippingProvider?: string | null;
    shippingCompany?: string | null;
    trackingNumber?: string | null;
    readyForPickupAt?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    cancelledAt?: string | null;
    cancellationReason?: string | null;
  } | null;
};

export type AdminOrderDetails = {
  id: number;
  orderNumber: string;
  createdAt: string;
  updatedAt?: string | null;
  fullName: string;
  phone?: string | null;
  city?: string | null;
  deliveryAddress?: string | null;
  notes?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  status: string;
  subtotal: number;
  shipment: number;
  discount: number;
  grandTotal: number;
  user?: {
    id: number;
    fullName?: string | null;
    email?: string | null;
  } | null;
  items: AdminOrderDetailsItem[];
};
