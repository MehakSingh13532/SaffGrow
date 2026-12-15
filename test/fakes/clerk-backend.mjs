const meta = new Map();
const emails = new Map();
export async function verifyToken(token) {
  const sub = 'user_' + token.replace(/\W/g, '_');
  emails.set(sub, token);
  return { sub };
}
export function createClerkClient() {
  return { users: {
    getUser: async (id) => ({ id, primaryEmailAddressId: 'e', emailAddresses: [{ id: 'e', emailAddress: emails.get(id), verification: { status: 'verified' } }], publicMetadata: meta.get(id) ?? {} }),
    updateUserMetadata: async (id, { publicMetadata }) => meta.set(id, publicMetadata),
  } };
}
