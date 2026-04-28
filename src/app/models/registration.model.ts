export type RegistrationStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';
export type CancellationStatus = 'NONE' | 'REQUESTED' | 'REJECTED' | 'CANCELLED';
export type RegistrationPaymentMethod = 'COMPTANT' | 'ECHEANCE';

export interface RegistrationItem {
  id: number;
  eventId: number;
  eventName: string;
  eventCreatorEmail: string | null;
  userId: number;
  userMatricule: string;
  userEmail: string;
  status: RegistrationStatus;
  cancellationStatus: CancellationStatus;
  registeredAt: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
  startDate: string;
  endDate: string;
  price: number;
  paymentMethod: RegistrationPaymentMethod;
  installmentMonths: number | null;
  installmentAmount: number | null;
}
