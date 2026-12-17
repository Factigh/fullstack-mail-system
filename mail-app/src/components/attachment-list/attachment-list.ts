import { Component, input, output } from '@angular/core';
import { AttachmentMetadata } from '../../models/email';
import { formatFileSize } from '../../utils/format';

/**
 * List of attached files. On the detail page it offers a "Download" button per file; in the
 * editor a "Remove" button. In both cases it only notifies its parent, which decides what
 * happens.
 */
@Component({
  selector: 'app-attachment-list',
  styleUrl: './attachment-list.css',
  templateUrl: './attachment-list.html',
})
export class AttachmentList {
  public readonly attachments = input.required<AttachmentMetadata[]>();
  public readonly removable = input(false);
  public readonly downloadable = input(false);
  public readonly remove = output<AttachmentMetadata>();
  public readonly download = output<AttachmentMetadata>();

  protected readonly formatFileSize = formatFileSize;
}
