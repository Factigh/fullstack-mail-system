package de.thm.mni.mailbackend.mail.api

import de.thm.mni.mailbackend.framework.error.BadRequestResponse
import de.thm.mni.mailbackend.framework.error.ConflictResponse
import de.thm.mni.mailbackend.framework.error.DefaultApiErrors
import de.thm.mni.mailbackend.framework.error.NotFoundResponse
import de.thm.mni.mailbackend.framework.error.UnprocessableEntityResponse
import de.thm.mni.mailbackend.framework.error.UnsupportedMediaTypeResponse
import de.thm.mni.mailbackend.mail.EmailService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.headers.Header
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.net.URI
import java.util.UUID

/**
 * REST API for the emails of the current user (`/api/v1/emails`).
 *
 * The controller only translates between HTTP and the business layer: it converts DTOs into
 * domain objects, calls the [EmailService], and converts the result back into DTOs.
 * Business rules and storage are not its concern.
 *
 * The `@Tag`, `@Operation`, and `@ApiResponse` annotations only add descriptions to the
 * generated OpenAPI specification; paths, parameters, and bodies are derived from the Spring
 * annotations.
 *
 * @property emailService business logic for emails, injected by Spring
 */
@Tag(name = "Emails")
@DefaultApiErrors
@RestController
@RequestMapping("/api/v1/emails", produces = [MediaType.APPLICATION_JSON_VALUE])
class EmailRestApi(private val emailService: EmailService) {

    /**
     * Lists one page of email summaries, newest first.
     *
     * Invalid values (for example `size=0` or `status=foo`) answer `400`.
     *
     * @param page zero-based page number
     * @param size number of emails per page, 1 to 100
     * @param status only emails with this status, or all if omitted
     * @param source only emails with this source, or all if omitted
     * @return the requested page
     */
    @Operation(
        operationId = "listEmails",
        summary = "List a page of email summaries",
        description = "Returns the emails of the current user, the newest first. " +
            "The filters `status` and `source` can be combined. A page after the last one is empty.",
    )
    @ApiResponse(responseCode = "200", description = "The requested page.")
    @BadRequestResponse
    @GetMapping
    fun listEmails(
        @Parameter(description = "Zero-based page number.")
        @RequestParam(defaultValue = "0") @Min(0) page: Int,
        @Parameter(description = "Number of emails per page.")
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) size: Int,
        @Parameter(description = "Only emails with this status. All emails if omitted.")
        @RequestParam(required = false) status: EmailStatusDto?,
        @Parameter(description = "Only emails with this source. All emails if omitted.")
        @RequestParam(required = false) source: EmailSourceDto?,
    ): EmailPage =
        emailService.list(status?.toDomain(), source?.toDomain(), page, size).toEmailPage()

    /**
     * Creates a new email with the status `draft` and the source `intern`.
     *
     * A `ResponseEntity` is used because the API contract requires a `Location` header,
     * which cannot be set with annotations alone. `@ResponseStatus` has no effect at runtime
     * here, but tells springdoc that the success code is `201`.
     *
     * @param request writable data of the new email, validated by `@Valid`
     * @return `201 Created` with the created email and a `Location` header pointing to it
     */
    @Operation(
        operationId = "createEmail",
        summary = "Create an email as draft",
        description = "Creates an email with the status `draft` and the source `intern`. " +
            "If `from` is omitted, the address of the current user is used; another address is rejected (`422`).",
    )
    @ApiResponse(
        responseCode = "201",
        description = "The created email.",
        headers = [
            Header(
                name = "Location",
                description = "Path of the created email.",
                required = true,
                schema = Schema(type = "string", format = "uri-reference"),
            ),
        ],
    )
    @BadRequestResponse
    @UnsupportedMediaTypeResponse
    @UnprocessableEntityResponse
    @PostMapping(consumes = [MediaType.APPLICATION_JSON_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    fun createEmail(@Valid @RequestBody request: EmailCreate): ResponseEntity<EmailDetail> {
        val email = emailService.create(request.toMessage(CURRENT_USER_EMAIL))
        return ResponseEntity
            .created(URI.create("/api/v1/emails/${email.id}"))
            .body(email.toDetail())
    }

    /**
     * Returns all data of one email.
     *
     * @param emailId identifier of the email
     * @return the email; an unknown id answers `404`
     */
    @Operation(
        operationId = "getEmail",
        summary = "Read one email in detail",
        description = "Returns all data of an email, including its metadata and the metadata of its attachments.",
    )
    @ApiResponse(responseCode = "200", description = "The email.")
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping("/{emailId}")
    fun getEmail(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
    ): EmailDetail =
        emailService.get(emailId).toDetail()

    /**
     * Replaces the writable data of an email.
     *
     * @param emailId identifier of the email
     * @param request complete writable data of the email, validated by `@Valid`
     * @return the updated email; an unknown id answers `404`, a sent email `409`
     */
    @Operation(
        operationId = "updateEmail",
        summary = "Replace the writable data of an email",
        description = "Replaces all writable data of a draft or failed email. Omitted lists become empty. " +
            "Attachments stay unchanged. A sent email is read-only (`409`).",
    )
    @ApiResponse(responseCode = "200", description = "The updated email.")
    @BadRequestResponse
    @NotFoundResponse
    @ConflictResponse
    @UnsupportedMediaTypeResponse
    @UnprocessableEntityResponse
    @PutMapping("/{emailId}", consumes = [MediaType.APPLICATION_JSON_VALUE])
    fun updateEmail(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Valid @RequestBody request: EmailUpdate,
    ): EmailDetail =
        emailService.update(emailId, request.toMessage(CURRENT_USER_EMAIL)).toDetail()

    /**
     * Deletes an email permanently.
     *
     * @param emailId identifier of the email
     */
    @Operation(
        operationId = "deleteEmail",
        summary = "Delete an email permanently",
        description = "Deletes an email in any status, together with its attachments and send attempts.",
    )
    @ApiResponse(responseCode = "204", description = "The email was deleted.")
    @BadRequestResponse
    @NotFoundResponse
    @DeleteMapping("/{emailId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteEmail(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
    ) {
        emailService.delete(emailId)
    }

    private companion object {
        /** Address of the current user until authentication (JWT) is implemented. */
        const val CURRENT_USER_EMAIL = "alex.becker@mni.thm.de"
    }
}
