import { EmailDetail, Transmission } from '../models/email';

/*
 * Static example data for the mail client. It is only used until the client talks to the
 * backend. The current user is alex.becker@mni.thm.de, the same user as in the backend.
 */

export const CURRENT_USER_EMAIL = 'alex.becker@mni.thm.de';

export const SAMPLE_EMAILS: EmailDetail[] = [
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c01',
    from: 'maria.schmidt@mni.thm.de',
    to: [CURRENT_USER_EMAIL],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Feedback on the REST API design',
    content:
      'Hi Alex,\n\nI read through the OpenAPI file. Modeling sending as a transmission resource ' +
      'is a good idea, it keeps the API consistent.\n\nOne question: should failed attempts also ' +
      'answer with 201? Let us discuss it on Thursday.\n\nBest,\nMaria',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-12-03T16:42:00+01:00',
    updatedAt: '2026-12-03T16:42:00+01:00',
    sentAt: '2026-12-03T16:42:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c02',
    from: CURRENT_USER_EMAIL,
    to: ['jonas.weber@mni.thm.de'],
    cc: ['lena.fischer@mni.thm.de'],
    bcc: [],
    replyTo: [],
    subject: 'Draft: agenda for the project meeting',
    content:
      'Hi Jonas,\n\nhere is a first agenda for Thursday:\n\n1. Status of the Angular client\n' +
      '2. Design of the mailbox pages\n3. Next steps for authentication\n\nAlex',
    status: 'draft',
    source: 'intern',
    createdAt: '2026-12-03T11:05:00+01:00',
    updatedAt: '2026-12-03T14:20:00+01:00',
    sentAt: null,
    attachments: [
      {
        id: 'a1d0c9e8-0000-4000-8000-000000000001',
        fileName: 'agenda.pdf',
        mimeType: 'application/pdf',
        size: 84_213,
      },
    ],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c03',
    from: CURRENT_USER_EMAIL,
    to: ['partner@example.invalid'],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Invitation to the project presentation',
    content:
      'Dear partner,\n\nwe would like to invite you to the presentation of our mail system ' +
      'on 18 December.\n\nKind regards,\nAlex Becker',
    status: 'error',
    source: 'intern',
    createdAt: '2026-12-02T09:30:00+01:00',
    updatedAt: '2026-12-02T09:31:00+01:00',
    sentAt: null,
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c04',
    from: CURRENT_USER_EMAIL,
    to: ['andrej.sajenko@mni.thm.de'],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Question about exercise 4',
    content:
      'Hello,\n\nis it fine to keep the attachment files on disk and only store their metadata ' +
      'in the database?\n\nThank you,\nAlex Becker',
    status: 'sent',
    source: 'intern',
    createdAt: '2026-12-01T18:12:00+01:00',
    updatedAt: '2026-12-01T18:13:00+01:00',
    sentAt: '2026-12-01T18:13:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c05',
    from: 'library@thm.de',
    to: [CURRENT_USER_EMAIL],
    cc: [],
    bcc: [],
    replyTo: ['no-reply@thm.de'],
    subject: 'Reminder: loan period ends on 10 December',
    content:
      'Dear user,\n\nthe loan period of the following item ends soon:\n\n' +
      '"Web Application Architecture", due 10 December 2026.\n\nYou can extend it online.',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-12-01T08:00:00+01:00',
    updatedAt: '2026-12-01T08:00:00+01:00',
    sentAt: '2026-12-01T08:00:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c06',
    from: 'jonas.weber@mni.thm.de',
    to: [CURRENT_USER_EMAIL],
    cc: ['lena.fischer@mni.thm.de'],
    bcc: [],
    replyTo: [],
    subject: 'Screenshots of the new layout',
    content:
      'Hey Alex,\n\nI attached two screenshots of the layout we talked about. ' +
      'The sidebar is now on the left.\n\nJonas',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-11-30T20:47:00+01:00',
    updatedAt: '2026-11-30T20:47:00+01:00',
    sentAt: '2026-11-30T20:47:00+01:00',
    attachments: [
      {
        id: 'a1d0c9e8-0000-4000-8000-000000000002',
        fileName: 'layout-inbox.png',
        mimeType: 'image/png',
        size: 412_877,
      },
      {
        id: 'a1d0c9e8-0000-4000-8000-000000000003',
        fileName: 'layout-detail.png',
        mimeType: 'image/png',
        size: 389_120,
      },
    ],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c07',
    from: CURRENT_USER_EMAIL,
    to: ['lena.fischer@mni.thm.de', 'jonas.weber@mni.thm.de'],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Database schema for the mail system',
    content:
      'Hi both,\n\nthe JPA mapping is done. All tables are created by Hibernate at startup. ' +
      'I attached the ER diagram.\n\nAlex',
    status: 'sent',
    source: 'intern',
    createdAt: '2026-11-28T15:20:00+01:00',
    updatedAt: '2026-11-28T15:24:00+01:00',
    sentAt: '2026-11-28T15:24:00+01:00',
    attachments: [
      {
        id: 'a1d0c9e8-0000-4000-8000-000000000004',
        fileName: 'er-diagram.pdf',
        mimeType: 'application/pdf',
        size: 156_002,
      },
    ],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c08',
    from: 'lena.fischer@mni.thm.de',
    to: [CURRENT_USER_EMAIL],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Re: Database schema for the mail system',
    content: 'Looks good! One small thing: should the address lists keep their order?\n\nLena',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-11-28T16:02:00+01:00',
    updatedAt: '2026-11-28T16:02:00+01:00',
    sentAt: '2026-11-28T16:02:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c09',
    from: CURRENT_USER_EMAIL,
    to: ['team@mni.thm.de'],
    cc: [],
    bcc: ['alex.becker@mni.thm.de'],
    replyTo: [],
    subject: 'Notes from the sprint review',
    content:
      'Hello team,\n\nthe notes from today:\n\n- Backend: persistence with JPA is done\n' +
      '- Client: Angular project created\n- Open: authentication with JWT\n\nAlex',
    status: 'sent',
    source: 'intern',
    createdAt: '2026-11-27T17:45:00+01:00',
    updatedAt: '2026-11-27T17:46:00+01:00',
    sentAt: '2026-11-27T17:46:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c10',
    from: 'it-service@thm.de',
    to: [CURRENT_USER_EMAIL],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Planned maintenance on Saturday',
    content:
      'Dear users,\n\nthe e-mail servers are not available on Saturday from 06:00 to 09:00 ' +
      'because of planned maintenance.\n\nYour IT service',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-11-26T10:15:00+01:00',
    updatedAt: '2026-11-26T10:15:00+01:00',
    sentAt: '2026-11-26T10:15:00+01:00',
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c11',
    from: CURRENT_USER_EMAIL,
    to: ['maria.schmidt@mni.thm.de'],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Slides for the presentation',
    content: 'Hi Maria,\n\nI started with the slides, but they are not finished yet.\n\nAlex',
    status: 'draft',
    source: 'intern',
    createdAt: '2026-11-25T13:00:00+01:00',
    updatedAt: '2026-11-25T13:00:00+01:00',
    sentAt: null,
    attachments: [],
  },
  {
    id: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c12',
    from: 'maria.schmidt@mni.thm.de',
    to: [CURRENT_USER_EMAIL, 'jonas.weber@mni.thm.de'],
    cc: [],
    bcc: [],
    replyTo: [],
    subject: 'Room for Thursday',
    content: 'We have room A 20.1.08 from 14:00 to 16:00.\n\nMaria',
    status: 'sent',
    source: 'extern',
    createdAt: '2026-11-24T09:12:00+01:00',
    updatedAt: '2026-11-24T09:12:00+01:00',
    sentAt: '2026-11-24T09:12:00+01:00',
    attachments: [],
  },
];

export const SAMPLE_TRANSMISSIONS: Transmission[] = [
  {
    id: 't0000000-0000-4000-8000-000000000001',
    emailId: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c03',
    outcome: 'failed',
    attemptedAt: '2026-12-02T09:31:00+01:00',
    failureReason: 'The mail server rejected the recipient partner@example.invalid.',
  },
  {
    id: 't0000000-0000-4000-8000-000000000002',
    emailId: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c04',
    outcome: 'succeeded',
    attemptedAt: '2026-12-01T18:13:00+01:00',
    failureReason: null,
  },
  {
    id: 't0000000-0000-4000-8000-000000000003',
    emailId: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c07',
    outcome: 'succeeded',
    attemptedAt: '2026-11-28T15:24:00+01:00',
    failureReason: null,
  },
  {
    id: 't0000000-0000-4000-8000-000000000004',
    emailId: '6f1c2a3e-1d4b-4c55-9a10-0b7e2f1a9c09',
    outcome: 'succeeded',
    attemptedAt: '2026-11-27T17:46:00+01:00',
    failureReason: null,
  },
];
