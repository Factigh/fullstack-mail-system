package de.thm.mni.mailbackend.mail

import org.slf4j.LoggerFactory
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional
import java.io.ByteArrayInputStream
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Fills an empty database with example emails when the backend starts, so the client shows a
 * realistic mailbox right away.
 *
 * The examples cover every state of the domain: drafts, sent and failed emails with their send
 * attempts, received emails, and attachments. Received emails (`source = EXTERN`) cannot be
 * created through the API, so this is the only way to have them until real emails are received.
 *
 * The identifiers are fixed, so the attachment files on disk are overwritten on every start
 * instead of piling up. The class can be switched off with `mail.demo-data.enabled: false`.
 *
 * @property emailRepository storage for the example emails
 * @property fileStore storage for the content of the example attachments
 */
@Component
@ConditionalOnProperty(name = ["mail.demo-data.enabled"], havingValue = "true", matchIfMissing = true)
class DemoDataInitializer(
    private val emailRepository: EmailRepository,
    private val fileStore: AttachmentFileStore,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(DemoDataInitializer::class.java)

    /** Creates the example emails if the database contains no email yet. */
    @Transactional
    override fun run(args: ApplicationArguments) {
        if (emailRepository.count() > 0) {
            log.info("Demo data skipped: the database already contains emails")
            return
        }
        val emails = demoEmails()
        emailRepository.saveAll(emails)
        log.info("Created {} demo emails", emails.size)
    }

    private fun demoEmails(): List<Email> = listOf(
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01",
            from = "maria.schmidt@mni.thm.de",
            subject = "Feedback on the REST API design",
            content = "Hi Alex,\n\nI read through the OpenAPI file. Modeling sending as a transmission " +
                "resource is a good idea, it keeps the API consistent.\n\nOne question: should failed " +
                "attempts also answer with 201? Let us discuss it on Thursday.\n\nBest,\nMaria",
            at = "2026-12-03T16:42:00+01:00",
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c02",
            to = listOf("jonas.weber@mni.thm.de"),
            cc = listOf("lena.fischer@mni.thm.de"),
            subject = "Draft: agenda for the project meeting",
            content = "Hi Jonas,\n\nhere is a first agenda for Thursday:\n\n1. Status of the Angular " +
                "client\n2. Design of the mailbox pages\n3. Next steps for authentication\n\nAlex",
            at = "2026-12-03T11:05:00+01:00",
        ).attach(
            id = "a1d0c9e8-0000-4000-8000-000000000001",
            fileName = "agenda.txt",
            text = "Agenda for Thursday\n\n1. Status of the Angular client\n2. Design of the mailbox " +
                "pages\n3. Next steps for authentication\n",
            at = "2026-12-03T14:20:00+01:00",
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c03",
            to = listOf("partner@example.invalid"),
            subject = "Invitation to the project presentation",
            content = "Dear partner,\n\nwe would like to invite you to the presentation of our mail " +
                "system on 18 December.\n\nKind regards,\nAlex Becker",
            at = "2026-12-02T09:30:00+01:00",
        ).attempt(
            id = "7a000000-0000-4000-8000-000000000001",
            at = "2026-12-02T09:31:00+01:00",
            failureReason = "The mail server rejected the recipient partner@example.invalid.",
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c04",
            to = listOf("andrej.sajenko@mni.thm.de"),
            subject = "Question about exercise 4",
            content = "Hello,\n\nis it fine to keep the attachment files on disk and only store their " +
                "metadata in the database?\n\nThank you,\nAlex Becker",
            at = "2026-12-01T18:12:00+01:00",
        ).attempt(id = "7a000000-0000-4000-8000-000000000002", at = "2026-12-01T18:13:00+01:00"),
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c05",
            from = "library@thm.de",
            replyTo = listOf("no-reply@thm.de"),
            subject = "Reminder: loan period ends on 10 December",
            content = "Dear user,\n\nthe loan period of the following item ends soon:\n\n" +
                "\"Web Application Architecture\", due 10 December 2026.\n\nYou can extend it online.",
            at = "2026-12-01T08:00:00+01:00",
        ),
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c06",
            from = "jonas.weber@mni.thm.de",
            cc = listOf("lena.fischer@mni.thm.de"),
            subject = "Notes on the new layout",
            content = "Hey Alex,\n\nI attached my notes on the layout we talked about. The sidebar is " +
                "now on the left.\n\nJonas",
            at = "2026-11-30T20:47:00+01:00",
            attachments = listOf(
                DemoAttachment(
                    id = "a1d0c9e8-0000-4000-8000-000000000002",
                    fileName = "layout-inbox.txt",
                    text = "Inbox layout\n\n- Sidebar with the folders on the left\n- List of emails " +
                        "in the middle, the newest first\n",
                ),
                DemoAttachment(
                    id = "a1d0c9e8-0000-4000-8000-000000000003",
                    fileName = "layout-detail.txt",
                    text = "Detail layout\n\n- Subject and status at the top\n- Addresses, text, " +
                        "attachments, and send attempts below\n",
                ),
            ),
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c07",
            to = listOf("lena.fischer@mni.thm.de", "jonas.weber@mni.thm.de"),
            subject = "Database schema for the mail system",
            content = "Hi both,\n\nthe JPA mapping is done. All tables are created by Hibernate at " +
                "startup. I attached an overview of the tables.\n\nAlex",
            at = "2026-11-28T15:20:00+01:00",
        ).attach(
            id = "a1d0c9e8-0000-4000-8000-000000000004",
            fileName = "tables.txt",
            text = "Tables\n\nemails, email_to, email_cc, email_bcc, email_reply_to, attachments, " +
                "transmissions\n",
            at = "2026-11-28T15:22:00+01:00",
        ).attempt(id = "7a000000-0000-4000-8000-000000000003", at = "2026-11-28T15:24:00+01:00"),
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c08",
            from = "lena.fischer@mni.thm.de",
            subject = "Re: Database schema for the mail system",
            content = "Looks good! One small thing: should the address lists keep their order?\n\nLena",
            at = "2026-11-28T16:02:00+01:00",
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c09",
            to = listOf("team@mni.thm.de"),
            subject = "Notes from the sprint review",
            content = "Hello team,\n\nthe notes from today:\n\n- Backend: persistence with JPA is done\n" +
                "- Client: Angular project created\n- Open: authentication with JWT\n\nAlex",
            at = "2026-11-27T17:45:00+01:00",
        ).attempt(id = "7a000000-0000-4000-8000-000000000004", at = "2026-11-27T17:46:00+01:00"),
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c10",
            from = "it-service@thm.de",
            subject = "Planned maintenance on Saturday",
            content = "Dear users,\n\nthe e-mail servers are not available on Saturday from 06:00 to " +
                "09:00 because of planned maintenance.\n\nYour IT service",
            at = "2026-11-26T10:15:00+01:00",
        ),
        draft(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c11",
            to = listOf("maria.schmidt@mni.thm.de"),
            subject = "Slides for the presentation",
            content = "Hi Maria,\n\nI started with the slides, but they are not finished yet.\n\nAlex",
            at = "2026-11-25T13:00:00+01:00",
        ),
        received(
            id = "6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c12",
            from = "maria.schmidt@mni.thm.de",
            to = listOf(CURRENT_USER_EMAIL, "jonas.weber@mni.thm.de"),
            subject = "Room for Thursday",
            content = "We have room A 20.1.08 from 14:00 to 16:00.\n\nMaria",
            at = "2026-11-24T09:12:00+01:00",
        ),
    )

    /** An email written by the current user that was not sent yet. */
    private fun draft(
        id: String,
        to: List<String>,
        cc: List<String> = emptyList(),
        subject: String,
        content: String,
        at: String,
    ): Email {
        val time = OffsetDateTime.parse(at)
        return Email(
            id = UUID.fromString(id),
            message = EmailMessage(CURRENT_USER_EMAIL, to, cc, emptyList(), emptyList(), subject, content),
            metadata = EmailMetadata(time, time, null, EmailStatus.DRAFT, EmailSource.INTERN),
        )
    }

    /**
     * An email received from outside the system, addressed to the current user. It is delivered
     * and read-only (status `SENT`) and has no send attempts, because it was not sent from here.
     */
    private fun received(
        id: String,
        from: String,
        to: List<String> = listOf(CURRENT_USER_EMAIL),
        cc: List<String> = emptyList(),
        replyTo: List<String> = emptyList(),
        subject: String,
        content: String,
        at: String,
        attachments: List<DemoAttachment> = emptyList(),
    ): Email {
        val time = OffsetDateTime.parse(at)
        return Email(
            id = UUID.fromString(id),
            message = EmailMessage(from, to, cc, emptyList(), replyTo, subject, content),
            metadata = EmailMetadata(time, time, time, EmailStatus.SENT, EmailSource.EXTERN),
            initialAttachments = attachments.map { storeFile(it.id, it.fileName, it.text) },
        )
    }

    /** Stores a text file and adds it as an attachment to a draft. */
    private fun Email.attach(id: String, fileName: String, text: String, at: String): Email {
        addAttachment(storeFile(id, fileName, text), OffsetDateTime.parse(at))
        return this
    }

    /** Writes a text file to the attachment store and returns its metadata. */
    private fun storeFile(id: String, fileName: String, text: String): Attachment {
        val attachmentId = UUID.fromString(id)
        val bytes = text.toByteArray(Charsets.UTF_8)
        // The file of the previous start is still on disk under the same fixed id, and save
        // never overwrites a file, so it is deleted first.
        fileStore.delete(attachmentId)
        fileStore.save(attachmentId) { ByteArrayInputStream(bytes) }
        return Attachment(attachmentId, fileName, "text/plain", bytes.size.toLong())
    }

    /** Records a send attempt; without a failure reason it succeeds. */
    private fun Email.attempt(id: String, at: String, failureReason: String? = null): Email {
        val outcome = if (failureReason == null) TransmissionOutcome.SUCCEEDED else TransmissionOutcome.FAILED
        recordTransmission(Transmission(UUID.fromString(id), this.id, outcome, OffsetDateTime.parse(at), failureReason))
        return this
    }

    private data class DemoAttachment(val id: String, val fileName: String, val text: String)

    private companion object {
        /** Address of the current user until authentication (JWT) is implemented. */
        const val CURRENT_USER_EMAIL = "alex.becker@mni.thm.de"
    }
}
