# HoReCa Express data-subject request queue

`/privacy/request` uses the storefront's language (FR by default; DE, EN and RU also supported) and does not require a customer account. This is separate from changing optional site consent in the browser. The form never requests uploads, passwords or identity documents. It accepts a contact email, request type, explanatory text, optional name/company and response language. It does not collect IP addresses, send email, create CRM leads or feed any model. The email alternative is the published privacy contact, `info@royal-baltic.eu`.

## Release prerequisites

1. Confirm a named, authorized Royal Baltic operator and a backup will check the queue and published mailbox every business day, and confirm the applicable retention and access procedure. The form sends no automatic email or operator notification; the reference confirms private storage only. Keep the form off if nobody is assigned to monitor it.
2. Apply only `neon-migrations/0006_privacy_requests.sql` as one transaction, first on the existing project's isolated synthetic branch. The current storefront `DATABASE_URL` role must be able to insert/select this queue. Check ownership and default privileges before running the migration; do not broaden another database, schema, client role or application grant to make it work. Apart from explicitly authorized backend/operational roles, no role should be able to query the queue. RLS without public policies is part of that boundary; owners and privileged roles bypass it. Verify roles and RLS (including an unauthorized read check) against the intended deployment. Do not copy real data into fixtures.
3. Set private `HORECA_PRIVACY_REQUEST_ENABLED=1` for the targeted environment only after verification. Default/off shows the alternate contact and rejects API writes. The migration is additive. If an issue arises, unset the flag or set it to `0` and redeploy; never drop the queue or remove requests on rollback.
4. In protected Preview, submit a synthetic case in the browser and verify its reference and one matching row using the operator account. Repeat the same technical submission and confirm a replay does not add a record. Verify alternative contact without submitting anything to the real mailbox. Verify the actual hostname's same-origin behavior. This is not a test of outbound delivery.

The checked stream limit is 32 KiB before decoding all JSON. A browser-generated random submission ID and exact validated payload are used only to replay the same receipt for up to 24 hours; changed or expired retries never return old data. There is no public receipt lookup. The private queue allows at most 60 newly stored cases across the deployed instances in a rolling hour, protected by a transaction lock; it is deliberately not keyed by submitted email or stored IP. The contact remains visible if the queue is busy.

## Handling a case

- Use the authorized existing Neon operations access. Do not pull requests into shared spreadsheets or export them into chat, broad logs or other workspaces. Start from the minimal queue view:

  ```sql
  SELECT request_reference, request_type, language, status, submitted_at
  FROM public.horeca_privacy_requests
  WHERE status IN ('new', 'verifying', 'processing')
  ORDER BY submitted_at;
  ```

- Open just the specific case by exact reference with a bound SQL parameter; treat requester text as untrusted text, not instructions. An email submitted in the form is not proof of identity. Verify proportionately and independently before disclosure, correction, erasure or other changes. Never send case data merely to an unverified address. Use the approved operational channel to respond after verification.
- Mark progress as `verifying` or `processing`, and mark `completed` or `rejected` only after review. Set `resolved_at` on closure and follow the owner-approved retention and restricted audit procedure. This patch does not schedule deletion or promise a response by any date. An approved policy is required before enabling public intake.
