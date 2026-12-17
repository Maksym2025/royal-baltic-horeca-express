export function rehearsal(env = process.env) {
  return env.VERCEL_ENV === "preview"
    ? env.VERCEL_GIT_COMMIT_REF === "recovery/horeca-express-commerce"
    : !env.VERCEL_ENV && !env.VERCEL && env.HORECA_LOCAL_REHEARSAL === "1";
}
