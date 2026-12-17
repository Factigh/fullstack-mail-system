package de.thm.mni.mailbackend.framework.error

import io.swagger.v3.oas.annotations.media.Schema

/**
 * Shape of every error response, used only to document it in the OpenAPI specification.
 *
 * The responses themselves are Spring `ProblemDetail` objects built by [ApiExceptionHandler].
 * This class describes the same JSON, because springdoc cannot derive it from the handler.
 */
@Schema(
    name = "ProblemDetail",
    description = "Error response as defined in RFC 9457 (Problem Details for HTTP APIs).",
)
data class ProblemResponse(
    @field:Schema(description = "Short name of the error type.", example = "NotFound")
    val title: String,

    @field:Schema(description = "HTTP status code.", example = "404")
    val status: Int,

    @field:Schema(
        description = "Explanation for the client. It never contains internal details.",
        example = "The email 6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01 does not exist.",
    )
    val detail: String,

    @field:Schema(
        description = "Path of the request that caused the error.",
        example = "/api/v1/emails/6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01",
    )
    val instance: String,

    @field:Schema(description = "Broken validation rules, only for `422` responses with invalid fields.")
    val errors: List<FieldErrorResponse>?,
)

/** One broken validation rule of a request body. */
@Schema(name = "FieldError")
data class FieldErrorResponse(
    @field:Schema(description = "What is wrong with the field.", example = "Subject must not be blank.")
    val detail: String,

    @field:Schema(description = "JSON pointer to the field (RFC 6901).", example = "/subject")
    val pointer: String,
)
