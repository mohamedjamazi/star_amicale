export type PaymentMethod = 'COMPTANT' | 'ECHEANCE' | 'COMPTANT_ECHEANCE';

export interface EventItem {
  id: number;
  name: string;
  category: string | null;
  description: string;
  totalPlaces: number;
  availablePlaces: number;
  price: number;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  paymentMethod: PaymentMethod;
  installmentMonths: number | null;
  installmentAmount: number | null;
  createdByUserId?: number | null;
  createdByMatricule?: string | null;
  createdByEmail?: string | null;
  imageUrl: string | null;
  imageUrls?: string[];
}

export interface EventUpdatePayload {
  name: string;
  category: string;
  description: string;
  totalPlaces: number;
  price: number;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  paymentMethod: PaymentMethod;
  installmentMonths: number | null;
  installmentAmount: number | null;
}

export interface EventCreatePayload {
  name: string;
  category: string;
  description: string;
  totalPlaces: number;
  price: number;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  paymentMethod: PaymentMethod;
  installmentMonths: number | null;
  installmentAmount: number | null;
}
