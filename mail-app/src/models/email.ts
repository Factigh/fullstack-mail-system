import type { EmailDetail } from '../api';

/*
 * Types of the mail client.
 *
 * They are generated from the OpenAPI specification of the backend (src/api), so they always
 * match the JSON the backend sends. This file only gives them the names the pages use.
 */

export type {
  AttachmentMetadata,
  EmailCreate as EmailDraft,
  EmailDetail,
  EmailPage,
  EmailSummary,
  Transmission,
} from '../api';

/** Status of an email in the send workflow. */
export type EmailStatus = EmailDetail['status'];

/** Origin of an email: written in the system or received from outside. */
export type EmailSource = EmailDetail['source'];
