# OpenAPI Generation

Answers to part 1 of exercise PART 06 and the decisions for documenting the REST API of the mail system.

## 1.1 Benefits of Documentation

### Documentation in general

- **Shared understanding.** Documentation states what a system is supposed to do. Developers, testers, and users can check their assumptions against it instead of reading the code or asking the author.
- **Onboarding and maintenance.** New team members, and the original authors months later, can work on the system without rediscovering every decision. Recorded decisions (for example in `orm.md` or `rest-design.md`) also explain *why* the system looks the way it does.
- **Fewer errors at the boundaries.** Most misunderstandings happen where two parts meet, for example between client and server. A documented contract makes such mismatches visible before they become bugs.
- **Less support effort.** A question that the documentation answers is never asked.

### OpenAPI documentation in particular

- **Standardized and machine-readable.** The OpenAPI Specification (OAS) describes every path, method, parameter, request body, response, and error in a fixed JSON or YAML format. Every tool that understands OAS can read it.
- **Human-readable through tools.** Tools such as the Swagger UI render the same file as an interactive page. A reader can browse the API and send real requests from the browser ("Try it out") without writing a client.
- **Automation.** Clients, server stubs, mocks, and tests can be generated from the specification. The Angular client of this project can be generated with `ng-openapi`, so its types always match the backend.
- **A contract between teams.** Client and server can be developed in parallel against the same specification.
- **Professional and legal clarity.** The `info` section names the version, a contact, and the license, so integrators know who is responsible and under which terms they may use the API.

## 1.2 and 1.3 Generation and Swagger UI

The backend uses `springdoc-openapi-starter-webmvc-ui`. At startup, springdoc scans the controllers and DTOs and publishes the generated specification:

| URL | Content |
|---|---|
| `http://localhost:8080/v3/api-docs` | Specification as JSON |
| `http://localhost:8080/v3/api-docs.yaml` | Specification as YAML |
| `http://localhost:8080/swagger-ui.html` | Interactive Swagger UI |

springdoc derives paths, methods, path and query parameters, request and response bodies, Kotlin nullability, and the standard Jakarta validation annotations (`@Size`, `@Min`, `@Max`, `@Pattern`) from the code. Everything else is added with annotations:

| Information | Where |
|---|---|
| Title, version, description, contact, license, server, order of the groups | `@OpenAPIDefinition` in `framework/openapi/OpenApiConfig.kt` |
| Groups (Emails, Transmissions, Attachments) | `@Tag` on each controller |
| Summary, description, and stable `operationId` of each operation | `@Operation` |
| Success responses and the `Location` header | `@ApiResponse`; `@ResponseStatus(HttpStatus.CREATED)` tells springdoc that a `ResponseEntity` answers `201` |
| Error responses with `ProblemDetail` body and examples | One meta-annotation per status in `framework/error/ApiErrorResponses.kt`, for example `@NotFoundResponse`. `@DefaultApiErrors` (`500`) is placed once on each controller class (lecture slide 183, "Don't Repeat Yourself") |
| Descriptions and examples of fields | `@Schema` and `@ArraySchema` on the DTOs |

The API was tested in the Swagger UI: creating an email answered `201` with a `Location` header, listing answered `200` with the new draft, the first send attempt answered `201` with the outcome `succeeded`, and a second attempt answered `409` with an `application/problem+json` body that matches the documented example.

## 1.4 Design Specification and Generated Specification

The design specification `docs/api/openapi.yaml` (exercise 2) was compared with the specification that springdoc generates. The differences fall into four groups, depending on which side is wrong.

### A. The implementation broke the design: fixed in the code

| Difference | Fix |
|---|---|
| The design requires that a given `from` equals the address of the current user. The implementation accepted any address, so a client could send emails in the name of somebody else. | `EmailCreate.toMessage` rejects another address with `422` ("from must be the address of the current user."). The sender is always the current user. |
| The description of the `201` response of `createTransmission` said that a *rejected* email is answered with `201`. A rejected email (already sent) is answered with `409`; only a *failed attempt* is answered with `201`. | Description corrected. |

### B. The implementation is correct, but the generated specification says less: fixed with annotations where possible

