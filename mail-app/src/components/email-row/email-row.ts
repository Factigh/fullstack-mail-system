import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmailSummary } from '../../models/email';
import { StatusBadge } from '../status-badge/status-badge';

/** One line of the email list. The whole line links to the detail page of the email. */
@Component({
  imports: [DatePipe, RouterLink, StatusBadge],
  selector: 'app-email-row',
  styleUrl: './email-row.css',
  templateUrl: './email-row.html',
})
export class EmailRow {
  public readonly email = input.required<EmailSummary>();
}
