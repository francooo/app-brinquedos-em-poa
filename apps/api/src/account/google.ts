import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';
import { z } from 'zod';

export interface GoogleIdentity {
  sub: string;
  name: string;
}
/** Devolve `null` quando o token não é válido para este aplicativo. */
export type VerifyGoogle = (idToken: string) => Promise<GoogleIdentity | null>;

const claimsSchema = z.object({
  sub: z.string().min(1),
  name: z.string().trim().min(1).max(200).catch('Família'),
});

export function createGoogleVerifier(
  clientId: string,
  keys: JWTVerifyGetKey = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
): VerifyGoogle {
  return async (idToken) => {
    try {
      const { payload } = await jwtVerify(idToken, keys, {
        audience: clientId,
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'sub'],
      });
      return claimsSchema.parse(payload);
    } catch (error) {
      console.warn('login recusado:', error instanceof Error ? error.message : error);
      return null;
    }
  };
}
