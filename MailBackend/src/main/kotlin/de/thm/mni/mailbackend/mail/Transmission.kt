package de.thm.mni.mailbackend.mail

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Result of one send attempt.
 */
enum class TransmissionOutcome {
    /** The mail server accepted the email. */
    SUCCEEDED,

    /** The mail server did not accept the email. */
    FAILED,
}

/**
 * One attempt to send an email (see `domain.md`).
 *
 * An email can have several attempts: an email with the status [EmailStatus.ERROR] can be
 * sent again. The constructor checks rule T1, so an object created by the application is
 * always in a valid state. It is stored in the table `transmissions`.
 *
 * @property id identifier of the attempt
 * @property emailId identifier of the email that was sent. The column `email_id` is written by
 * the relationship in [Email]; this attribute only reads it (`insertable = false`,
 * `updatable = false`), so the column is not mapped twice for writing.
 * @property outcome result of the attempt
 * @property attemptedAt time of the attempt
 * @property failureReason why the attempt failed, `null` if it succeeded
 */
@Entity
@Table(name = "transmissions")
class Transmission(
    @Id
    val id: UUID,

    @Column(name = "email_id", nullable = false, insertable = false, updatable = false)
    val emailId: UUID,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    val outcome: TransmissionOutcome,

    @Column(name = "attempted_at", nullable = false)
    val attemptedAt: OffsetDateTime,

    @Column(name = "failure_reason", length = 1000)
    val failureReason: String?,
) {
    init {
        require((failureReason != null) == (outcome == TransmissionOutcome.FAILED)) {
            "failureReason must be set if and only if the outcome is FAILED (rule T1)"
        }
    }
}
