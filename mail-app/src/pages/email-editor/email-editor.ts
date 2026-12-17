import { Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, concatMap, from, last, map, of, tap } from 'rxjs';
import { AttachmentList } from '../../components/attachment-list/attachment-list';
import { AttachmentMetadata, EmailDetail, EmailDraft } from '../../models/email';
import { EmailService } from '../../services/email.service';
import { isValidEmailAddress } from '../../utils/email-address';
import { visibleError } from '../../utils/form-errors';
import { isNotFound, problemMessage } from '../../utils/http-errors';

/*
 * The rules are the same as in the backend (`domain.md`), so the user sees a mistake before
 * the request is sent.
 */
const MAX_ADDRESSES_PER_LIST = 50;
const MAX_RECIPIENTS = 100;
const MAX_ATTACHMENTS = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 25 * 1024 * 1024;

/** Splits the text of an address field at commas, for example "a@x.de, b@y.de". */
function parseAddresses(text: string): string[] {
  return text
    .split(',')
    .map((address) => address.trim())
    .filter((address) => address !== '');
}

/** Checks one address field: valid addresses, at most 50, no address twice. */
const addressList: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const addresses = parseAddresses(control.value);
  const invalid = addresses.find((address) => !isValidEmailAddress(address));
  if (invalid !== undefined) {
    return { addresses: `"${invalid}" is not a valid e-mail address.` };
  }
  if (addresses.length > MAX_ADDRESSES_PER_LIST) {
    return { addresses: `At most ${MAX_ADDRESSES_PER_LIST} addresses are allowed.` };
  }
  const lowerCase = addresses.map((address) => address.toLowerCase());
  const duplicate = lowerCase.find((address, index) => lowerCase.indexOf(address) !== index);
  if (duplicate !== undefined) {
    return { addresses: `"${duplicate}" appears more than once.` };
  }
  return null;
};

/** Checks the whole form: at least one and at most 100 recipients in To, Cc, and Bcc. */
const recipientCount: ValidatorFn = (form: AbstractControl): ValidationErrors | null => {
  const count = ['to', 'cc', 'bcc']
    .map((field) => parseAddresses(form.get(field)?.value ?? '').length)
    .reduce((sum, length) => sum + length, 0);
  if (count === 0) {
    return { noRecipient: true };
  }
  return count > MAX_RECIPIENTS ? { tooManyRecipients: true } : null;
};

const notBlank = Validators.pattern(/[\s\S]*\S[\s\S]*/);

type TextField = 'to' | 'cc' | 'bcc' | 'replyTo' | 'subject' | 'content';

/** An attachment chosen in the editor that is not uploaded yet. */
interface PendingFile {
  metadata: AttachmentMetadata;
  file: File;
}

/**
 * Form to write a new email (`/emails/new`) or to change a draft or failed email
 * (`/emails/:id/edit`).
 *
 * Attachments are only changed on the server when the user saves: first the email is created
 * or updated, then removed attachments are deleted and new files are uploaded one after another.
 * If a step fails, the editor stays open with the error, and the next "Save" continues from the
 * state the server already has.
 */
