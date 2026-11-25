import { uploadFunction } from "@ca-ra/backend-api/r2";

// POST /api/files/upload: an admin's upload link for new word timings (D81, D51).
export const onRequestPost = uploadFunction;
