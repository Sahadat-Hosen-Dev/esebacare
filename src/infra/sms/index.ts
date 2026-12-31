import twilio from "twilio";

const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

export const sendSms = async ({ to, body }: { to: string; body: string }) => {
  await client.messages.create({ body, to, from: process.env.TWILIO_PHONE_NUMBER });
};
