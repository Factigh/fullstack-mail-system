package de.thm.mni.mailbackend.framework.error

import io.swagger.v3.oas.annotations.media.Content
import io.swagger.v3.oas.annotations.media.ExampleObject
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse

/*
 * Meta-annotations that document the error responses of the API (lecture slide 183).
 *
 * Each annotation stands for one `@ApiResponse` with the `ProblemDetail` body, so a controller
 * method only names the errors it can answer, for example `@NotFoundResponse`, instead of
 * repeating the whole `@ApiResponse` declaration. The texts match the error policy of the API.
 */

private const val PROBLEM_JSON = "application/problem+json"

/**
 * Documents the error that every operation can answer. It is placed on the controller classes,
 * so it is not repeated above every method.
 */
@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "500",
    description = "Unexpected error in the server. The response never contains internal details such as stack traces.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "InternalServerError", "status": 500, "detail": "An unexpected error occurred. Please try again later.", "instance": "/api/v1/emails"}""")],
        ),
    ],
)
annotation class DefaultApiErrors

/** Documents the `400` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "400",
    description = "The request cannot be read: malformed JSON, a missing or `null` property, an unknown property, or an invalid path or query parameter.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [
                ExampleObject(
                    name = "invalidParameter",
                    summary = "A path parameter that is not a UUID",
                    value = """{"title": "BadRequest", "status": 400, "detail": "The parameter 'emailId' has an invalid value.", "instance": "/api/v1/emails/not-a-uuid"}""",
                ),
                ExampleObject(
                    name = "unreadableBody",
                    summary = "A request body with an unknown property",
                    value = """{"title": "BadRequest", "status": 400, "detail": "The request body could not be read. Check the JSON syntax, the property names, and the required properties.", "instance": "/api/v1/emails"}""",
                ),
            ],
        ),
    ],
)
annotation class BadRequestResponse

/** Documents the `404` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "404",
    description = "The email, attachment, or send attempt does not exist.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "NotFound", "status": 404, "detail": "The email 6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01 does not exist.", "instance": "/api/v1/emails/6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01"}""")],
        ),
    ],
)
annotation class NotFoundResponse

/** Documents the `409` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "409",
    description = "The request conflicts with the current state, for example the email was already sent and is read-only.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "Conflict", "status": 409, "detail": "The email 6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c04 was already sent and is read-only.", "instance": "/api/v1/emails/6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c04"}""")],
        ),
    ],
)
annotation class ConflictResponse

/** Documents the `413` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "413",
    description = "The file is larger than 10 MB, or all attachments of the email together are larger than 25 MB.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "PayloadTooLarge", "status": 413, "detail": "The file is larger than 10485760 bytes.", "instance": "/api/v1/emails/6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c02/attachments"}""")],
        ),
    ],
)
annotation class ContentTooLargeResponse

/** Documents the `415` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "415",
    description = "The request has a media type that the operation does not accept.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "UnsupportedMediaType", "status": 415, "detail": "Content-Type 'text/plain' is not supported.", "instance": "/api/v1/emails"}""")],
        ),
    ],
)
annotation class UnsupportedMediaTypeResponse

/** Documents the `422` error response of an operation. */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
@ApiResponse(
    responseCode = "422",
    description = "The request is readable but breaks a validation or business rule. `errors` lists the invalid fields.",
    content = [
        Content(
            mediaType = PROBLEM_JSON,
            schema = Schema(implementation = ProblemResponse::class),
            examples = [ExampleObject(value = """{"title": "UnprocessableEntity", "status": 422, "detail": "The proposed content is syntactically correct but violates validation rules.", "instance": "/api/v1/emails", "errors": [{"detail": "Subject must not be blank.", "pointer": "/subject"}]}""")],
        ),
    ],
)
annotation class UnprocessableEntityResponse
