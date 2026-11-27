# Object-Relational Mapping

Answers to the warm-up questions of exercise PART 04 and the design decisions for persisting the mail system.

## 1. Warm-up Questions

### 1.1 Terminology

| Term | Definition | Role in our system |
|---|---|---|
| **ORM** (Object-Relational Mapping) | A technique that maps classes to tables, objects to rows, attributes to columns, and object references to foreign keys. The application works with objects; the ORM generates the SQL. | `Email`, `Attachment`, and `Transmission` are mapped to tables. The services never write SQL. |
| **JPA** (Jakarta Persistence API) | A Java **specification** for ORM. It defines the mapping annotations (`@Entity`, `@Id`, `@OneToMany`, ...), the API to manage entities, and the query language JPQL. It is a standard, not an implementation. | We only use JPA annotations in the domain classes. |
| **Hibernate** | An implementation of JPA, and the default in Spring Boot. It translates mappings and method calls into SQL statements. | Creates the tables at startup and all SQL at runtime. |
| **JDBC** (Java Database Connectivity) | The standard Java API to open connections to relational databases and execute SQL statements (`Connection`, `PreparedStatement`, `ResultSet`). | Hibernate uses JDBC internally to send its SQL. |
| **JDBC Driver** | The implementation of the JDBC API for one concrete database. It translates JDBC calls into the network or file protocol of that database. It is only needed at runtime. | `com.h2database:h2` for H2 now, `org.postgresql:postgresql` for PostgreSQL later (`runtimeOnly` in `build.gradle.kts`). |

The layers work together like this:

```
Service -> Spring Data repository -> JPA (Hibernate) -> JDBC API -> JDBC driver -> Database
```

### 1.2 Understanding

**1. Why do many developers use a no-argument constructor and nullable attributes for JPA entities?**

The JPA provider creates an entity by reflection with a no-argument constructor and fills the attributes from the database row afterwards. Between these two steps the object exists without data, so all attributes must accept `null`. In Kotlin, a class with non-null attributes and without a no-argument constructor cannot be created this way, so many developers write `var x: String? = null`.

The price is that the class cannot protect a valid state: every attribute can be `null` and every attribute can be changed from outside. We avoid this with the Kotlin `noarg` compiler plugin (exercise 3.2). It generates the no-argument constructor at compile time, but our source code cannot call it. Our code keeps non-null types and constructors that check the domain rules. One limitation stays: data loaded from the database does not pass through our constructors, so invalid values in the database bypass the checks.

**2. What are the owning side and the inverse side of a bidirectional mapping?**

- The **owning side** is the attribute in the class whose table contains the foreign key. It defines the mapping (`@JoinColumn`), and only changes on this side are written to the database.
- The **inverse side** is the attribute in the other class. It refers to the owning side with `mappedBy` and is a read-only mirror: a change that is only made on the inverse side is not saved.

In a one-to-many relationship the "many" side is always the owning side, because the foreign key is in its table. In a unidirectional mapping only the owning side exists.

**3. What is the main difference between PostgreSQL and H2?**

PostgreSQL is a standalone database server: a separate process that the application reaches over the network, with persistent storage, made for production. H2 is a small database written in Java that runs **inside the application** (embedded). It can keep all data in memory, needs no installation, and is therefore convenient for development and tests. With an in-memory configuration, all data is lost when the application stops.

Their SQL dialects differ in details, so a test that passes on H2 does not prove that the same code works on PostgreSQL.

**4. What can we do if our attribute naming conventions differ from the database column naming conventions?**

- Name the column explicitly: `@Column(name = "first_name")`, and likewise `@Table(name = ...)`, `@JoinColumn(name = ...)`, `@CollectionTable(name = ...)`.
- Use a global naming strategy. Spring Boot already uses one that converts camel case to snake case (`firstName` becomes `first_name`), so many columns need no annotation.

