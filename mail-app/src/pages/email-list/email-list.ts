import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EmailRow } from '../../components/email-row/email-row';
import { Pagination } from '../../components/pagination/pagination';
import { folderByKey } from '../../models/folder';
import { EmailService } from '../../services/email.service';

const PAGE_SIZE = 8;

/**
 * List of the emails in one folder. Folder and page come from the URL, for example
 * `/emails?folder=drafts&page=1`, so the browser's back button and bookmarks work.
 */
@Component({
  imports: [EmailRow, Pagination],
  selector: 'app-email-list',
  styleUrl: './email-list.css',
  templateUrl: './email-list.html',
})
export class EmailListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly emailService = inject(EmailService);

  private readonly folderKey = signal<string | null>(null);
  private readonly pageNumber = signal(0);

  protected readonly folder = computed(() => folderByKey(this.folderKey()));
  protected readonly result = computed(() =>
    this.emailService.page(this.folder(), this.pageNumber(), PAGE_SIZE),
  );

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.folderKey.set(params.get('folder'));
      const page = Number(params.get('page') ?? 0);
      this.pageNumber.set(Number.isInteger(page) && page >= 0 ? page : 0);
    });
  }

  protected showPage(page: number): void {
    this.router.navigate([], {
      queryParams: { page: page === 0 ? null : page },
      queryParamsHandling: 'merge',
    });
  }
}
