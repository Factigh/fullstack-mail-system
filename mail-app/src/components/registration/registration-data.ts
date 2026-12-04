/**
 * Data of a new user, sent to the parent component when the registration form is submitted.
 */
export interface RegistrationData {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}
