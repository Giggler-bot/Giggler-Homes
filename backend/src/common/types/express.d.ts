import type { UserRole } from "./role.ts";

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                role: UserRole;
                sessionId: string;
            }
        }
    }
}

export {};