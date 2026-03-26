import { mailTransporter } from "./email.config.js";

export const sendEMail = async ({ to, html, text, subject }) => {
  console.log(text);
  return await mailTransporter.sendMail({
    from: "mohanaddata4@gmail.com",
    to,
    text,
    subject,
    html,
  });
};

export const generateOTP = () => {
  return Number.parseInt(Math.random() * 9000000);
};
