package de.thm.mni.mailbackend.mail.api

import de.thm.mni.mailbackend.mail.EmailAddressRules
import io.swagger.v3.oas.annotations.media.ArraySchema
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

/**
 * Request body to create a new email (`POST /api/v1/emails`).
 *
 * Only the writable fields of an email are part of this class. Server-controlled data such as
 * the id, the status, or the timestamps is set by the server.
 *
 * Omitted recipient lists are treated as empty lists. The limits follow `domain.md`.
 *
 * @property from sender address; if omitted, the address of the current user is used
 * @property to recipient addresses
 * @property cc carbon copy addresses
 * @property bcc blind carbon copy addresses
 * @property replyTo addresses that replies should be sent to
 * @property subject subject of the email
 * @property content plain-text body of the email
 */
@Schema(
    description = "Writable data of an email. At least one address is required in `to`, `cc`, or `bcc`; " +
        "`to`, `cc`, and `bcc` together have at most 100 addresses. Unknown properties and `null` values " +
        "are rejected.",
    additionalProperties = Schema.AdditionalPropertiesValue.FALSE,
    example = """{
  "to": ["maria.schmidt@mni.thm.de", "jonas.weber@mni.thm.de"],
  "cc": ["lena.fischer@mni.thm.de"],
  "bcc": [],
  "replyTo": [],
  "subject": "Agenda for the project meeting",
  "content": "Hi Jonas,\n\nhere is the agenda for Thursday.\n\nAlex"
}""",
)
@AtLeastOneRecipient
data class EmailCreate(
    @field:Schema(
        description = "Sender address. If omitted, the address of the current user is used. " +
            "Another address is rejected (`422`).",
        example = "alex.becker@mni.thm.de",
    )
    @field:Pattern(regexp = EmailAddressRules.PATTERN, message = "Has to be a valid email address.")
    @field:Size(max = EmailAddressRules.MAX_LENGTH, message = "Has at most 254 characters.")
    val from: String? = null,

    @field:ArraySchema(
        arraySchema = Schema(
            description = "Recipient addresses. No address appears twice, ignoring case. Omitted means empty.",
            example = "[\"maria.schmidt@mni.thm.de\", \"jonas.weber@mni.thm.de\"]",
            requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        ),
        schema = Schema(
            description = "Valid e-mail address (rule A1).",
            pattern = EmailAddressRules.PATTERN,
            maxLength = EmailAddressRules.MAX_LENGTH,
        ),
    )
    @field:Size(max = 50, message = "Has at most 50 addresses.")
    @field:ValidAddressList
    override val to: List<String> = emptyList(),

    @field:ArraySchema(
        arraySchema = Schema(
            description = "Carbon copy addresses, visible to all recipients. Same rules as `to`. Omitted means empty.",
            example = "[\"lena.fischer@mni.thm.de\"]",
            requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        ),
        schema = Schema(
            description = "Valid e-mail address (rule A1).",
            pattern = EmailAddressRules.PATTERN,
            maxLength = EmailAddressRules.MAX_LENGTH,
        ),
    )
    @field:Size(max = 50, message = "Has at most 50 addresses.")
    @field:ValidAddressList
    override val cc: List<String> = emptyList(),

    @field:ArraySchema(
        arraySchema = Schema(
            description = "Blind carbon copy addresses, hidden from the other recipients. Same rules as `to`. Omitted means empty.",
            example = "[]",
            requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        ),
        schema = Schema(
            description = "Valid e-mail address (rule A1).",
            pattern = EmailAddressRules.PATTERN,
            maxLength = EmailAddressRules.MAX_LENGTH,
        ),
    )
    @field:Size(max = 50, message = "Has at most 50 addresses.")
    @field:ValidAddressList
    override val bcc: List<String> = emptyList(),

    @field:ArraySchema(
        arraySchema = Schema(
            description = "Addresses that replies should be sent to. Same rules as `to`. Omitted means empty.",
            example = "[]",
            requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        ),
        schema = Schema(
            description = "Valid e-mail address (rule A1).",
            pattern = EmailAddressRules.PATTERN,
            maxLength = EmailAddressRules.MAX_LENGTH,
        ),
    )
    @field:Size(max = 50, message = "Has at most 50 addresses.")
    @field:ValidAddressList
    val replyTo: List<String> = emptyList(),

    @field:Schema(description = "Subject of the email. Must not be blank.", example = "Agenda for the project meeting")
    @field:NotBlank(message = "Subject must not be blank.")
    @field:Size(max = 255, message = "Subject has at most 255 characters.")
    val subject: String,

    @field:Schema(
        description = "Plain-text body of the email. Must not be blank.",
        example = "Hi Jonas,\n\nhere is the agenda for Thursday.\n\nAlex",
    )
    @field:NotBlank(message = "Content must not be blank.")
    @field:Size(max = 100_000, message = "Content has at most 100000 characters.")
    val content: String,
) : HasRecipients
