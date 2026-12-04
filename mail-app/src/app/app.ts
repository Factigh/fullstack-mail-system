import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root component. It only holds the `<router-outlet>`; the router decides which page is shown. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
