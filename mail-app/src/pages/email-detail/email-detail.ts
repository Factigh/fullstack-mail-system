import { DatePipe, Location } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AttachmentList } from '../../components/attachment-list/attachment-list';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { AttachmentMetadata, Transmission } from '../../models/email';
import { EmailService } from '../../services/email.service';
import { isNotFound, problemMessage } from '../../utils/http-errors';

/** All data of one email with the actions "Edit", "Send", and "Delete". */
@Component({
  imports: [AttachmentList, DatePipe, RouterLink, StatusBadge],
  selector: 'app-email-detail',
  styleUrl: './email-detail.css',
  templateUrl: './email-detail.html',
})
export class EmailDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly emailService = inject(EmailService);

  private readonly emailId = signal<string | undefined>(undefined);

  /** The email, loaded again after every change (for example after sending it). */
  protected readonly emailResource = rxResource({
    params: () => {
      const id = this.emailId();
      return id === undefined ? undefined : { id, version: this.emailService.changes() };
    },
    stream: ({ params }) => this.emailService.get(params.id),
  });

  /** Send attempts; a received email has none, so they are not requested for it. */
  private readonly transmissions = rxResource({
    params: () => {
      const email = this.emailResource.hasValue() ? this.emailResource.value() : undefined;
      return email?.source === 'intern' ? { id: email.id, sentAt: email.updatedAt } : undefined;
    },
    stream: ({ params }) => this.emailService.transmissionsOf(params.id),
    defaultValue: [] as Transmission[],
  });

  protected readonly attempts = computed(() =>
    this.transmissions.hasValue() ? this.transmissions.value() : [],
  );

  protected readonly editable = computed(
    () => this.emailResource.hasValue() && this.emailService.isEditable(this.emailResource.value()),
  );
  protected readonly loadError = computed(() =>
    this.emailResource.error() ? problemMessage(this.emailResource.error()) : null,
  );

  /** Result of the last send attempt on this page, shown above the email. */
  protected readonly lastAttempt = signal<Transmission | null>(null);
  /** Message of the last action that failed (send, delete, download). */
  protected readonly actionError = signal<string | null>(null);
  /** `true` while a request of an action is running; the buttons are disabled meanwhile. */
  protected readonly busy = signal(false);
  /** `true` while the user is asked to confirm the deletion. */
  protected readonly confirmingDelete = signal(false);

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.emailId.set(params.get('id') ?? undefined);
      this.lastAttempt.set(null);
      this.actionError.set(null);
      this.confirmingDelete.set(false);
    });
    // An unknown or deleted email shows the "not found" page.
    effect(() => {
      if (isNotFound(this.emailResource.error())) {
        this.router.navigate(['/not-found'], { skipLocationChange: true });
      }
    });
  }

  protected send(): void {
    this.startAction();
    this.emailService.send(this.emailResource.value()!.id).subscribe({
      next: (attempt) => {
        this.lastAttempt.set(attempt);
        this.busy.set(false);
      },
      error: (error) => this.failAction(error),
    });
  }

  protected delete(): void {
    this.startAction();
    this.emailService.delete(this.emailResource.value()!.id).subscribe({
      next: () => this.router.navigate(['/emails']),
      error: (error) => this.failAction(error),
    });
  }

  protected download(attachment: AttachmentMetadata): void {
    this.actionError.set(null);
    this.emailService.download(this.emailResource.value()!.id, attachment).subscribe({
      error: (error) => this.actionError.set(problemMessage(error)),
    });
  }

  /** "Try again": loads this page and the folder counts in the sidebar again. */
  protected reloadAll(): void {
    this.emailService.reloadAll();
  }

  protected goBack(): void {
    this.location.back();
  }

  private startAction(): void {
    this.busy.set(true);
    this.actionError.set(null);
    this.lastAttempt.set(null);
  }

  private failAction(error: unknown): void {
    this.busy.set(false);
    this.confirmingDelete.set(false);
    this.actionError.set(problemMessage(error));
  }
}
