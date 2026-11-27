package de.thm.mni.mailbackend.mail

import jakarta.persistence.Column
import jakarta.persistence.Embeddable
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import java.time.OffsetDateTime

/**
 * Read-only information about the life of an email. Only the server changes it (rule E7).
 *
 * The constructor checks the rules M1 and M2 of `domain.md`, so an object created by the
 * application is always in a valid state. It is `@Embeddable`: its attributes are columns of
 * the table `emails`. Enums are stored as text (`DRAFT`), not as numbers, so the data stays
 * readable and a new enum value does not change the meaning of old rows.
 *
 * @property createdAt time the email was created
 * @property updatedAt time the email was last changed
 * @property sentAt time the email was sent successfully, `null` while it was not sent
 * @property status current status of the email
 * @property source origin of the email
 */
@Embeddable
data class EmailMetadata(
    @Column(name = "created_at", nullable = false)
    val createdAt: OffsetDateTime,

    @Column(name = "updated_at", nullable = false)
    val updatedAt: OffsetDateTime,

    @Column(name = "sent_at")
    val sentAt: OffsetDateTime?,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    val status: EmailStatus,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    val source: EmailSource,
) {
    init {
        require(!updatedAt.isBefore(createdAt)) {
            "updatedAt must not be earlier than createdAt (rule M1)"
        }
        require((sentAt != null) == (status == EmailStatus.SENT)) {
            "sentAt must be set if and only if the status is SENT (rule M2)"
        }
    }
}
