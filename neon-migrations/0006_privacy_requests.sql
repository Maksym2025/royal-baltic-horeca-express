-- Additive HoReCa data-subject request queue; never expose through the public catalogue.
CREATE TABLE public.horeca_privacy_requests (
  submission_id uuid PRIMARY KEY,
  payload_digest text NOT NULL CHECK (payload_digest ~ '^[0-9a-f]{64}$'),
  request_reference text NOT NULL UNIQUE,
  request_type text NOT NULL CHECK (request_type IN (
    'access', 'rectification', 'erasure', 'restriction', 'portability',
    'objection', 'withdraw_consent', 'other'
  )),
  requester_email text NOT NULL CHECK (char_length(requester_email) BETWEEN 3 AND 254),
  requester_name text CHECK (char_length(requester_name) BETWEEN 1 AND 120),
  company_name text CHECK (char_length(company_name) BETWEEN 1 AND 180),
  details text NOT NULL CHECK (char_length(details) BETWEEN 10 AND 4000),
  language text NOT NULL CHECK (language IN ('fr', 'de', 'en', 'ru')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'verifying', 'processing', 'completed', 'rejected')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX horeca_privacy_requests_submitted_idx ON public.horeca_privacy_requests (submitted_at);
CREATE INDEX horeca_privacy_requests_status_submitted_idx
  ON public.horeca_privacy_requests (status, submitted_at);
ALTER TABLE public.horeca_privacy_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.horeca_privacy_requests FROM PUBLIC;
-- No policy or grant for client roles. The existing server runtime must have owner-equivalent
-- access to this table; verify the exact roles before applying to the existing Neon database.
