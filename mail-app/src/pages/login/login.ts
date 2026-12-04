import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LoginData, LoginForm } from '../../components/login-form/login-form';

/** Login page. There is no real login yet: any valid input opens the mailbox. */
@Component({
  imports: [LoginForm, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class LoginPage {
  private readonly router = inject(Router);

  protected handleLogin(data: LoginData): void {
    console.log('Login:', data.email);
    this.router.navigate(['/emails']);
  }
}
