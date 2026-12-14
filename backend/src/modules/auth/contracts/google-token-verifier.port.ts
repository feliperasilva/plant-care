export const GOOGLE_TOKEN_VERIFIER_PORT = Symbol('GOOGLE_TOKEN_VERIFIER_PORT');

export interface VerifiedGoogleUser {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

export interface GoogleTokenVerifierPort {
  verifyIdToken(idToken: string): Promise<VerifiedGoogleUser>;
}
