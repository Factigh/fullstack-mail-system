package de.thm.mni.mailbackend.mail

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.ListCrudRepository
import java.util.UUID

/**
 * Storage for emails with their attachment metadata and send attempts (Spring Data JPA).
 *
 * Spring generates the implementation at startup. [ListCrudRepository] provides `save`,
 * `findById`, `delete`, and the other basic operations. Attachments and send attempts have no
 * repository of their own: they belong to the email and are saved and deleted with it.
 */
interface EmailRepository : ListCrudRepository<Email, UUID> {

    /**
     * Returns one page of emails. A filter that is `null` is not applied. The order and the
     * page are defined by [pageable]; Spring also runs the matching `count` query for the
     * total number of emails.
     *
     * @param status only emails with this status, or all if `null`
     * @param source only emails with this source, or all if `null`
     * @param pageable page number, page size, and order
     * @return the requested page
     */
    @Query(
        """
        select e from Email e
        where (:status is null or e.metadata.status = :status)
          and (:source is null or e.metadata.source = :source)
        """,
    )
    fun findPage(status: EmailStatus?, source: EmailSource?, pageable: Pageable): Page<Email>
}
