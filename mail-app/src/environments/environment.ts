/**
 * Settings of the client that depend on where it runs (lecture slide 165).
 */
export const environment = {
  /**
   * Base path of the backend API. Path convention: never ends with `/`.
   *
   * It is empty, so requests use relative paths such as `/api/v1/emails` and go to the same
   * origin as the client. During development `ng serve` forwards them to the backend
   * (`proxy.conf.json`); when the backend serves the client, they reach it directly.
   */
  apiBasePath: '',
};
