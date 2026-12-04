import { DatePipe, Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AttachmentList } from '../../components/attachment-list/attachment-list';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { Transmission } from '../../models/email';
import { EmailService } from '../../services/email.service';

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

  private readonly emailId = signal('');

  protected readonly email = computed(() => this.emailService.get(this.emailId()));
  protected readonly transmissions = computed(() =>
    this.emailService.transmissionsOf(this.emailId()),
  );
  protected readonly editable = computed(() => {
    const email = this.email();
    return email !== undefined && this.emailService.isEditable(email);
  });

  /** Result of the last send attempt on this page, shown above the email. */
  protected readonly lastAttempt = signal<Transmission | null>(null);
  /** `true` while the user is asked to confirm the deletion. */
  protected readonly confirmingDelete = signal(false);

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') ?? '';
      if (this.emailService.get(id) === undefined) {
        this.router.navigate(['/not-found'], { skipLocationChange: true });
        return;
      }
      this.emailId.set(id);
      this.lastAttempt.set(null);
      this.confirmingDelete.set(false);
    });
  }

  protected send(): void {
    this.lastAttempt.set(this.emailService.send(this.emailId()));
  }

  protected delete(): void {
    this.emailService.delete(this.emailId());
    this.router.navigate(['/emails']);
  }

  protected goBack(): void {
    this.location.back();
  }
}
