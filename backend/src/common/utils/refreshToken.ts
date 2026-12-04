import { createHash, randomBytes } from "crypto";

export function generateRefreshToken(): {
    token: string;
    tokenHash: string;
} {
    // Generate 256 bits of cryptographically secure randomness
    const token = randomBytes(32).toString("base64url");

    // Store only the SHA-256 hash of the token in the database for security
    const tokenHash = hashRefreshToken(token);

    return {
        token,
        tokenHash,
    };
}

export function hashRefreshToken(token: string): string {
    return createHash("sha256").update(token, "utf8").digest("base64url");
}