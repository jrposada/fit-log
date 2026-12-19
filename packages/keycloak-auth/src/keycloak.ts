import type { JwtHeader, JwtPayload } from 'jsonwebtoken';
import jwt from 'jsonwebtoken';
import type { JwksClient } from 'jwks-rsa';
import jwksClient from 'jwks-rsa';

interface KeycloakTokenPayload extends JwtPayload {
  authId: string;
  email: string;
  name: string;
  roles: string[];
}

class Keycloak {
  private static singleton: Keycloak;
  public static get instance(): Keycloak {
    if (!Keycloak.singleton) {
      Keycloak.singleton = new Keycloak();
    }
    return Keycloak.singleton;
  }

  private readonly url: string;
  private readonly realm: string;
  private readonly jwks: JwksClient;

  private constructor() {
    this.url = requireEnv('KEYCLOAK_ENDPOINT');
    this.realm = requireEnv('KEYCLOAK_REALM');

    // Host/LAN-reachable (KEYCLOAK_ENDPOINT) is what browsers/physical
    // devices use, and what's baked into the token's issuer claim — but
    // when the backend itself runs in a container (docker-compose's
    // `backend` service), that same LAN address can be unreachable from
    // inside the container (Docker Desktop NAT hairpin). This lets the
    // JWKS fetch go over the container network instead while `this.url`
    // (used for the issuer check below) stays LAN-facing either way.
    const jwksBaseUrl = process.env.KEYCLOAK_INTERNAL_ENDPOINT || this.url;

    this.jwks = jwksClient({
      jwksUri: `${jwksBaseUrl}/realms/${encodeURIComponent(this.realm)}/protocol/openid-connect/certs`,
      cache: true,
      cacheMaxAge: 10 * 60 * 1000, // 10 minutes
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  }

  public async verifyToken(
    authorizationHeader: string | undefined
  ): Promise<KeycloakTokenPayload | null> {
    const token = this.extractBearerToken(authorizationHeader);

    if (!token) {
      return null;
    }

    const issuer = `${this.url}/realms/${encodeURIComponent(this.realm)}`;

    return new Promise((resolve, reject) => {
      jwt.verify(
        token,
        (header, callback) => {
          this.getSigningKey(header)
            .then((key) => callback(null, key))
            .catch((err) => callback(err as Error));
        },
        {
          issuer,
          algorithms: ['RS256'],
        },
        (err, decoded) => {
          if (err) {
            reject(err);
            return;
          }

          const decodedToken = decoded as jwt.JwtPayload;

          requireClaim(
            decodedToken.sub,
            'Token does not contain subject (sub) claim'
          );
          requireClaim(decodedToken.name, 'Token does not contain name claim');
          requireClaim(
            decodedToken.email,
            'Token does not contain email claim'
          );
          requireClaim(
            decodedToken.realm_access,
            'Token does not contain realm_access claim'
          );

          resolve({
            authId: decodedToken.sub,
            email: decodedToken.email,
            name: decodedToken.name,
            roles: decodedToken.realm_access.roles ?? [],
          } as KeycloakTokenPayload);
        }
      );
    });
  }

  private extractBearerToken(
    authorizationHeader: string | undefined
  ): string | null {
    if (!authorizationHeader) {
      return null;
    }

    const parts = authorizationHeader.split(' ');
    if (parts.length !== 2 || parts[0]?.toLowerCase() !== 'bearer') {
      return null;
    }

    return parts[1] ?? null;
  }

  private async getSigningKey(header: JwtHeader): Promise<string> {
    const key = await this.jwks.getSigningKey(header.kid);
    return key.getPublicKey();
  }
}

export default Keycloak;

export type { KeycloakTokenPayload };

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} environment variable is not set`);
  }
  return value;
}

function requireClaim<T>(
  value: T,
  message: string
): asserts value is Exclude<T, null | undefined | ''> {
  if (value === null || value === undefined || value === '') {
    throw new Error(message);
  }
}
