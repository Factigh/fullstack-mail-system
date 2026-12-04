import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown for every address that no route matches, and for emails that do not exist. */
@Component({
  imports: [RouterLink],
  selector: 'app-not-found',
  styleUrl: './not-found.css',
  templateUrl: './not-found.html',
})
export class NotFoundPage {}
