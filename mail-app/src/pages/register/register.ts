import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Registration } from '../../components/registration/registration';
import { RegistrationData } from '../../components/registration/registration-data';

/** Registration page. The data is only logged for now and sent to the backend later. */
@Component({
  imports: [Registration, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class RegisterPage {
  private readonly router = inject(Router);

  protected handleRegistration(userData: RegistrationData): void {
    console.log('User registered:', userData);
    this.router.navigate(['/login']);
  }
}