@Component({
  imports: [AttachmentList, ReactiveFormsModule],
  selector: 'app-email-editor',
  styleUrl: './email-editor.css',
  templateUrl: './email-editor.html',
})
export class EmailEditorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly emailService = inject(EmailService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  /** Identifier of the email on the server, `null` while a new email was not saved yet. */
  protected readonly emailId = signal<string | null>(null);
  /** Attachments the email already has on the server. */
  private readonly savedAttachments = signal<AttachmentMetadata[]>([]);
  /** Files chosen in the editor that are uploaded when the user saves. */
  private readonly pendingFiles = signal<PendingFile[]>([]);
  /** Saved attachments the user removed; they are deleted when the user saves. */
  private readonly removedIds = signal<string[]>([]);

  /** All attachments as the user sees them: saved ones that were not removed, then new ones. */
  protected readonly attachments = computed(() => [
    ...this.savedAttachments().filter((attachment) => !this.removedIds().includes(attachment.id)),
    ...this.pendingFiles().map((pending) => pending.metadata),
  ]);

  protected readonly attachmentError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly addressFields: { name: 'to' | 'cc' | 'bcc' | 'replyTo'; label: string }[] = [
    { name: 'to', label: 'To' },
    { name: 'cc', label: 'Cc' },
    { name: 'bcc', label: 'Bcc' },
    { name: 'replyTo', label: 'Reply-To' },
  ];
  protected readonly title = computed(() =>
    this.route.snapshot.paramMap.has('id') ? 'Edit email' : 'New email',
  );

  protected readonly form = this.formBuilder.group(
    {
      to: ['', [addressList]],
      cc: ['', [addressList]],
      bcc: ['', [addressList]],
      replyTo: ['', [addressList]],
      subject: ['', [Validators.required, notBlank, Validators.maxLength(255)]],
      content: ['', [Validators.required, notBlank, Validators.maxLength(100_000)]],
    },
    { validators: recipientCount },
  );

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id !== null) {
        this.load(id);
      }
    });
  }

  protected errorOf(field: TextField): string | null {
    return visibleError(this.form.controls[field], 'Only spaces are not allowed.');
  }

  protected hideErrorWhileTyping(field: TextField): void {
    this.form.controls[field].markAsUntouched();
  }

  /** Adds the selected files to the list. They are uploaded when the user saves. */
  protected addFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.attachmentError.set(null);
    for (const file of Array.from(input.files ?? [])) {
      const error = this.checkFile(file);
      if (error !== null) {
        this.attachmentError.set(error);
        break;
      }
      const metadata: AttachmentMetadata = {
        id: `new-${crypto.randomUUID()}`,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
      };
      this.pendingFiles.update((list) => [...list, { metadata, file }]);
    }
    input.value = '';
  }

  protected removeAttachment(attachment: AttachmentMetadata): void {
    if (this.pendingFiles().some((pending) => pending.metadata.id === attachment.id)) {
      this.pendingFiles.update((list) => list.filter((pending) => pending.metadata.id !== attachment.id));
    } else {
      this.removedIds.update((ids) => [...ids, attachment.id]);
    }
    this.attachmentError.set(null);
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      return;
    }
    const value = this.form.getRawValue();
    const draft: EmailDraft = {
      to: parseAddresses(value.to),
      cc: parseAddresses(value.cc),
      bcc: parseAddresses(value.bcc),
      replyTo: parseAddresses(value.replyTo),
      subject: value.subject.trim(),
      content: value.content,
    };
    const id = this.emailId();
    const saveEmail = id === null ? this.emailService.create(draft) : this.emailService.update(id, draft);

    this.saving.set(true);
    this.saveError.set(null);
    saveEmail
      .pipe(
        // From now on the email exists on the server; a repeated "Save" updates it.
        tap((email) => this.emailId.set(email.id)),
        concatMap((email) => this.deleteRemovedAttachments(email)),
        concatMap((email) => this.uploadPendingFiles(email)),
      )
      .subscribe({
        next: (email) => this.router.navigate(['/emails', email.id]),
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(problemMessage(error));
        },
      });
  }

  protected cancel(): void {
    this.location.back();
  }

  private load(id: string): void {
    this.loading.set(true);
    this.emailService.get(id).subscribe({
      next: (email) => {
        this.loading.set(false);
        if (!this.emailService.isEditable(email)) {
          this.router.navigate(['/emails', id]);
          return;
        }
        this.emailId.set(id);
        this.savedAttachments.set(email.attachments);
        this.form.setValue({
          to: email.to.join(', '),
          cc: email.cc.join(', '),
          bcc: email.bcc.join(', '),
          replyTo: email.replyTo.join(', '),
          subject: email.subject,
          content: email.content,
        });
      },
      error: (error) => {
        this.loading.set(false);
        if (isNotFound(error)) {
          this.router.navigate(['/not-found'], { skipLocationChange: true });
        } else {
          this.saveError.set(problemMessage(error));
        }
      },
    });
  }

  /** Deletes the removed attachments one after another; each success is remembered at once. */
  private deleteRemovedAttachments(email: EmailDetail): Observable<EmailDetail> {
    return this.runInOrder(this.removedIds(), email, (attachmentId) =>
      this.emailService.deleteAttachment(email.id, attachmentId).pipe(
        tap(() => {
          this.removedIds.update((ids) => ids.filter((removed) => removed !== attachmentId));
          this.savedAttachments.update((list) => list.filter((saved) => saved.id !== attachmentId));
        }),
      ),
    );
  }

  /** Uploads the new files one after another; each uploaded file becomes a saved attachment. */
  private uploadPendingFiles(email: EmailDetail): Observable<EmailDetail> {
    return this.runInOrder(this.pendingFiles(), email, (pending) =>
      this.emailService.uploadAttachment(email.id, pending.file).pipe(
        tap((uploaded) => {
          this.pendingFiles.update((list) => list.filter((item) => item !== pending));
          this.savedAttachments.update((list) => [...list, uploaded]);
        }),
      ),
    );
  }

  /** Runs one request per item, in order, and emits the email when all requests succeeded. */
  private runInOrder<T>(
    items: T[],
    email: EmailDetail,
    request: (item: T) => Observable<unknown>,
  ): Observable<EmailDetail> {
    if (items.length === 0) {
      return of(email);
    }
    return from(items).pipe(
      concatMap(request),
      last(),
      map(() => email),
    );
  }

  /** Checks the limits of the backend before a file is added (rules F1 to F3). */
  private checkFile(file: File): string | null {
    const current = this.attachments();
    const totalSize = current.reduce((sum, attachment) => sum + attachment.size, 0);
    if (current.length >= MAX_ATTACHMENTS) {
      return `An email has at most ${MAX_ATTACHMENTS} attachments.`;
    }
    if (file.size === 0) {
      return `"${file.name}" is empty.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `"${file.name}" is larger than 10 MB.`;
    }
    if (totalSize + file.size > MAX_TOTAL_SIZE) {
      return 'All attachments together have at most 25 MB.';
    }
    return null;
  }
}
