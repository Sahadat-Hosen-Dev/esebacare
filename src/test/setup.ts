// Dummy values only. Tests never read .env and never touch a real database or service.
Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET_KEY: "test-secret",
  TWILIO_SID: "AC00000000000000000000000000000000",
  TWILIO_AUTH_TOKEN: "test",
  FRONT_END_BASE_URL: "http://front.test",
  API_BASE_URL: "http://api.test",
});
