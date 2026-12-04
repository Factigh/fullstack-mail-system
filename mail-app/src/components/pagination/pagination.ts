import { Component, input, output } from '@angular/core';

/** "Previous / Next" navigation for a list that is split into pages. Pages count from 0. */
@Component({
  selector: 'app-pagination',
  styleUrl: './pagination.css',
  templateUrl: './pagination.html',
})
export class Pagination {
  public readonly page = input.required<number>();
  public readonly totalPages = input.required<number>();
  public readonly totalElements = input.required<number>();
  public readonly pageChange = output<number>();
}
