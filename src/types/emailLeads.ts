export type EmailLeadSource = 'coupon' | 'signup' | 'order';

export interface EmailLead {
  email: string;
  firstName: string;
  lastName: string;
  sources: EmailLeadSource[];
  createdAt: string;
  updatedAt: string;
  removedAt: string | null;
}
