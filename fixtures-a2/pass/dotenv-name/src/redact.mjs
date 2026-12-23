// A second extension hiding behind a dotenv name (".env.local") still counts as a secret file.
export const SECRET_NAMES = ['.env.local', 'secrets.pem.bak'];
