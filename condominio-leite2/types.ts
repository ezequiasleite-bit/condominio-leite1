/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  pixKey: string;
  avatarColor: string;
}

export type TransactionType = 'revenue' | 'expense';

export interface Attachment {
  id: string;
  name: string;
  url: string; // Object URL for preview
  type: 'image' | 'pdf';
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  date: Date;
  payerId: string; // Who created/paid this
  attachments: Attachment[];
  pixKey?: string; // Relevant if it's an expense to be reimbursed
  pixCode?: string; // The payload or QR string
  
  // Track who has paid their share (for expenses)
  reimbursements: {
    [userId: string]: {
      status: 'pending' | 'paid';
      proof?: Attachment;
    }
  };
}

export interface FamilyData {
  users: User[];
  transactions: Transaction[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface Artist {
  name: string;
  image: string;
  day: string;
  genre: string;
}