| Difference | Fix |
|---|---|
| The design forbids unknown properties (`additionalProperties: false`); the generated schema did not. The implementation rejects them with `400` (`fail-on-unknown-properties`). | `@Schema(additionalProperties = FALSE)` on `EmailCreate`. |
| `sentAt` and `failureReason` are always present in responses, but `null` when unset. springdoc treats every nullable Kotlin property as optional. | `requiredMode = REQUIRED` on these fields. |
| The `Location` header had no type and was not marked as required. | `required = true` and `format: uri-reference`. |
| The download of an attachment was documented as `application/octet-stream`, but the response has the MIME type of the file. | Documented as `*/*`, as in the design. |
| `subject` and `content` are documented with `minLength: 0`, the design has `minLength: 1` and a pattern `\S`. `@NotBlank` has no generated equivalent, and the default `min = 0` of `@Size` is written instead. | Not fixed. The descriptions say "Must not be blank". A fix would need a springdoc customizer or a second validation rule that produces a second error message for the same mistake. |
| The rule "at least one recipient in `to`, `cc`, or `bcc`" is an `anyOf` in the design but only a description in the generated schema. The custom constraint `@AtLeastOneRecipient` runs Kotlin code that springdoc cannot interpret. | Not fixed. A schema customizer could add the `anyOf`, but the rule would then be written twice (validator and customizer) and could diverge. |
| Constraints of response fields (at most 10 attachments, file size, length of the file name) are missing. Response DTOs have no validation annotations from which springdoc could derive them. | Not fixed. They could be added with `@Schema(maximum = ...)`, but they describe what the server sends, not what a client must check. |
| The design contains longer explanations (ordering and tie-breaker of the list, retry policy of sending, idempotency). | Not fixed. The design specification keeps the detailed explanations. |

### C. The design was behind the implementation: fixed in `openapi.yaml`

| Difference | Fix |
|---|---|
| Operations with a path parameter did not document `400`, although a value that is not a UUID is answered with `400`. The generated specification was more accurate. | `400` added to these operations, the example texts now match the real responses. |
| `failureReason` had at most 500 characters in the design, but the database column holds 1000. | Design changed to 1000. |
| The title was "Email API" in the design and "Mail System API" in the code. | Design changed to "Mail System API". |

### D. Differences that are intended or equivalent

- **`401` and `bearerAuth`.** The design already contains authentication with JWT, which is not implemented yet. This is the expected state of a Design-First approach: the design is ahead of the code.
- **`405 Method Not Allowed`.** Spring answers unsupported methods automatically; springdoc cannot see this behavior.
- **Server URL.** The design uses the server `http://localhost:8080/api/v1` with paths like `/emails`, the generated specification uses `http://localhost:8080` with paths like `/api/v1/emails`. Both result in the same URLs.
- **`EmailUpdate`.** In the code, `EmailUpdate` is a type alias of `EmailCreate`, so the generated specification uses one schema for both operations. The rules are the same.
- **Examples.** The design has several named examples per operation (for example "only Cc recipients"), the generated specification one example per schema.
- **Notation.** OpenAPI 3.1.1 versus 3.1.0, and `contentMediaType` versus `format: binary` for files, describe the same thing.

## 1.5 Origin of Truth

The *origin of truth* (or single source of truth) is the one artifact that is trusted when two descriptions of the same thing disagree.

For an API there are two candidates: the specification and the implementation. Only the implementation decides how the API really behaves; clients receive what the code sends, not what a document promises. A specification that is written and changed by hand drifts away from the code over time, because every change has to be made twice and one of them is eventually forgotten. The comparison in 1.4 shows exactly this: after a few weeks, the design specification and the code already differed in more than a dozen places.

A generated specification removes this problem for everything that springdoc can derive: paths, methods, parameters, schemas, and validation rules are read from the code on every start, so they cannot be outdated. The generated specification is therefore the trustworthy description of the *current* API. Its limits are what springdoc cannot see (custom validators, behavior inside the handlers), which still needs annotations and remains a source of drift.

## 1.6 Design-First Approach

In a Design-First approach, architects write the specification first, and developers implement the API according to it. The specification can contain changes that are not implemented yet.

**Benefits**

- It forces the team to think about the part that is hardest to change later: the contract that clients depend on.
- The design can be reviewed, discussed, and agreed on before time is spent on code.
- Client and server teams can work in parallel; the client can use a mock generated from the design.
- The work is planned and can be distributed.

**Drawbacks**

- The specification is written by hand and has to be kept in sync with the code. Without automation it becomes outdated (see 1.4).
- Some decisions only turn out to be wrong during implementation, so the design changes anyway.
- It takes more time before the first working version exists.

**Relation to the origin of truth.** Design-First makes the hand-written specification the origin of truth for the *planned* API, while the code, and therefore the generated specification, is the origin of truth for the *current* API. The two must not be confused: a difference is either a planned change that is not implemented yet, or a mistake.

### Workflow for the mail system

This project already followed the first steps: `docs/api/openapi.yaml` was designed in exercise 2, and the backend was implemented according to it in exercise 3.

