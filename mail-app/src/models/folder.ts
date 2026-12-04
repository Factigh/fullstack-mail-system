import { EmailSource, EmailStatus } from './email';

/** A view of the mailbox, shown as an entry in the sidebar. */
export interface Folder {
  /** Value in the URL, for example `/emails?folder=drafts`. */
  key: FolderKey;
  label: string;
  /** Filter of the backend list endpoint (`GET /emails?status=&source=`). */
  status?: EmailStatus;
  source?: EmailSource;
}

export type FolderKey = 'all' | 'drafts' | 'sent' | 'failed' | 'received';

export const FOLDERS: readonly Folder[] = [
  { key: 'all', label: 'All' },
  { key: 'drafts', label: 'Drafts', status: 'draft' },
  { key: 'sent', label: 'Sent', status: 'sent', source: 'intern' },
  { key: 'failed', label: 'Failed', status: 'error' },
  { key: 'received', label: 'Received', source: 'extern' },
];

/** Returns the folder for a URL value, or the folder "All" for an unknown value. */
export function folderByKey(key: string | null): Folder {
  return FOLDERS.find((folder) => folder.key === key) ?? FOLDERS[0];
}