An explicit name is also needed when an attribute name is a reserved word in SQL. Our email has an attribute `from`, which is mapped to the column `from_address`.

### 1.3 JPA Entity Implementation Styles

| | Style 1: nullable `var`s, secondary constructor | Style 2: primary constructor with non-null `val`s |
|---|---|---|
| Valid state | Not guaranteed: every attribute can be `null` and can be changed from outside | Guaranteed at creation: non-null types, values are set in the constructor |
| Encapsulation | None, every attribute is publicly writable | Immutable attributes |
| Identifier | `id` stays `null`; without `@GeneratedValue` the application must remember to set it, otherwise saving fails | Always set at creation (`UUID.randomUUID()`) |
| Null handling in the code | `!!` or null checks everywhere | None |
| JPA requirements | Has no no-argument constructor either, so it also needs a plugin or an additional constructor | Needs the `noarg` plugin; Hibernate writes the immutable fields by reflection |
| Database constraints | `nullable = false` is declared | `nullable = false` is missing, so the columns accept `NULL` although Kotlin does not |
| Updates | Change the attribute directly | Not possible with `val`; a new object or a mutable design is needed |

Style 2 also declares a secondary constructor that is not needed, because the primary constructor already has a default value for `id`.

**Our decision: style 2 with the `noarg` plugin, adapted for changes.**

- Attributes that never change (for example `id`) are `val`.
- Attributes that change (for example the status of an email) are `var` with a `private set`. They can only be changed through methods of the class that check the domain rules, for example "a sent email is read-only" (rule E6).
- Columns that must not be empty are declared with `nullable = false`, so the database enforces the same rule as Kotlin.
- Entities are regular classes, not data classes (lecture slide 107): a data class compares all attributes, while a database row is identified by its key, and comparing all attributes would load lazy relationships.

## 2. N+1 Problem

The analysis uses the JPA example project from Moodle with the SQL logging `logging.level.org.hibernate.SQL: DEBUG`. The example data contains 7 users.

### Affected operation

`GET /statistics/user-audiobook-count` returns the number of audiobooks per user. It is implemented in `StatisticsService.getAudiobookCounts()`:

```kotlin
userRepository.findAll().map { user ->
  UserAudiobookCount(user.email, user.audiobooks.size)
}
```

### SQL log of one request

```
select u1_0.id,u1_0.city,u1_0.house_number,u1_0.street,u1_0.zip_code,u1_0.email,u1_0.first_name,u1_0.last_name from users u1_0
select r1_0.user_id,r1_0.roles from user_roles r1_0 where r1_0.user_id=?                (7 times)
select a1_0.user_id,a1_0.audiobook_id,a1_0.acquisition_date,a2_0.id,a2_0.description,a2_0.title
  from book_ownership a1_0 left join audiobooks a2_0 on a2_0.id=a1_0.audiobook_id
  where a1_0.user_id=?                                                                   (7 times)
```

One request executes **15 statements**:

| Statement | Count | Cause |
|---|---|---|
| `select ... from users` | 1 | `findAll()` loads all users. |
| `select ... from user_roles where user_id=?` | 7 | `roles` is an `@ElementCollection(fetch = EAGER)`. Hibernate loads it immediately, but with one separate statement per user. |
| `select ... from book_ownership ... where user_id=?` | 7 | `audiobooks` is a `@OneToMany`, which is `LAZY` by default. Reading `user.audiobooks.size` loads the collection of each user with its own statement. |

This is the N+1 problem: 1 statement loads N entities, and then N further statements load a relationship of each entity. Here it happens twice, so the number of statements is 1 + 2N and grows linearly with the number of users. With 1000 users, the request would execute 2001 statements.

The operation also **over-fetches**: it needs only one number per user, but it loads the address and the roles of every user and, through the join with `audiobooks`, the title and description of every audiobook.

### Solution

