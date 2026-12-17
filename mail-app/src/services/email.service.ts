import { Injectable, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, tap } from 'rxjs';
import { AttachmentsService, EmailsService, TransmissionsService, downloadFile } from '../api';
import {
  AttachmentMetadata,
  EmailDetail,
  EmailDraft,
  EmailPage,
  Transmission,
} from '../models/email';
import { Folder } from '../models/folder';

/**
 * Access to the emails of the current user (the "repository layer" of the client, lecture
 * slide 158).
 *
 * It wraps the services that ng-openapi generated from the backend's OpenAPI specification
 * (src/api). Pages only use this class, so they do not depend on the generated code, and the
 * generated code is never edited by hand: after a change of the backend it is generated again.
 *
 * All methods return cold Observables (slide 164): the request is sent when somebody subscribes.
 */
@Injectable({ providedIn: 'root' })
export class EmailService {
  private readonly emailsApi = inject(EmailsService);
  private readonly transmissionsApi = inject(TransmissionsService);
  private readonly attachmentsApi = inject(AttachmentsService);

  /**
   * Counter that increases after every change of an email and on `reloadAll()`. Views that
   * read it in the parameters of a resource load their data again, for example the folder
   * counts in the sidebar after an email was sent.
   */
  public readonly changes = signal(0);

  /** `GET /emails`: one page of a folder, the newest first. */
  public page(folder: Folder, page: number, size: number): Observable<EmailPage> {
    return this.emailsApi.listEmails(page, size, folder.status, folder.source);
  }

  /** Number of emails in a folder. Only one summary is requested; the page carries the total. */
  public count(folder: Folder): Observable<number> {
    return this.page(folder, 0, 1).pipe(map((result) => result.totalElements));
  }

  /** `GET /emails/{id}`: all data of one email. */
  public get(id: string): Observable<EmailDetail> {
    return this.emailsApi.getEmail(id);
  }

  /** `GET /emails/{id}/transmissions`: the send attempts of an email, the newest first. */
  public transmissionsOf(emailId: string): Observable<Transmission[]> {
    return this.transmissionsApi.listTransmissions(emailId);
  }

  /** `POST /emails`: creates a draft. The backend sets the sender to the current user. */
  public create(draft: EmailDraft): Observable<EmailDetail> {
    return this.emailsApi.createEmail(draft).pipe(tap(() => this.notifyChanged()));
  }

  /** `PUT /emails/{id}`: replaces the writable data of a draft or failed email. */
  public update(id: string, draft: EmailDraft): Observable<EmailDetail> {
    return this.emailsApi.updateEmail(id, draft).pipe(tap(() => this.notifyChanged()));
  }

  /** `DELETE /emails/{id}`. */
  public delete(id: string): Observable<void> {
    return this.emailsApi.deleteEmail(id).pipe(
      map(() => undefined),
      tap(() => this.notifyChanged()),
    );
  }

  /** `POST /emails/{id}/transmissions`: one send attempt. A failed attempt is not an error. */
  public send(id: string): Observable<Transmission> {
    return this.transmissionsApi.createTransmission(id).pipe(tap(() => this.notifyChanged()));
  }

  /** `POST /emails/{id}/attachments`: uploads one file. */
  public uploadAttachment(emailId: string, file: File): Observable<AttachmentMetadata> {
    return this.attachmentsApi.uploadAttachment(emailId, file).pipe(tap(() => this.notifyChanged()));
  }

  /** `DELETE /emails/{id}/attachments/{attachmentId}`. */
  public deleteAttachment(emailId: string, attachmentId: string): Observable<void> {
    return this.attachmentsApi.deleteAttachment(emailId, attachmentId).pipe(
      map(() => undefined),
      tap(() => this.notifyChanged()),
    );
  }

  /** `GET .../attachments/{attachmentId}/content`: lets the browser save the file. */
  public download(emailId: string, attachment: AttachmentMetadata): Observable<void> {
    return this.attachmentsApi
      .downloadAttachmentContent(emailId, attachment.id)
      .pipe(map((content) => downloadFile(content, attachment.fileName)));
  }

  /** Number of emails in several folders, loaded in parallel. */
  public counts(folders: Folder[]): Observable<number[]> {
    return forkJoin(folders.map((folder) => this.count(folder)));
  }

  /** `true` if the email can be changed and sent: written here and not sent yet (rule E6). */
  public isEditable(email: EmailDetail): boolean {
    return email.source === 'intern' && email.status !== 'sent';
  }

  /**
   * Loads all data on the screen again, for example after the backend was not reachable:
   * the page and the folder counts in the sidebar.
   */
  public reloadAll(): void {
    this.notifyChanged();
  }

  private notifyChanged(): void {
    this.changes.update((value) => value + 1);
  }
}
