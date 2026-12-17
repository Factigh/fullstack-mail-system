package de.thm.mni.mailbackend.mail.api

import io.swagger.v3.oas.annotations.media.ArraySchema
import io.swagger.v3.oas.annotations.media.Schema
/**
 * Response body with one page of email summaries (`GET /api/v1/emails`).
 *
 * @property data email summaries on this page
 * @property page zero-based number of this page
 * @property size requested number of elements per page
 * @property totalElements number of emails that match the filters
 * @property totalPages number of pages, `0` if nothing matches
 */
@Schema(description = "One page of email summaries.")
data class EmailPage(
    @field:ArraySchema(arraySchema = Schema(description = "Email summaries on this page, the newest first."))
    val data: List<EmailSummary>,
    @field:Schema(description = "Zero-based number of this page.", example = "0")
    val page: Int,
    @field:Schema(description = "Requested number of emails per page.", example = "20")
    val size: Int,
    @field:Schema(description = "Number of emails that match the filters.", example = "12")
    val totalElements: Long,
    @field:Schema(description = "Number of pages, `0` if no email matches.", example = "1")
    val totalPages: Int,
)
