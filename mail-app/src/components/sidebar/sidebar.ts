import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Folder, FOLDERS, folderByKey } from '../../models/folder';
import { EmailService } from '../../services/email.service';

/** Folders that show how many emails they contain: both need action from the user. */
const COUNTED_FOLDERS = [folderByKey('drafts'), folderByKey('failed')];

/** Navigation of the mailbox: the "New email" button and one link per folder. */
@Component({
  imports: [RouterLink],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly router = inject(Router);
  private readonly emailService = inject(EmailService);
  private readonly url = signal(this.router.url);

  protected readonly folders = FOLDERS;

  /**
   * Number of drafts and failed emails, loaded from the backend. Reading `changes()` in the
   * parameters makes the resource load again after every change of an email.
   */
  private readonly counts = rxResource({
    params: () => ({ version: this.emailService.changes() }),
    stream: () => this.emailService.counts(COUNTED_FOLDERS),
  });

  /** Key of the folder that is open, or `null` if another page (for example an email) is open. */
  protected readonly activeFolder = computed(() => {
    const tree = this.router.parseUrl(this.url());
    const path = tree.root.children['primary']?.segments.map((segment) => segment.path).join('/');
    return path === 'emails' ? (tree.queryParams['folder'] ?? 'all') : null;
  });

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.url.set(event.urlAfterRedirects);
      }
    });
  }

  /** Number shown next to a folder, or `null` if the folder shows none or it is not loaded. */
  protected countOf(folder: Folder): number | null {
    const index = COUNTED_FOLDERS.indexOf(folder);
    if (index < 0 || !this.counts.hasValue()) {
      return null;
    }
    return this.counts.value()[index];
  }
}
