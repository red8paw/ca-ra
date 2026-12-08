import { signFunction } from "@ca-ra/backend-api/files";

// POST /api/files/sign: read links for a song's files (D81).
export const onRequestPost = signFunction;
