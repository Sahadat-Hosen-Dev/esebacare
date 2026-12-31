const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Bangladeshi numbers have 11 digits
const phoneRegex = /^\d{11}$/;

export const isEmailOrPhone = (credential: string): "email" | "phone" | "invalid" => {
  if (emailRegex.test(credential)) return "email";
  if (phoneRegex.test(credential)) return "phone";
  return "invalid";
};
