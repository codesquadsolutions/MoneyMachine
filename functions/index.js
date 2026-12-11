import { initializeApp } from "firebase-admin/app";

initializeApp();

// Only the free trial runs on Cloud Functions. Affiliates, checkout, feedback and webhooks live in the VPS API (api/).
export { startTrial } from "./trial.js";
