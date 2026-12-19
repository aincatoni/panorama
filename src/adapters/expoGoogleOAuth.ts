import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { AppError } from '../domain/errors';
import {
  GOOGLE_CALENDAR_SCOPE,
  GOOGLE_OAUTH_DISCOVERY,
} from '../domain/googleCalendarHelpers';
import type { GoogleOAuthBroker } from '../ports/calendar';

WebBrowser.maybeCompleteAuthSession();

function mapTokenResponse(response: AuthSession.TokenResponse) {
  const expiresInMs = (response.expiresIn ?? 3600) * 1000;
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresAt: Date.now() + expiresInMs,
  };
}

export const expoGoogleOAuthBroker: GoogleOAuthBroker = {
  async authorize(clientId: string, redirectUri: string) {
    const request = new AuthSession.AuthRequest({
      clientId,
      redirectUri,
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
      scopes: [GOOGLE_CALENDAR_SCOPE],
      extraParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    });

    const result = await request.promptAsync(GOOGLE_OAUTH_DISCOVERY);
    if (result.type === 'cancel' || result.type === 'dismiss') {
      throw new AppError('GOOGLE_AUTH_CANCELLED');
    }
    if (result.type !== 'success' || !result.params.code || !request.codeVerifier) {
      throw new AppError('GOOGLE_CALENDAR_UNAUTHORIZED');
    }

    const tokenResponse = await AuthSession.exchangeCodeAsync(
      {
        clientId,
        code: result.params.code,
        redirectUri,
        extraParams: {
          code_verifier: request.codeVerifier,
        },
      },
      GOOGLE_OAUTH_DISCOVERY
    );

    return mapTokenResponse(tokenResponse);
  },

  async refresh(clientId: string, refreshToken: string) {
    const tokenResponse = await AuthSession.refreshAsync(
      {
        clientId,
        refreshToken,
      },
      GOOGLE_OAUTH_DISCOVERY
    );
    return mapTokenResponse(tokenResponse);
  },

  async revoke(token: string) {
    try {
      await AuthSession.revokeAsync({ token }, GOOGLE_OAUTH_DISCOVERY);
    } catch {
      // Best-effort revocation
    }
  },
};
