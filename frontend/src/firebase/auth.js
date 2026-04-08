import { signInWithPopup, signOut, GithubAuthProvider } from 'firebase/auth'
import { auth, githubProvider } from './config'

/**
 * Opens GitHub OAuth popup, captures the access token (only available at
 * sign-in time), stores it for the session, and returns the Firebase user.
 */
export async function signInWithGitHub() {
  const result = await signInWithPopup(auth, githubProvider)

  // The GitHub OAuth access token is ONLY available here, right after sign-in.
  // Capture it now and persist for the session.
  const credential = GithubAuthProvider.credentialFromResult(result)
  if (credential?.accessToken) {
    sessionStorage.setItem('gh_token', credential.accessToken)
  }

  return result.user
}

/**
 * Signs out from Firebase and clears the cached GitHub token.
 */
export async function signOutUser() {
  sessionStorage.removeItem('gh_token')
  await signOut(auth)
}

/**
 * Returns the stored GitHub OAuth access token (or null if not available).
 * Token is captured at sign-in and persists for the browser session.
 */
export function getStoredGitHubToken() {
  return sessionStorage.getItem('gh_token')
}
