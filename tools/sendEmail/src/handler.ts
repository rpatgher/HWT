import { z } from "zod";
import { sendEmailSchema } from "./schema";
import nodemailer from "nodemailer";
import hbs from 'nodemailer-express-handlebars';
import * as path from 'path';
import fs from 'fs';
import Handlebars from 'handlebars';
import juice from 'juice';

export interface EmailOptions {
    email: string;
    subject: string;
    filename: string;
    context?: Record<string, any>;
    attachments?: nodemailer.Attachment[];
}

// Configurar el transporte de nodemailer
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});
// Configurar handlebars
transporter.use(
    'compile',
    hbs({
        viewEngine: {
            extname: '.handlebars',
            defaultLayout: false,
        },
        viewPath: path.join(__dirname, '../', 'emails'),
        extName: '.handlebars',
    })
);

async function sendEmail({ email, subject, filename, context, attachments = [] }: EmailOptions) {
    try {
        const dirname = __dirname;
        // Read HTML file
        const templatePath = path.join(dirname, '../', 'emails', `${filename}.handlebars`);
        const htmlContent = fs.readFileSync(templatePath, 'utf-8');
        // Read CSS file
        const cssPath = path.join(dirname, '../', 'emails', 'styles.css');
        const cssContent = fs.readFileSync(cssPath, 'utf8');
        
        // Compile HTML with Handlebars and Context
        const html = Handlebars.compile(htmlContent);
        const htmlCompiled = html({ ...context, year: new Date().getFullYear() });

        // Inline CSS with Juice in the HTML file
        const inlinedHtml = juice.inlineContent(htmlCompiled, cssContent);

        // Log the email content for debugging
        console.log('Seding email to:', email);
        console.log('Email subject:', subject);

        // Mail Options
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject,
            html: inlinedHtml,
            attachments: [
                ...attachments,
                {
                    filename: 'logo.png',
                    path: path.join(dirname, '../', 'attachments', 'logo.png'),
                    cid: 'logo'
                }
            ]
        };

        console.log('Mail Options:', mailOptions);

        // Send Mail
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', info.response);
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
}


export async function runTool(data: z.infer<typeof sendEmailSchema>) {
    await sendEmail({
        email: data.email,
        subject: data.subject,
        filename: 'sendConfirmation',
        context: {
            customerName: data.customerName,
            serviceName: data.serviceName,
            date: new Date(data.start_date).toLocaleString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            }),
            time: new Date(data.start_date).toLocaleString("en-US", {
                hour: "2-digit",
                minute: "2-digit"
            }),
            problem: data.problem,
            location: data.location,
        }
    });
    return {
        message: 'Email sent successfully'
    };
}
