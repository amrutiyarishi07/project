// Firebase configuration using credentials provided by user
import { initializeApp } from 'firebase/app'
import { getAuth, GithubAuthProvider } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyA0ICpsjkz9doJ7v0AOIeaGQ_RTLK0ghDA",
  authDomain: "ieee-sou.firebaseapp.com",
  projectId: "ieee-sou",
  storageBucket: "ieee-sou.firebasestorage.app",
  messagingSenderId: "495549768662",
  appId: "1:495549768662:web:92409541d6a75b2d817a77",
  measurementId: "G-SM3TT0M5M8",
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const githubProvider = new GithubAuthProvider()

// Request GitHub scopes: basic profile + email
githubProvider.addScope('read:user')
githubProvider.addScope('user:email')

export default app
