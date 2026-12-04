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
import { AttachmentList } from '../../components/attachment-list/attachment-list';
import { AttachmentMetadata, EmailDraft } from '../../models/email';
import { EmailService } from '../../services/email.service';
import { visibleError } from '../../utils/form-errors';

/*
 * The rules are the same as in the backend (`domain.md`), so the user sees a mistake before
 * the request is sent.
 */
const ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+$/;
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
  const invalid = addresses.find((address) => !ADDRESS_PATTERN.test(address) || address.length > 254);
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

/**
 * Form to write a new email (`/emails/new`) or to change a draft or failed email
 * (`/emails/:id/edit`).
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

  /** Identifier of the changed email, `null` for a new email. */
  protected readonly emailId = signal<string | null>(null);
  protected readonly attachments = signal<AttachmentMetadata[]>([]);
  protected readonly attachmentError = signal<string | null>(null);
  protected readonly addressFields: { name: 'to' | 'cc' | 'bcc' | 'replyTo'; label: string }[] = [
    { name: 'to', label: 'To' },
    { name: 'cc', label: 'Cc' },
    { name: 'bcc', label: 'Bcc' },
    { name: 'replyTo', label: 'Reply-To' },
  ];
  protected readonly title = computed(() => (this.emailId() === null ? 'New email' : 'Edit email'));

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
      if (id === null) {
        return;
      }
      const email = this.emailService.get(id);
      if (email === undefined) {
        this.router.navigate(['/not-found'], { skipLocationChange: true });
        return;
      }
      if (!this.emailService.isEditable(email)) {
        this.router.navigate(['/emails', id]);
        return;
      }
      this.emailId.set(id);
      this.attachments.set(email.attachments);
      this.form.setValue({
        to: email.to.join(', '),
        cc: email.cc.join(', '),
        bcc: email.bcc.join(', '),
        replyTo: email.replyTo.join(', '),
        subject: email.subject,
        content: email.content,
      });
    });
  }

  protected errorOf(field: TextField): string | null {
    return visibleError(this.form.controls[field], 'Only spaces are not allowed.');
  }

  protected hideErrorWhileTyping(field: TextField): void {
    this.form.controls[field].markAsUntouched();
  }

  /**
   * Adds the selected files as attachments. Only their metadata is kept for now; the files
   * are uploaded once the client is connected to the backend.
   */
  protected addFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.attachmentError.set(null);
    for (const file of Array.from(input.files ?? [])) {
      const error = this.checkFile(file);
      if (error !== null) {
        this.attachmentError.set(error);
        break;
      }
      this.attachments.update((list) => [
        ...list,
        {
          id: crypto.randomUUID(),
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
        },
      ]);
    }
    input.value = '';
  }

  protected removeAttachment(attachment: AttachmentMetadata): void {
    this.attachments.update((list) => list.filter((item) => item.id !== attachment.id));
    this.attachmentError.set(null);
  }

  protected save(): void {
    if (this.form.invalid) {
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
    if (id === null) {
      const email = this.emailService.create(draft, this.attachments());
      this.router.navigate(['/emails', email.id]);
    } else {
      this.emailService.update(id, draft, this.attachments());
      this.router.navigate(['/emails', id]);
    }
  }

  protected cancel(): void {
    this.location.back();
  }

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
