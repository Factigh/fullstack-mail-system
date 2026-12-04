import { Component, computed, input } from '@angular/core';
import { EmailSource, EmailStatus } from '../../models/email';

/**
 * Small colored label for the state of an email. A received email shows "Received"; an email
 * written here shows its status ("Draft", "Sent", "Failed").
 */
@Component({
  selector: 'app-status-badge',
  styleUrl: './status-badge.css',
  templateUrl: './status-badge.html',
})
export class StatusBadge {
  public readonly status = input.required<EmailStatus>();
  public readonly source = input.required<EmailSource>();

  /** Name of the badge, also used as CSS class for its color. */
  protected readonly kind = computed(() => {
    if (this.source() === 'extern') {
      return 'received';
    }
    switch (this.status()) {
      case 'draft':
        return 'draft';
      case 'sent':
        return 'sent';
      case 'error':
        return 'failed';
    }
  });

  protected readonly label = computed(() => {
    const kind = this.kind();
    return kind.charAt(0).toUpperCase() + kind.slice(1);
  });
}
