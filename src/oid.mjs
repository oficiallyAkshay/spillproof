// The one pattern for a git object id: 40 hex (SHA-1) or 64 hex (SHA-256), lower case. Every check that reads a commit id uses it.
export const OID_SRC = '[0-9a-f]{40}(?:[0-9a-f]{24})?';
export const OID = new RegExp(`^${OID_SRC}$`);
