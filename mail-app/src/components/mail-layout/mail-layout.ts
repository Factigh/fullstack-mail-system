import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

/**
 * Frame of all mailbox pages: sidebar on the left, header on top, and the current page in its
 * own `<router-outlet>`. Login and registration do not use this frame.
 */
@Component({
  imports: [Header, RouterOutlet, Sidebar],
  selector: 'app-mail-layout',
  styleUrl: './mail-layout.css',
  templateUrl: './mail-layout.html',
})
export class MailLayout {}
