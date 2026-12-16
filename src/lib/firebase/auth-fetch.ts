"use client";

import { getFirebaseAuth, isFirebaseConfigured } from "./client";

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  if (isFirebaseConfigured()) {
    try {
      const user = getFirebaseAuth().currentUser;
      const token = user ? await user.getIdToken() : null;
      if (token) headers.set("Authorization", `Bearer ${token}`);
    } catch {
      // continue without token
    }
  }
  return fetch(input, { ...init, headers });
}
