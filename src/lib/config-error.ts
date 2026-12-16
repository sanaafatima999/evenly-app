/**
 * Typed error for "this capability needs an external provider that the owner
 * has not configured yet". API routes translate it into a clear 503 instead of
 * pretending a payment/scan succeeded.
 */
export class ConfigError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "not_configured", status = 503) {
    super(message);
    this.name = "ConfigError";
    this.code = code;
    this.status = status;
  }
}
