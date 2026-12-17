package de.thm.mni.mailbackend.mail.api

import de.thm.mni.mailbackend.framework.error.BadRequestResponse
import de.thm.mni.mailbackend.framework.error.ConflictResponse
import de.thm.mni.mailbackend.framework.error.ContentTooLargeResponse
import de.thm.mni.mailbackend.framework.error.DefaultApiErrors
import de.thm.mni.mailbackend.framework.error.NotFoundResponse
import de.thm.mni.mailbackend.framework.error.UnprocessableEntityResponse
import de.thm.mni.mailbackend.framework.error.UnsupportedMediaTypeResponse
import de.thm.mni.mailbackend.mail.AttachmentService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.headers.Header
import io.swagger.v3.oas.annotations.media.Content
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.core.io.InputStreamResource
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.net.URI
import java.nio.charset.StandardCharsets
import java.util.UUID

/**
 * REST API for the attachments of one email (`/api/v1/emails/{emailId}/attachments`).
 *
 * The metadata of an attachment (`.../{attachmentId}`) and its bytes (`.../{attachmentId}/content`)
 * are two different resources, as defined in `openapi.yaml`.
 *
 * @property attachmentService business logic for attachments, injected by Spring
 */
@Tag(name = "Attachments")
@DefaultApiErrors
@RestController
@RequestMapping("/api/v1/emails/{emailId}/attachments", produces = [MediaType.APPLICATION_JSON_VALUE])
class AttachmentRestApi(private val attachmentService: AttachmentService) {

    /**
     * Lists the metadata of all attachments of an email.
     *
     * @param emailId identifier of the email
     * @return the attachment metadata; an unknown email answers `404`
     */
    @Operation(
        operationId = "listAttachments",
        summary = "List the attachment metadata of an email",
        description = "Returns the metadata of all attachments of an email, in upload order.",
    )
    @ApiResponse(responseCode = "200", description = "The attachment metadata.")
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping
    fun listAttachments(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
    ): List<AttachmentMetadata> =
        attachmentService.list(emailId).map { it.toMetadata() }

    /**
     * Uploads one file as `multipart/form-data` in the part named `file`.
     *
     * `@ResponseStatus` has no effect at runtime here, but tells springdoc that the success
     * code is `201`.
     *
     * @param emailId identifier of the email
     * @param file the uploaded file
     * @return `201 Created` with the metadata and a `Location` header; a sent email answers `409`,
     * a broken rule `422`, a file that is too large `413`
     */
    @Operation(
        operationId = "uploadAttachment",
        summary = "Upload one attachment",
        description = "Adds one file to a draft or failed email. An email has at most 10 attachments; " +
            "a file has at most 10 MB, all attachments together at most 25 MB. Empty files are rejected.",
    )
    @ApiResponse(
        responseCode = "201",
        description = "The metadata of the stored attachment.",
        headers = [
            Header(
                name = "Location",
                description = "Path of the created attachment metadata.",
                required = true,
                schema = Schema(type = "string", format = "uri-reference"),
            ),
        ],
    )
    @BadRequestResponse
    @NotFoundResponse
    @ConflictResponse
    @ContentTooLargeResponse
    @UnsupportedMediaTypeResponse
    @UnprocessableEntityResponse
    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    fun uploadAttachment(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Parameter(description = "The file to attach.") @RequestParam("file") file: MultipartFile,
    ): ResponseEntity<AttachmentMetadata> {
        val attachment = attachmentService.add(emailId, file.toUpload())
        return ResponseEntity
            .created(URI.create("/api/v1/emails/$emailId/attachments/${attachment.id}"))
            .body(attachment.toMetadata())
    }

    /**
     * Returns the metadata of one attachment.
     *
     * @param emailId identifier of the email
     * @param attachmentId identifier of the attachment
     * @return the metadata; an attachment of another email answers `404`
     */
    @Operation(
        operationId = "getAttachmentMetadata",
        summary = "Read the metadata of one attachment",
        description = "Returns the file name, MIME type, and size of one attachment, but not its content.",
    )
    @ApiResponse(responseCode = "200", description = "The attachment metadata.")
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping("/{attachmentId}")
    fun getAttachmentMetadata(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Parameter(description = "Identifier of the attachment.") @PathVariable attachmentId: UUID,
    ): AttachmentMetadata =
        attachmentService.get(emailId, attachmentId).toMetadata()

    /**
     * Downloads the bytes of one attachment. The headers carry the MIME type, the file name,
     * and the size.
     *
     * The mapping produces any media type, because the response has the MIME type of the file.
     *
     * @param emailId identifier of the email
     * @param attachmentId identifier of the attachment
     * @return the file content
     */
    @Operation(
        operationId = "downloadAttachmentContent",
        summary = "Download the file of one attachment",
        description = "Returns the bytes of the file. `Content-Type` is the MIME type of the attachment, " +
            "`Content-Disposition` carries the original file name.",
    )
    @ApiResponse(
        responseCode = "200",
        description = "The file content. Its media type is the MIME type of the attachment.",
        headers = [
            Header(name = "Content-Disposition", description = "`attachment` with the original file name."),
            Header(name = "Content-Length", description = "Size of the file in bytes."),
        ],
        content = [
            Content(
                mediaType = MediaType.ALL_VALUE,
                schema = Schema(type = "string", format = "binary"),
            ),
        ],
    )
    @BadRequestResponse
    @NotFoundResponse
    @GetMapping("/{attachmentId}/content", produces = [MediaType.ALL_VALUE])
    fun downloadAttachmentContent(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Parameter(description = "Identifier of the attachment.") @PathVariable attachmentId: UUID,
    ): ResponseEntity<InputStreamResource> {
        val content = attachmentService.openContent(emailId, attachmentId)
        val attachment = content.attachment
        val disposition = ContentDisposition.attachment()
            .filename(attachment.fileName, StandardCharsets.UTF_8)
            .build()

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(attachment.mimeType))
            .contentLength(attachment.size)
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .body(InputStreamResource(content.stream))
    }

    /**
     * Deletes one attachment and its file.
     *
     * @param emailId identifier of the email
     * @param attachmentId identifier of the attachment
     */
    @Operation(
        operationId = "deleteAttachment",
        summary = "Delete one attachment",
        description = "Deletes the attachment and its file from a draft or failed email.",
    )
    @ApiResponse(responseCode = "204", description = "The attachment was deleted.")
    @BadRequestResponse
    @NotFoundResponse
    @ConflictResponse
    @DeleteMapping("/{attachmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteAttachment(
        @Parameter(description = "Identifier of the email.") @PathVariable emailId: UUID,
        @Parameter(description = "Identifier of the attachment.") @PathVariable attachmentId: UUID,
    ) {
        attachmentService.delete(emailId, attachmentId)
    }
}
