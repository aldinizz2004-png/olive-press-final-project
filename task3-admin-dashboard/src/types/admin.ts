export interface Dashboard {
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  processingOrders: number;
  completedOrders: number;
  rejectedOrders: number;
  totalOliveKgProcessed: number;
  totalOilLitersProduced: number;
}

export interface CustomerSummary {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  createdAtUtc: string;
  ordersCount: number;
}
