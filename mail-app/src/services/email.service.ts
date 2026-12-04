import { Injectable, signal } from '@angular/core';
import {
  AttachmentMetadata,
  EmailDetail,
  EmailDraft,
  EmailPage,
  EmailSummary,
  Transmission,
} from '../models/email';
import { Folder } from '../models/folder';
import { CURRENT_USER_EMAIL, SAMPLE_EMAILS, SAMPLE_TRANSMISSIONS } from './sample-emails';

/**
 * Access to the emails of the current user.
 *
 * For now the data is static example data kept in memory, so changes are lost when the page
 * is reloaded. The methods follow the endpoints of the backend API, so only this class has to
 * change when the client is connected to the backend. Pages never use the example data
 * directly.
 *
 * The data is kept in signals: a page that reads it inside `computed` is updated automatically
 * after a change.
 */
@Injectable({ providedIn: 'root' })
export class EmailService {
  private readonly emails = signal<EmailDetail[]>(structuredClone(SAMPLE_EMAILS));
  private readonly transmissions = signal<Transmission[]>(structuredClone(SAMPLE_TRANSMISSIONS));

  /** Like `GET /emails?status=&source=&page=&size=`: one page of a folder, the newest first. */
  public page(folder: Folder, page: number, size: number): EmailPage {
    const matching = this.inFolder(folder).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalPages = Math.ceil(matching.length / size);
    return {
      data: matching.slice(page * size, page * size + size).map(toSummary),
      page,
      size,
      totalElements: matching.length,
      totalPages,
    };
  }

  /** Number of emails in a folder, shown in the sidebar. */
  public count(folder: Folder): number {
    return this.inFolder(folder).length;
  }

  /** Like `GET /emails/{id}`: one email, or `undefined` if it does not exist. */
  public get(id: string): EmailDetail | undefined {
    return this.emails().find((email) => email.id === id);
  }

  /** Like `GET /emails/{id}/transmissions`: the send attempts of an email, the newest first. */
  public transmissionsOf(emailId: string): Transmission[] {
    return this.transmissions()
      .filter((transmission) => transmission.emailId === emailId)
      .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));
  }

  /** Like `POST /emails`: creates a draft written by the current user. */
  public create(draft: EmailDraft, attachments: AttachmentMetadata[]): EmailDetail {
    const now = new Date().toISOString();
    const email: EmailDetail = {
      id: crypto.randomUUID(),
      from: CURRENT_USER_EMAIL,
      ...draft,
      status: 'draft',
      source: 'intern',
      createdAt: now,
      updatedAt: now,
      sentAt: null,
      attachments,
    };
    this.emails.update((emails) => [email, ...emails]);
    return email;
  }

  /** Like `PUT /emails/{id}` with the attachment endpoints: changes a draft or failed email. */
  public update(id: string, draft: EmailDraft, attachments: AttachmentMetadata[]): void {
    this.replace(id, (email) => ({
      ...email,
      ...draft,
      attachments,
      updatedAt: new Date().toISOString(),
    }));
  }

  /** Like `DELETE /emails/{id}`. */
  public delete(id: string): void {
    this.emails.update((emails) => emails.filter((email) => email.id !== id));
    this.transmissions.update((list) => list.filter((transmission) => transmission.emailId !== id));
  }

  /**
   * Like `POST /emails/{id}/transmissions`. It behaves like the mock mail server of the
   * backend: a recipient address that ends with `.invalid` is rejected.
   */
  public send(id: string): Transmission {
    const email = this.get(id);
    if (email === undefined) {
      throw new Error(`The email ${id} does not exist.`);
    }
    const now = new Date().toISOString();
    const rejected = [...email.to, ...email.cc, ...email.bcc].find((address) =>
      address.endsWith('.invalid'),
    );
    const transmission: Transmission = {
      id: crypto.randomUUID(),
      emailId: id,
      outcome: rejected === undefined ? 'succeeded' : 'failed',
      attemptedAt: now,
      failureReason:
        rejected === undefined ? null : `The mail server rejected the recipient ${rejected}.`,
    };
    this.transmissions.update((list) => [transmission, ...list]);
    this.replace(id, (current) =>
      rejected === undefined
        ? { ...current, status: 'sent', sentAt: now, updatedAt: now }
        : { ...current, status: 'error', updatedAt: now },
    );
    return transmission;
  }

  /** `true` if the email can be changed and sent: written here and not sent yet (rule E6). */
  public isEditable(email: EmailDetail): boolean {
    return email.source === 'intern' && email.status !== 'sent';
  }

  private inFolder(folder: Folder): EmailDetail[] {
    return this.emails().filter(
      (email) =>
        (folder.status === undefined || email.status === folder.status) &&
        (folder.source === undefined || email.source === folder.source),
    );
  }

  private replace(id: string, change: (email: EmailDetail) => EmailDetail): void {
    this.emails.update((emails) => emails.map((email) => (email.id === id ? change(email) : email)));
  }
}

function toSummary(email: EmailDetail): EmailSummary {
  return {
    id: email.id,
    from: email.from,
    subject: email.subject,
    status: email.status,
    source: email.source,
    createdAt: email.createdAt,
    updatedAt: email.updatedAt,
    sentAt: email.sentAt,
    attachmentCount: email.attachments.length,
  };
}
