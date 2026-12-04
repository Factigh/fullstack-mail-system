import { Component } from '@angular/core';
import { Registration } from '../../components/registration/registration';
import { RegistrationData } from '../../components/registration/registration-data';

@Component({
  imports: [Registration],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  /** Receives the `register` event of the registration form. Sent to the backend later. */
  protected handleRegistration(userData: RegistrationData): void {
    console.log('User registered:', userData);
  }
}
