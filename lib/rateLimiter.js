/**
 * lib/rateLimiter.js
 *
 * Sliding-window in-memory Rate Limiter to prevent brute force attacks,
 * API flooding, DoS, and unauthorized token exhaustion.
 *
 * Features:
 * - Tracks requests per IP / Client Token within configurable time windows.
 * - Automatically purges expired tracking windows to prevent memory leaks.
 * - Returns remaining quota and reset timestamps for standard HTTP 429 headers.
 */

class RateLimiter {
  constructor() {
    this.requests = new Map();
    // Cleanup stale entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000).unref();
  }

  /**
   * Checks if a client request is allowed.
   *
   * @param {string} identifier - Client IP or user ID
   * @param {Object} options
   * @param {number} options.limit - Max allowed requests within window (default 30)
   * @param {number} options.windowMs - Time window in milliseconds (default 60,000ms = 1 min)
   * @returns {{ allowed: boolean, remaining: number, resetTime: number }}
   */
  check(identifier, { limit = 30, windowMs = 60 * 1000 } = {}) {
    const now = Date.now();
    const cleanId = identifier || "anonymous_client";

    if (!this.requests.has(cleanId)) {
      this.requests.set(cleanId, []);
    }

    const timestamps = this.requests.get(cleanId);
    
    // Remove timestamps outside the sliding window
    const validTimestamps = timestamps.filter((time) => now - time < windowMs);

    if (validTimestamps.length >= limit) {
      const oldestTime = validTimestamps[0];
      const resetTime = oldestTime + windowMs;
      this.requests.set(cleanId, validTimestamps);
      return {
        allowed: false,
        remaining: 0,
        resetTime,
      };
    }

    validTimestamps.push(now);
    this.requests.set(cleanId, validTimestamps);

    return {
      allowed: true,
      remaining: limit - validTimestamps.length,
      resetTime: now + windowMs,
    };
  }

  cleanup() {
    const now = Date.now();
    for (const [id, timestamps] of this.requests.entries()) {
      const valid = timestamps.filter((t) => now - t < 10 * 60 * 1000);
      if (valid.length === 0) {
        this.requests.delete(id);
      } else {
        this.requests.set(id, valid);
      }
    }
  }
}

// Global singleton instance for Next.js runtime
const rateLimiter = global._rateLimiter || new RateLimiter();
if (process.env.NODE_ENV !== "production") {
  global._rateLimiter = rateLimiter;
}

export function getClientIp(request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

export default rateLimiter;
