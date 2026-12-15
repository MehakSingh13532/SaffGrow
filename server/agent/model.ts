import { google } from "@ai-sdk/google";

export const MODEL_ID = process.env.MODEL_ID || "gemini-3.6-flash";

export function getModel() {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) throw new HttpError(503, "Server is missing GOOGLE_GENERATIVE_AI_API_KEY.");
  return google(MODEL_ID);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