The counting is moved into the database with one aggregate JPQL query. It returns only the email and the count, so no `User` entity and none of its relationships are loaded.

```kotlin
interface UserRepository : ListCrudRepository<User, UUID> {
    @Query(
        """
        select new de.thm.mni.backend.statistics.UserAudiobookCount(u.email, count(o))
        from User u left join u.audiobooks o
        group by u.id, u.email
        """
    )
    fun countAudiobooksPerUser(): List<UserAudiobookCount>
}
```

`StatisticsService.getAudiobookCounts()` returns `userRepository.countAudiobooksPerUser()`. `UserAudiobookCount.count` is changed from `Int` to `Long`, because `count` returns a `Long` in JPQL. The `left join` keeps users without audiobooks in the result with a count of `0`.

After the change, the same request executes **one statement**, independent of the number of users, and returns the same counts:

```
select u1_0.email,count((a1_0.audiobook_id,a1_0.user_id)) from users u1_0 left join book_ownership a1_0 on u1_0.id=a1_0.user_id group by u1_0.id,u1_0.email
```

Other solutions would be `join fetch` in a JPQL query or an `@EntityGraph`, which load the users together with their audiobooks in one statement. They remove the additional statements, but they still load all audiobooks only to count them. The aggregate query is therefore the better fit for this operation.

## 3. Mapping of the Mail System

The domain classes are mapped directly with JPA annotations. The in-memory repository of exercise 3 was replaced by a Spring Data interface; the API layer and the services kept their structure.

### Tables

| Class | Mapping | Table |
|---|---|---|
| `Email` | `@Entity`, root of the aggregate | `emails` |
| `EmailMessage` | `@Embeddable` in `Email` | columns of `emails` (`from_address`, `subject`, `content`) |
| `EmailMessage.to`, `cc`, `bcc`, `replyTo` | `@ElementCollection` with `@OrderColumn` | `email_to`, `email_cc`, `email_bcc`, `email_reply_to` |
| `EmailMetadata` | `@Embeddable` in `Email` | columns of `emails` (`created_at`, `updated_at`, `sent_at`, `status`, `source`) |
| `Attachment` | `@Entity`, unidirectional `@OneToMany` from `Email` | `attachments` with the foreign key `email_id` |
| `Transmission` | `@Entity`, unidirectional `@OneToMany` from `Email` | `transmissions` with the foreign key `email_id` |

### Decisions

- **Aggregate:** Attachments and send attempts have no repository of their own. They are only changed through methods of `Email` and are saved and deleted with it (`cascade = ALL`, `orphanRemoval = true`). This keeps rule E6 (a sent email is read-only) in one place.
- **Embeddables for value objects:** `EmailMessage` and `EmailMetadata` have no identity of their own, so they are columns of `emails` instead of separate tables. They stay immutable data classes; a change replaces the whole object.
- **Identifiers:** The application generates all ids with `UUID.randomUUID()`, so no `@GeneratedValue` is used, as recommended in the lecture.
- **Optimistic locking:** `Email` has a `@Version` attribute. A change based on an outdated version is rejected with `409 Conflict`. Spring Data also uses the version to recognize a new email, so `save` inserts it directly instead of looking it up first.
- **Enums as text:** `@Enumerated(EnumType.STRING)` stores `DRAFT` instead of a number, so the rows stay readable and adding an enum value does not change old rows.
- **Lazy loading and N+1:** All collections are lazy (the default). The email list only needs the number of attachments of each email; `@BatchSize(size = 100)` loads the attachments of a whole page with one statement instead of one statement per email.
- **Open session in view:** The REST controllers convert entities into DTOs after the service returned, so lazy collections are loaded during this conversion. `spring.jpa.open-in-view` keeps the session open until the response is written. It is enabled explicitly to document this decision.
- **Transactions:** Every public service method is `@Transactional`. Changes to a loaded email are written at the end of the transaction (dirty checking), so only new emails are passed to `save`.
