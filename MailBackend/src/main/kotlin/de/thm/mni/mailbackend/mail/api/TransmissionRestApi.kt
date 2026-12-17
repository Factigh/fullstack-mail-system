package de.thm.mni.mailbackend.mail.api

import de.thm.mni.mailbackend.framework.error.BadRequestResponse
import de.thm.mni.mailbackend.framework.error.ConflictResponse
import de.thm.mni.mailbackend.framework.error.DefaultApiErrors
import de.thm.mni.mailbackend.framework.error.NotFoundResponse
import de.thm.mni.mailbackend.mail.TransmissionService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.headers.Header
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.net.URI
import java.util.UUID

/**
 * REST API for the send attempts of one email (`/api/v1/emails/{emailId}/transmissions`).
 *
 * Sending is modeled as a resource, as shown in the lecture: instead of
 * `POST /emails/{emailId}/send`, a client creates a transmission.
 *
 * @property transmissionService business logic for sending, injected by Spring
 */
@Tag(name = "Transmissions")
@DefaultApiErrors
@RestController
@RequestMapping("/api/v1/emails/{emailId}/transmissions", produces = [MediaType.APPLICATION_JSON_VALUE])
class TransmissionRestApi(private val transmissionService: TransmissionService) {

    /**
     * Lists all send attempts of an email, the newest first.
     *
     * @param emailId identifier of the email
     * @return the send attempts; an unknown email answers `404`
     */
    @Operation(
        operationId = "listTransmissions",
        summary = "List the send attempts of an email",
        description = "Returns all send attempts of an email, the newest first. A received email has none.",
    )
    @ApiResponse(responseCode = "200", description = "The send attempts.")
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping
    fun listTransmissions(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
    ): List<TransmissionDto> =
        transmissionService.list(emailId).map { it.toDto() }

    /**
     * Sends an email synchronously. The request has no body.
     *
     * A failed attempt is also answered with `201`: the HTTP request succeeded, the mail
     * server did not. The client checks `outcome`. `@ResponseStatus` has no effect at runtime
     * here, but tells springdoc that the success code is `201`.
     *
     * @param emailId identifier of the email
     * @return `201 Created` with the send attempt and a `Location` header; a sent or received
     * email answers `409`
     */
    @Operation(
        operationId = "createTransmission",
        summary = "Send an email (create a transmission)",
        description = "Makes one synchronous send attempt and answers when it is finished. The request has no body. " +
            "On success the email becomes `sent` and read-only; on failure it becomes `error` and can be " +
            "changed and sent again. A sent or received email cannot be sent (`409`).",
    )
    @ApiResponse(
        responseCode = "201",
        description = "The attempt was made. Check `outcome`: a failed attempt is also answered with `201`.",
        headers = [
            Header(
                name = "Location",
                description = "Path of the created send attempt.",
                required = true,
                schema = Schema(type = "string", format = "uri-reference"),
            ),
        ],
    )
    @BadRequestResponse
    @NotFoundResponse
    @ConflictResponse
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createTransmission(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
    ): ResponseEntity<TransmissionDto> {
        val transmission = transmissionService.send(emailId)
        return ResponseEntity
            .created(URI.create("/api/v1/emails/$emailId/transmissions/${transmission.id}"))
            .body(transmission.toDto())
    }

    /**
     * Returns one send attempt.
     *
     * @param emailId identifier of the email
     * @param transmissionId identifier of the send attempt
     * @return the send attempt; an attempt of another email answers `404`
     */
    @Operation(
        operationId = "getTransmission",
        summary = "Read one send attempt",
        description = "Returns one send attempt of an email.",
    )
    @ApiResponse(responseCode = "200", description = "The send attempt.")
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping("/{transmissionId}")
    fun getTransmission(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Parameter(description = "Identifier of the send attempt.") @PathVariable transmissionId: UUID,
    ): TransmissionDto =
        transmissionService.get(emailId, transmissionId).toDto()
}
