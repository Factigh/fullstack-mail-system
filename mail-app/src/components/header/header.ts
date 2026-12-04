import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CURRENT_USER_EMAIL } from '../../services/sample-emails';

/** Top bar of the mailbox with the logged-in user and the "Log out" link. */
@Component({
  imports: [RouterLink],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  protected readonly userEmail = CURRENT_USER_EMAIL;
}
