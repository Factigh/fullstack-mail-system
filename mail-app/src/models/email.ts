/*
 * Types of the mail client. They have the same shape as the JSON of the backend API
 * (`docs/api/openapi.yaml`), so the static example data can later be replaced by HTTP requests.
 */

/** Status of an email in the send workflow. */
export type EmailStatus = 'draft' | 'sent' | 'error';

/** Origin of an email: written in the system or received from outside. */
export type EmailSource = 'intern' | 'extern';

/** Metadata of an attached file. */
export interface AttachmentMetadata {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
}

/** One attempt to send an email. */
export interface Transmission {
  id: string;
  emailId: string;
  outcome: 'succeeded' | 'failed';
  attemptedAt: string;
  failureReason: string | null;
}

/** All data of one email, as shown on the detail page. */
export interface EmailDetail {
  id: string;
  from: string;
  to: string[];
  cc: string[];
  bcc: string[];
  replyTo: string[];
  subject: string;
  content: string;
  status: EmailStatus;
  source: EmailSource;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
  attachments: AttachmentMetadata[];
}

/** Short form of an email, as shown in the list. */
export interface EmailSummary {
  id: string;
  from: string;
  subject: string;
  status: EmailStatus;
  source: EmailSource;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
  attachmentCount: number;
}

/** One page of the email list. */
export interface EmailPage {
  data: EmailSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** The writable part of an email, sent when an email is created or changed. */
export interface EmailDraft {
  to: string[];
  cc: string[];
  bcc: string[];
  replyTo: string[];
  subject: string;
  content: string;
}
