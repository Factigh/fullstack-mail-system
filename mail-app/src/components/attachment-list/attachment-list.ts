import { Component, input, output } from '@angular/core';
import { AttachmentMetadata } from '../../models/email';
import { formatFileSize } from '../../utils/format';

/**
 * List of attached files. On the detail page it only shows the files; in the editor it also
 * offers a "Remove" button per file and notifies its parent with the `remove` event.
 */
@Component({
  selector: 'app-attachment-list',
  styleUrl: './attachment-list.css',
  templateUrl: './attachment-list.html',
})
export class AttachmentList {
  public readonly attachments = input.required<AttachmentMetadata[]>();
  public readonly removable = input(false);
  public readonly remove = output<AttachmentMetadata>();

  protected readonly formatFileSize = formatFileSize;
}
