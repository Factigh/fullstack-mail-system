import { Component, inject, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { visibleError } from '../../utils/form-errors';

/** Data entered in the login form. */
export interface LoginData {
  email: string;
  password: string;
}

/**
 * Reusable login form. Like the registration form, it only collects the input and notifies its
 * parent with the `login` event.
 */
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login-form',
  styleUrl: './login-form.css',
  templateUrl: './login-form.html',
})
export class LoginForm {
  /** Emitted with the entered data when the form is valid and submitted. */
  public readonly login = output<LoginData>();

  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected errorOf(field: 'email' | 'password'): string | null {
    return visibleError(this.form.controls[field]);
  }

  protected hideErrorWhileTyping(field: 'email' | 'password'): void {
    this.form.controls[field].markAsUntouched();
  }

  protected onLogin(): void {
    if (this.form.invalid) {
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.login.emit({ email: email.trim(), password });
  }
}
