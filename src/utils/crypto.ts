import crypto from "crypto";

export const generateFeedbackToken = (
  studentId: string,
  mealId: string,
): string => {
  const secret = process.env.FEEDBACK_SECRET || "default_secret";
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(`${studentId}:${mealId}`);
  return hmac.digest("hex");
};
