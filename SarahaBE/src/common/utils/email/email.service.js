import { mailTransporter } from "./email.config.js";

export const sendMail = async ({ to, html, text }) => {
  return await mailTransporter.sendMail({
    from: "mohanaddata4@gmail.com",
    to,
    html,
    text,
  });
};


export const generateOTP = ()=>{
    return Math.random()*9000000
}
