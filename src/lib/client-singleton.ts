/**
 * Lazy-initialized singleton DominionClient.
 * Created on first tool call, reused across all tools for the session.
 */

import { DominionClient } from "./dominion-client.js";
import { DomainError } from "./types.js";

let _client: DominionClient | null = null;
let _initError: string | null = null;

export function getClient(): DominionClient {
  if (_initError) {
    throw new DomainError("AUTH_ERROR", _initError);
  }

  if (!_client) {
    try {
      _client = new DominionClient();
    } catch (err) {
      if (err instanceof DomainError && err.code === "AUTH_ERROR") {
        _initError = err.message;
        throw err;
      }
      throw err;
    }
  }

  return _client;
}
