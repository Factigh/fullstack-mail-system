import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Folder, FOLDERS } from '../../models/folder';
import { EmailService } from '../../services/email.service';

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

  /** Number shown next to a folder. Only drafts and failed emails show it: they need action. */
  protected countOf(folder: Folder): number | null {
    return folder.key === 'drafts' || folder.key === 'failed'
      ? this.emailService.count(folder)
      : null;
  }
}
