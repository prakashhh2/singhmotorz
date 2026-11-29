import { config } from 'dotenv';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

config({ path: '.env.local', override: true });
config({ path: '.env', override: false });

const [command, subject] = process.argv.slice(2);

function usage(): never {
  console.error('Usage: npm run staff -- create <email> [name] | reset <user-id> | revoke <user-id>');
  process.exit(1);
}

async function ask(prompt: string) {
  const readline = createInterface({ input, output });
  const answer = await readline.question(prompt);
  readline.close();
  return answer.trim();
}

async function main() {
  if (!command || !subject) usage();

  const { createProvisioningAuth, getAuthConfigError } = await import('../lib/auth');
  const configError = getAuthConfigError();
  if (configError) throw new Error(`Staff provisioning cannot start: ${configError}`);
  const auth = createProvisioningAuth();

  if (command === 'create') {
    const name = process.argv.slice(3).join(' ') || await ask('Name: ');
    const password = await ask('Temporary password (12+ characters): ');
    const result = await auth.api.createUser({
      body: { email: subject, name, password, role: 'admin' },
    });
    console.log(`Staff account created: ${result.user.id} (${result.user.email})`);
    return;
  }

  if (command !== 'reset' && command !== 'revoke') usage();
  const operatorEmail = process.env.BETTER_AUTH_PROVISIONER_EMAIL || await ask('Provisioner email: ');
  const operatorPassword = process.env.BETTER_AUTH_PROVISIONER_PASSWORD || await ask('Provisioner password: ');
  const signIn = await auth.api.signInEmail({
    body: { email: operatorEmail, password: operatorPassword, rememberMe: false },
    asResponse: true,
  });
  if (!signIn.ok) throw new Error('Provisioner authentication failed.');
  const setCookies = signIn.headers.getSetCookie?.() || [signIn.headers.get('set-cookie') || ''];
  const cookie = setCookies.map((value) => value.split(';', 1)[0]).filter(Boolean).join('; ');
  const headers = new Headers({ cookie });

  if (command === 'reset') {
    const password = await ask('New password (12+ characters): ');
    await auth.api.setUserPassword({ headers, body: { userId: subject, newPassword: password } });
    await auth.api.revokeUserSessions({ headers, body: { userId: subject } });
    console.log(`Password reset and sessions revoked for ${subject}.`);
  } else {
    await auth.api.revokeUserSessions({ headers, body: { userId: subject } });
    console.log(`All sessions revoked for ${subject}.`);
  }
}

main().catch((error) => {
  if (error instanceof Error) console.error(`Staff command failed: ${error.message}`);
  else console.error('Staff command failed:', error);
  process.exitCode = 1;
});
