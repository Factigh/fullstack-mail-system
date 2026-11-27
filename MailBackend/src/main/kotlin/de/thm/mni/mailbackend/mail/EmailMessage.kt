package de.thm.mni.mailbackend.mail

import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Embeddable
import jakarta.persistence.JoinColumn
import jakarta.persistence.OrderColumn

/**
 * The writable part of an email: addresses, subject, and text.
 *
 * Everything a user can create or change is in this class. Data controlled by the server
 * is in [EmailMetadata].
 *
 * It is a value object without its own identity, so it is `@Embeddable`: sender, subject, and
 * text are columns of the table `emails`. Each address list has its own table, because a
 * column cannot hold a list. `@OrderColumn` keeps the order of the addresses.
 *
 * @property from sender address, column `from_address` because `from` is a reserved word in SQL
 * @property to recipient addresses, table `email_to`
 * @property cc carbon copy addresses, table `email_cc`
 * @property bcc blind carbon copy addresses, table `email_bcc`
 * @property replyTo addresses that replies should be sent to, table `email_reply_to`
 * @property subject subject of the email
 * @property content plain-text body of the email
 */
@Embeddable
data class EmailMessage(
    @Column(name = "from_address", nullable = false, length = EmailAddressRules.MAX_LENGTH)
    val from: String,

    @ElementCollection
    @CollectionTable(name = "email_to", joinColumns = [JoinColumn(name = "email_id")])
    @OrderColumn(name = "list_index")
    @Column(name = "address", nullable = false, length = EmailAddressRules.MAX_LENGTH)
    val to: List<String>,

    @ElementCollection
    @CollectionTable(name = "email_cc", joinColumns = [JoinColumn(name = "email_id")])
    @OrderColumn(name = "list_index")
    @Column(name = "address", nullable = false, length = EmailAddressRules.MAX_LENGTH)
    val cc: List<String>,

    @ElementCollection
    @CollectionTable(name = "email_bcc", joinColumns = [JoinColumn(name = "email_id")])
    @OrderColumn(name = "list_index")
    @Column(name = "address", nullable = false, length = EmailAddressRules.MAX_LENGTH)
    val bcc: List<String>,

    @ElementCollection
    @CollectionTable(name = "email_reply_to", joinColumns = [JoinColumn(name = "email_id")])
    @OrderColumn(name = "list_index")
    @Column(name = "address", nullable = false, length = EmailAddressRules.MAX_LENGTH)
    val replyTo: List<String>,

    @Column(nullable = false, length = EmailMessage.MAX_SUBJECT_LENGTH)
    val subject: String,

    @Column(nullable = false, length = EmailMessage.MAX_CONTENT_LENGTH)
    val content: String,
) {
    /** Number of addresses in `to`, `cc`, and `bcc` together. */
    val recipientCount: Int
        get() = to.size + cc.size + bcc.size

    companion object {
        /** `to`, `cc`, and `bcc` together have at most 100 addresses (rule E2). */
        const val MAX_RECIPIENTS = 100

        /** Maximum length of the subject, the same limit as in `EmailCreate`. */
        const val MAX_SUBJECT_LENGTH = 255

        /** Maximum length of the text, the same limit as in `EmailCreate`. */
        const val MAX_CONTENT_LENGTH = 100_000
    }
}
