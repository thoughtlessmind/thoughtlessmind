---
title: 30 fixes to secure your web app against AI attackers
description: 30 security fixes for web apps, from the browser to the database. Each fix starts with what to do, explains why it matters and ends with a quick check.
date: 2026-12-22
code: 'WHERE id = $1 AND org_id = $2'
---

Your web app is probably not secure. It has only been uninteresting.

In 2025, two researchers logged in to McDonald's hiring bot with a default password, changed one number in a request and [saw other applicants' details](https://ian.sh/mcdonalds). In your app, that record might be a customer's invoice.

Start with the first question you can't confidently answer "yes" to:

1. Does every endpoint check that the caller may access the record they asked for? (Fix 11)
2. Do all your SQL queries keep user input separate from the query text? (Fix 16)
3. Does your app's database account have only the permissions it needs? (Fix 17)
4. Are secrets out of your code, and is every key that was ever exposed revoked? (Fix 20)
5. Do your admin, GitHub, npm and cloud accounts all need a second factor? (Fix 6)

If you only do five, do these.

**Why now:** the attacks are old. AI makes them cheap. Working out how one particular app behaves used to take a person's time. [Okta reports](https://www.okta.com/blog/threat-intelligence/credential-stuffing-attacks-poised-to-accelerate-with-ai/) attackers using AI to tailor password attacks to each site. [Sophos says](https://www.sophos.com/en-us/blog/agentic-ai-framework-drives-web-application-attack) AI agents likely ran parts of a break-in it investigated in 2026.

**How to use the rest:** there are 30 fixes in 9 short parts, and you can do them in any order. Each fix tells you what to do, why it matters and what to check.

The examples use Node, Postgres, Stripe, AWS and npm. The ideas carry to any stack.

## Part 1 of 9: Front end

Fixes 1 to 4. The attacker controls the browser. They can read and change everything you send to it.

### 1. Force HTTPS

**Do:** redirect HTTP to HTTPS and send this header. Check first that every subdomain supports HTTPS.

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

**Why:** on plain HTTP, anyone on the same Wi-Fi can copy a session cookie or swap your JavaScript. After one visit with this header, the browser refuses HTTP for your domain for a year.

**Quick check:** the `http://` address redirects, and the header is on the HTTPS response.

### 2. Take secrets out of the bundle

**Do:** move secret keys to your server and make the call from there. Anything named `NEXT_PUBLIC_` or `VITE_` ends up in the browser.

**Why:** the attacker downloads your whole bundle. Minifying doesn't hide keys. Hidden buttons and form checks don't protect anything either, so the server must enforce every rule again.

**Quick check:** you search the built files for your secret keys and find none. Keys made to be public, such as a Stripe publishable key, are fine.

### 3. Block injected scripts

**Do:**

1. Search for `dangerouslySetInnerHTML`, `v-html` and `innerHTML`. Clean any user HTML there with DOMPurify.
2. Allow only `https:` in links that users provide.
3. Add this policy. Make a new random value for each response, and put the same value on your own script tags:

```http
Content-Security-Policy: script-src 'nonce-{random}' 'strict-dynamic'; object-src 'none'; base-uri 'none'
```

```html
<script nonce="{random}" src="/app.js"></script>
```

Send the policy as `Content-Security-Policy-Report-Only` first. That shows what would break without blocking anything. Fix what it reports, then enforce it. Fully static pages can't make a value per request, so they list a hash of each inline script instead.

**Why:** a script hidden in a comment runs with the same rights as your own code. With the policy on, an injected inline script without the random value doesn't run. Scripts you trust can still load others, so load only ones you trust.

**Quick check:** with the policy enforced, your own scripts still run, and the browser blocks an inline script you add to a test page without the random value.

### 4. Cut third-party scripts

**Do:**

1. Remove every script you don't need from login and checkout pages.
2. Pin versioned files with a hash:

```html
<script src="https://cdn.example.com/lib.js"
        integrity="sha384-..." crossorigin="anonymous"></script>
```

3. Use your payment provider's hosted fields or hosted checkout.

**Why:** a chat widget has the same power as your own code. If its vendor is hacked, so are you. In January 2026, [Malwarebytes described](https://www.malwarebytes.com/blog/news/2026/01/online-shoppers-at-risk-as-magecart-skimming-hits-major-payment-networks) card skimmers that read the card details from the checkout form, and may even remove themselves from the page to avoid detection.

**Quick check:** you can name every script on your checkout page and say why it is there.

## Part 2 of 9: Login

Fixes 5 to 7. Attackers often reuse passwords that leaked from other sites.

### 5. Hash passwords with Argon2id

**Do:** use a tested login library or provider. If you hash passwords yourself, use Argon2id with at least 19 MiB of memory, 2 iterations and 1 degree of parallelism, which is [OWASP's minimum](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

**Why:** if your user table leaks, fast hashes such as SHA-256 allow billions of guesses a second. Argon2id makes each guess slow and expensive.

**Quick check:** a stored hash starts with `$argon2id$`, and the memory (`m=`), iterations (`t=`) and parallelism (`p=`) after it meet the minimum. If a provider holds your passwords, check its documentation instead.

### 6. Turn on a second factor

**Do:**

1. Turn it on for your team's GitHub, npm and cloud accounts.
2. Require it for admins, and for anyone who can move money or export data.
3. Offer passkeys to everyone else.

An authenticator app or a security key is good. SMS is the weakest option.

**Why:** people reuse passwords, so one leaked elsewhere often works on your site. A second factor means the password alone isn't enough. A passkey has no reusable secret to leak, and it doesn't work on a fake site.

**Quick check:** you sign in to each admin account in a private window, and the password alone doesn't let you in.

### 7. Slow down login attempts

**Do:**

1. Count failures per account as well as per IP, and add a growing delay.
2. Refuse passwords that have already leaked. The [Pwned Passwords API](https://haveibeenpwned.com/API/v3) is free, and the password never leaves your server.
3. Alert when total failed logins jump.
4. Give the same answer for a wrong email and a wrong password.

Don't lock the account. An attacker could use that to lock out real users.

**Why:** a limit per IP isn't enough. Okta saw one attack use more than 800,000 home internet addresses. The median address made only 20 attempts in six hours.

**Quick check:** ten wrong passwords for one account, from two networks, get slower each time.

## Part 3 of 9: Tokens

Fixes 8 to 10. After login, whoever holds the token is the user.

**Skip to fix 10 if** you have one web app, one backend and a plain session ID in a cookie. That setup is simpler, and fixes 8 and 9 don't apply.

### 8. Expire access tokens in 5 to 15 minutes

**Do:** set the short expiry. If your tokens are signed JWTs, verify the signature, expiry, issuer and audience on every request. Set the allowed algorithms on the server, and reject anything else.

**Why:** access tokens go with every API call, so they leak through logs, proxies and browser extensions. A short life makes a stolen one useful for minutes, not weeks.

**Quick check:** an expired token, an edited token and a token made for another service all return 401.

### 9. Make refresh tokens single-use

A refresh token gets new access tokens, so it is the most valuable thing the browser holds.

**Do:** keep a record for each token family, meaning all the tokens that come from one login. On every refresh, open a transaction, find the token by its hash and lock its family. If the family is revoked, refuse. Otherwise, mark the token used:

```sql
UPDATE refresh_tokens
SET used_at = now()
WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
RETURNING user_id, family_id;
```

Then act on the result in the same transaction. Commit before you respond:

| Result | What to do |
|---|---|
| A row came back | Save a new refresh token in the same family |
| No row, token already used | Revoke the family and ask for a new login |
| No row, token expired or unknown | Ask for a new login |

Store only a hash of the token. Send one refresh at a time from your front end. Give each family a maximum life, such as 30 days.

**Why:** a used token coming back means two parties may hold it. It can also be a harmless retry. You can't tell which, so you revoke the whole family, and the real user logs in again.

**Quick check:** send two refreshes at the same time with the same token. At most one succeeds. Once the reuse is detected, no refresh token in that family works. An access token that was already issued can still work until it expires, which is why fix 8 keeps it short.

### 10. Keep tokens in HttpOnly cookies

**Do:**

1. Move tokens out of `localStorage` and into a cookie:

```http
Set-Cookie: __Host-access=...; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=Lax
```

2. When a request uses the login cookie and changes data, compare its `Origin` header with a list of origins you trust. Reject any other origin. If the header is missing, require a CSRF token or reject the request. Webhooks don't use the cookie, so check their signature instead (fix 24).
3. Never change data on a `GET`.
4. If your API is on another origin, list the origins you trust in your CORS settings. Never echo back whatever origin was sent.

**Why:** every script on the page can read `localStorage`. No script can read an `HttpOnly` cookie. Another website can still make your user's browser send a request, so your server has to refuse it.

**Quick check:** in your browser's developer tools, the cookie shows `Secure`, `HttpOnly` and `SameSite`, and nothing in `localStorage` holds a token. A request that changes data, sent with an untrusted `Origin`, is refused and changes nothing.

## Part 4 of 9: API

Fixes 11 to 15. Assume the caller is a script, not your front end.

### 11. Check who owns the record

**If you do one fix from this list, do this one.**

**Do:** add the owner to the query, and take it from the session, never from the request:

```js
// Before: any logged-in user can read any invoice.
db.query('SELECT * FROM invoices WHERE id = $1', [id]);

// After: only the user's own organisation's invoices come back.
db.query('SELECT * FROM invoices WHERE id = $1 AND org_id = $2', [id, session.orgId]);
```

**Why:** being logged in doesn't make a record yours. In June 2025, [two researchers got into](https://ian.sh/mcdonalds) McDonald's hiring bot with the password `123456`, then changed an applicant ID in a request. They estimated that more than 64 million records were within reach. [The vendor says](https://www.paradox.ai/blog/responsible-security-update) they retrieved seven, and that it fixed the bug within hours. This type of bug is the top risk on the [OWASP Top 10 for 2025](https://owasp.org/Top10/2025/0x00_2025-Introduction/).

**Quick check:** an authorised user can read the record, and a user from another organisation gets a 404 for the same ID.

This query keeps organisations apart. If only some people in an organisation may see a record, check that too, using fix 12.

**Extra protection for shared tables:** let Postgres check it a second time.

```sql
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_org ON invoices
  USING (org_id = current_setting('app.org_id')::uuid);
```

1. Start each transaction with `SELECT set_config('app.org_id', $1, true)`. Keep the `true`. Without it, one customer's ID can leak into the next request.
2. Connect as a role that doesn't own the table, because owners skip the policy.

This catches a forgotten `WHERE`. It doesn't stop SQL injection, which is fix 16.

### 12. Deny by default

**Do:** put permission checks in one shared layer. Each route declares what it needs, and a route that declares nothing returns 403. In pseudocode:

```js
route('POST /invoices/:id/refund', { needs: 'invoice:refund' }, refundInvoice);
```

**Why:** when each handler does its own check, one forgotten line makes an endpoint public and nobody notices. With this, forgetting breaks the feature, and someone notices in minutes.

**Quick check:** you add a test route with no permission, and it returns 403.

### 13. Reject fields you didn't ask for

**Do:** list the fields that may change, and save only those:

```js
const UpdateProfile = z.strictObject({
  name: z.string().min(1).max(100),
  bio: z.string().max(500),
});

const data = UpdateProfile.parse(req.body); // save data, never req.body
```

**Why:** an attacker adds `"role": "admin"` to a profile update. If you save the whole body, they are now an admin.

**Quick check:** a profile update with an extra `role` field is rejected.

### 14. Rate limit what costs you

**Do:** limit by user, IP and endpoint. Starting points to tune:

- **Login and password reset:** 5 a minute per account.
- **Ordinary calls:** 60 a minute per user.
- **Search and paid calls, such as SMS and AI:** tighter than ordinary calls.

Also cap page size, body size and query time. Keep the counters in a shared store such as Redis, or use your gateway's limiter.

**Why:** guessing passwords and counting through IDs takes thousands of requests. A limit cuts that to a handful and gives your alerts time to fire.

**Quick check:** a loop of 100 quick requests starts getting 429 responses.

### 15. Say less in responses

**Do:** return only the fields the page needs. For errors, send a short message and a request ID. Keep the details in your logs.

**Why:** a stack trace names your framework, file paths and query. A full user row can include the password hash. Attackers use both to plan the next request.

**Quick check:** you cause an error on purpose, and the response shows no file path, query or library name.

**That's the halfway point.**

## Part 5 of 9: Database

Fixes 16 to 19. Assume one bad request gets this far. These fixes decide how much it can reach.

### 16. Use parameters in every query

**Do:** search your code for SQL built from strings, including your ORM's raw methods. Replace each one:

```js
// Before: the input becomes part of the query.
db.query(`SELECT * FROM users WHERE email = '${email}'`);

// After: the input is only ever a value.
db.query('SELECT * FROM users WHERE email = $1', [email]);
```

Table names, column names and sort direction can't be parameters. Pick those from a fixed list.

**Why:** an email of `' OR '1'='1` returns every user in the first version. In the second, the database gets the query and the value separately, so input can't change the query. This bug was first written up in 1998, and it was still the way in for the 2026 attack that Sophos investigated.

**Quick check:** that search finds no query with user input joined into it.

### 17. Limit database permissions

**Do:** give each service its own account. Grant only the operations it needs on each table. For a service that reads invoices and records payments:

```sql
CREATE ROLE billing_api LOGIN;
GRANT SELECT ON invoices TO billing_api;
GRANT SELECT, INSERT ON payments TO billing_api;
```

Let a separate account own the tables and run migrations. Only your deploy pipeline uses it.

**Why:** an injected query can do whatever the app's account can do. In the Sophos case, the attacker used SQL injection to reach the database, then granted the app's database identity permission to run operating system commands. From there, they reached other servers.

**Quick check:** connect as the app's account and run this, with a table that belongs to another service:

```sql
SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls
FROM pg_roles WHERE pg_has_role(oid, 'MEMBER');

SELECT rolname, has_table_privilege(oid, 'other_table',
  'SELECT, INSERT, UPDATE, DELETE')
FROM pg_roles WHERE pg_has_role(oid, 'MEMBER');
```

The first query lists the account and every role it belongs to. You should recognise each one, and every other column should be false. Look closely at any role that starts with `pg_`, because some of these built-in roles are powerful even when every column is false. The second query should return false on every row.

### 18. Take the database off the internet

**Do:** put it on a private network that only your app servers can reach. On a managed database, turn off the public endpoint. If your host can't do that, require TLS, use a long random password per environment and turn on the IP allowlist.

**Why:** scanners sweep the internet for open database ports all day. A stolen password is useless to someone who can't reach the database.

**Quick check:** connecting from your home network fails, connecting from your app works, and the network rules allow nothing else.

### 19. Restore a backup

**Do:** keep one copy that production credentials can't delete, in a separate account or with a retention lock. Then restore from it and write down how long it took.

**Why:** backups often sit in the same account as production. Whoever takes over production can delete both.

**Quick check:** you have restored that copy once and know the time it takes.

## Part 6 of 9: Services and secrets

Fixes 20 to 22. After a break-in, your credentials decide how far the attacker gets.

### 20. Revoke every leaked secret

**Do:**

1. Turn on secret scanning with push protection in your repository.
2. For every key it finds, even in old commits, create a new one, switch your app to it, then revoke the old one.
3. Move keys to a secrets manager, separate for each service and environment.

**Why:** deleting the line isn't enough, because Git keeps history. Creating a new key isn't enough either, because the old one still works until you revoke it. GitGuardian counted [28.65 million new secrets](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/) in public GitHub commits in 2025. Of the ones it confirmed as valid in 2022, more than 64% still worked in January 2026.

**Quick check:** the old key is rejected when you try it, and your app still works with the new one.

### 21. Narrow every credential

**Do:**

1. **Your services:** use cloud roles with tokens that expire, not long-lived keys. Delete test credentials.
2. **Apps you connect:** give each a restricted user and the smallest scope. Remove the ones you don't use.
3. **Customer tokens you hold:** encrypt them, alert on unusual use, and be able to revoke all of them at once.

**Why:** using a stolen token isn't a login, so no password or second factor is involved. In June 2026, attackers entered the vendor Klue through a four-year-old test credential and used its customers' Salesforce tokens. [195 organisations were affected](https://labs.cloudsecurityalliance.org/research/csa-research-note-shinyhunters-oauth-saas-abuse-20260716-csa/).

**Quick check:** you have a list of connected apps with the permissions each one needs, and none has more than that.

### 22. Block requests to internal addresses

**Skip this one if** your app never fetches a URL that a user provides. Link previews, webhooks and image imports all count.

**Do:**

1. Allow only known hosts, if you can.
2. Block loopback, private and link-local addresses, including IPv6. Connect only to the address you checked.
3. Turn off automatic redirects. If you follow them, repeat the same checks at every hop.
4. If users can enter any address, send these requests through an outbound proxy such as Stripe's open source [Smokescreen](https://github.com/stripe/smokescreen), and make sure nothing can go around it.
5. On AWS, require IMDSv2.

**Why:** your server can reach places the internet can't. The usual target is `169.254.169.254`, which can hand out your server's cloud credentials. Hand-written filters miss redirects and encoded addresses.

**Quick check:** your app refuses `http://169.254.169.254/` and `http://127.0.0.1/`, and also refuses a link that redirects to either.

## Part 7 of 9: Payments

Fixes 23 to 25. **Skip to part 8 if** you don't take payments.

### 23. Set the price on the server

**Do:** accept product IDs and quantities only. Reject any quantity that isn't a positive whole number within your limit. Look up prices and discounts on the server.

**Why:** if the browser sends the price, the attacker sends a price of 1.

**Quick check:** changing the price in a checkout request doesn't change the charge, and quantities of 0, -1 and 1.5 are rejected.

### 24. Verify the webhook signature

**Do:** mark an order paid only when a signed message from the provider says so, never because someone reached the success page.

```js
// Throws if the signature is wrong or the timestamp is too old.
const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
```

Pass in the raw body. If your framework parses the JSON first, the check fails. This example is Stripe's, so follow your own provider's instructions if you use another.

Before you mark the order paid, confirm that the payment succeeded and matches the order ID, amount and currency you stored.

**Why:** your webhook URL is public. Without the check, anyone can post "payment succeeded" and get a free order.

**Quick check:** a made-up message to your webhook URL is rejected. A validly signed test event for the wrong amount leaves the order unpaid.

### 25. Fulfil each order once

**Do:**

1. Save each event ID under a unique constraint, in the same transaction that updates the order.
2. When the order first becomes paid, save a shipping job in that same transaction. Retry unfinished jobs, and give your shipping service one fixed ID per order so it can recognise a retry.
3. When an event arrives, fetch the current state from the provider. Events can come out of order.
4. When you create a charge, send an idempotency key: one per payment attempt, reused when you retry that attempt.

**Why:** [Stripe says](https://docs.stripe.com/webhooks) events can arrive more than once, and it can send two events with different IDs for the same thing. Without this, one payment can ship two orders, and a crash at the wrong moment can ship none.

**Quick check:** in a test, handle the same event twice, then a second event with a different ID for the same payment. The order ships once. Then stop the app after it saves the payment but before it ships. After a restart, the order still ships once.

**Five fixes left.**

## Part 8 of 9: Dependencies and AI features

Fixes 26 and 27. Both are about things you didn't write running inside your system.

### 26. Lock your dependencies

**Do:**

1. Commit the lockfile, and install with `npm ci` or `pnpm install --frozen-lockfile`.
2. Upgrade to npm 12 or a recent pnpm, which [block install scripts](https://github.blog/changelog/2026-06-24-upcoming-breaking-changes-for-npm-v12/) until you approve them.
3. Wait before taking new versions, except security fixes. pnpm's [`minimumReleaseAge`](https://pnpm.io/settings/dependency-resolution) does this for you.
4. Never run code from an unknown pull request in a CI job that can see secrets.

**Why:** in May 2026, attackers published [84 malicious artifacts across 42 TanStack packages in six minutes](https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/). The lockfile stops a new release from entering your build by itself. The wait gives others time to find a bad one.

**Quick check:** your CI log shows `npm ci` or `--frozen-lockfile`.

### 27. Limit what your AI can do

**Skip this one if** your app has no AI features.

**Do:** look at what your model can do, and remove one of these three:

- It can read private data.
- It reads text from outside, such as emails, logs or web pages.
- It can send data out.

Enforce that limit in your application code, not in the prompt. Run the model's tools with the user's permissions, not an admin key. Block links and images in its output unless they point somewhere you trust. Ask a person before it spends money, deletes data or sends a message.

**Why:** a model can't reliably tell your instructions from text it reads. In April 2026, researchers hid instructions in log entries, and Grafana's AI assistant followed them and sent data out through an image link. [The Cloud Security Alliance has the details](https://labs.cloudsecurityalliance.org/research/csa-research-note-indirect-prompt-injection-in-the-wild-2026/). No system prompt fully prevents this.

**Quick check:** even when the model asks for a forbidden action, your app refuses it.

## Part 9 of 9: Detect and respond

Fixes 28 to 30. Something will get through one day. These fixes decide how fast you react.

### 28. Patch critical bugs the same day

**Do:** turn on dependency alerts, and name one person who acts on them. When a critical fix applies to you, install and deploy it that day. If there is no fix yet, follow the vendor's workaround or turn the feature off. Make sure you can undo a deploy.

**Why:** a public fix shows attackers where the hole is. A critical React bug [was disclosed on 3 December 2025](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components). [Rapid7 confirmed](https://rapid7.com/blog/post/etr-react2shell-cve-2025-55182-critical-unauthenticated-rce-affecting-react-server-components) a working public exploit the next day.

**Quick check:** production is running the fix for the last critical alert that applied to you, and you know when you last practised undoing a deploy.

### 29. Log and alert

**Do:** log logins, failed permission checks, role changes, refunds and exports, with the user, time and request ID. Never log passwords or tokens. Store the logs where the app can't delete them. Then set three alerts:

1. A spike in 403s and 404s from one account.
2. A refresh token used twice.
3. An unusually large export.

**Why:** fast attacks are noisy. The one Sophos investigated set off hundreds of detections in three hours. That only helps if someone sees them.

**Quick check:** you trigger one alert on purpose, and it reaches your phone or inbox.

### 30. Practise shutting things down

**Do:** write one page that says how to:

1. End every session.
2. Replace every key.
3. Disconnect an integration.
4. Turn off a feature.

Then practise it in a test environment, with test accounts and keys. Doing it on the live app would log out every user.

**Why:** during a break-in, data leaves while you look things up. The attackers in the Klue case had about a day.

**Quick check:** someone who didn't write the page can follow it, and access really stops.

## Do this next

Open your app's code and find one endpoint that takes an ID.

Then write one test for it: the right customer can read the record, and a different customer can't. If the test fails, you have found fix 11. Keep the test either way.

Every layer here could fail one day. The goal is that one failure stays small.