1. **Design.** A change of the API is first made in `docs/api/openapi.yaml` and reviewed (for example in a pull request).
2. **Implement.** The backend is changed until it fulfills the design.
3. **Generate.** springdoc generates the specification from the code on every start (`/v3/api-docs.yaml`).
4. **Compare automatically.** A build step starts the backend, downloads the generated specification, and compares it with the design using a diff tool for OpenAPI files (for example `oasdiff`). Every difference fails the build, unless it is listed as accepted, like the differences in group D.
5. **Resolve.** A difference is either a missing implementation (go back to step 2) or an outdated design (update the design, using the generated specification as a starting point).
6. **Generate clients.** Clients, such as the Angular service of this project, are generated from the generated specification, because it describes what the server really does.

This way, nobody has to keep the two specifications in sync by hand: the comparison shows every divergence automatically, and the design stays a plan that the implementation is checked against.

# 2 Communication with the Backend

## Choice: a client generated from the OpenAPI specification (approach 4)

The Angular client talks to the backend through code that `ng-openapi` generates from the specification of the backend. The generated code is wrapped by the hand-written `EmailService`, which is the only class the components use.

| Approach | Why it was (not) chosen |
|---|---|
| 1. `fetch` directly | Not integrated with Angular: no interceptors, no shared error handling, no cancellation. |
| 2. Hand-written `HttpClient` calls | Works, but every one of the 13 operations, every type, and every path would be written and kept in sync by hand. A typo in a path or a field name is only found at runtime. |
| 3. `httpResource` | Good for reading data in components, but the mail system also writes a lot (create, update, send, upload, delete), and the types and paths would still be written by hand. |
| **4. Generated client** | Types and paths come from the specification, so the client cannot drift from the backend unnoticed. The exercise calls it "the most efficient and error-free approach, if the OpenAPI is well-defined". Part 1 made the specification well-defined. |

The drawback named in the exercise, losing manual changes when the client is regenerated, is avoided by a simple rule: **the generated code in `src/api` is never edited by hand.** Everything that belongs to the application lives outside of it:

- `src/services/email.service.ts` uses the generated `EmailsService`, `TransmissionsService`, and `AttachmentsService`. It adds what the generator cannot know: the folder filters, the sidebar counts, the rule which emails are editable, the file download, and a `changes` signal that tells the pages to load their data again after every change.
- `src/models/email.ts` re-exports the generated types under the names the components already used (for example `EmailCreate` as `EmailDraft`), so the components did not need to change their imports.
- `src/utils/http-errors.ts` turns an error response (`application/problem+json`) into the message shown to the user, using its `detail`.

Reading data in the pages uses `rxResource` (stable in Angular 22) on top of the generated services. This gives loading, error, and reload states without writing them by hand, so the idea of approach 3 is still used where it fits.

### Origin of truth

The client is generated from the specification the **backend** generates (`/v3/api-docs`), not from the design in `docs/api/openapi.yaml`. As explained in 1.5, the generated specification describes what the server really does; the design may contain planned changes that are not implemented yet. This is step 6 of the workflow in 1.6.

## Connection to the backend: development proxy

The client calls the API with relative paths (`/api/v1/...`), as slide 165 recommends for a frontend and backend on the same domain. During development the Angular dev server runs on port 4200 and the backend on port 8080, so the dev server forwards every request below `/api` to the backend (`proxy.conf.json`). For the browser, both are on `localhost:4200`, so no CORS configuration is needed in the backend.

The base path is set in `src/environments/environment.ts` (`apiBasePath: ''`). A deployment where the backend runs on another domain only has to change this value and allow that origin with CORS in the backend.

## Demo data

The backend fills its empty in-memory database with 12 example emails on every start (`DemoDataInitializer`): drafts, sent and failed emails with their send attempts, received emails, and text attachments. Received emails cannot be created through the API, so this is the only way to show the "Received" folder. The data is switched off with `mail.demo-data.enabled: false` in `application.yaml`.

The sample data that the Angular client had in exercise 5 (`sample-emails.ts`) was removed; the client now shows only what the backend returns.

## Generating the client again

After a change of the API, the backend is started and the client is generated again:

```
cd mail-app
npm run generate:api
```

The script runs `ng-openapi -i http://localhost:8080/v3/api-docs -o ./src/api --date-type string`. Dates stay ISO strings, as the backend sends them, and are formatted in the templates. The generated folder is committed, so the project builds without a running backend. If the backend changed a type, the TypeScript compiler shows every place in `EmailService` and in the components that must be adjusted.

## Running the system

1. Start the backend (`MailBackendApplication` in IntelliJ). It listens on port 8080.
2. Start the client with `npm start` in `mail-app`. This runs `ng serve --proxy-config proxy.conf.json`.
3. Open http://localhost:4200.
