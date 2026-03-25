import nodemailer from 'nodemailer';
import { APP_PASSWORDS, APP_USER } from '../../../../config/env.services.js';

export const mailTransporter = nodemailer.createTransport({
    service : 'gmail',
    tls : {
        rejectUnauthorized : false 
    },
    auth : {
        user : APP_USER,
        pass : APP_PASSWORDS
    }
})