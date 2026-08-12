import nodemailer from 'nodemailer';
import { env } from '../config/env.config';

export class EmailService {
    private static getTransporter() {
        if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD) {
            return null;
        }

        const config: any = {
            host: env.SMTP_HOST,
            port: env.SMTP_PORT,
            secure: env.SMTP_PORT === 465,
            auth: {
                user: env.SMTP_USER,
                pass: env.SMTP_PASSWORD,
            },
        };

        // Special handling for Gmail to improve reliability
        if (env.SMTP_HOST.includes('gmail.com')) {
            config.service = 'gmail';
            delete config.host;
            delete config.port;
        }

        return nodemailer.createTransport(config);
    }

    private static getBaseTemplate(content: string, title: string) {
        return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.5; color: #1f2937; margin: 0; padding: 0; background-color: #f9fafb; }
                .wrapper { width: 100%; table-layout: fixed; background-color: #f9fafb; padding-bottom: 40px; }
                .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; margin-top: 40px; overflow: hidden; }
                .header { background-color: #2563eb; padding: 32px; text-align: center; }
                .header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; }
                .content { padding: 40px; }
                .footer { padding: 24px; text-align: center; font-size: 14px; color: #6b7280; background-color: #f9fafb; border-top: 1px solid #e5e7eb; }
                .otp-code { font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 700; color: #1d4ed8; background-color: #eff6ff; padding: 24px; border-radius: 8px; text-align: center; margin: 32px 0; letter-spacing: 8px; border: 1px dashed #bfdbfe; }
                .btn { display: inline-block; background-color: #2563eb; color: #ffffff !important; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 600; margin-top: 20px; }
                .text-sm { font-size: 14px; color: #4b5563; }
                .mt-4 { margin-top: 16px; }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <div class="container">
                    <div class="header">
                        <h1>Assignment Service Hub</h1>
                    </div>
                    <div class="content">
                        ${content}
                    </div>
                    <div class="footer">
                        <p>Assignment Service Hub &bull; Premium Academic Support</p>
                        <p class="mt-4">If you did not request this email, please safely ignore it.</p>
                        <p>&copy; ${new Date().getFullYear()} Assignment Service Hub. All rights reserved.</p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        `;
    }

    static async sendOtpEmail(email: string, otp: string, expiryMinutes: number = 10) {
        const transporter = this.getTransporter();
        
        if (!transporter) {
            if (env.NODE_ENV !== 'production') {
                console.log(`\n\x1b[33m[DEVELOPMENT] SMTP not configured. OTP for ${email}: ${otp}\x1b[0m\n`);
                return { accepted: [email], response: '250 Mock Success' };
            }
            throw new Error('Email service not configured');
        }

        const htmlContent = `
            <p>Hello,</p>
            <p>Welcome to <strong>Assignment Service Hub</strong>. Please use the verification code below to complete your registration:</p>
            <div class="otp-code">${otp}</div>
            <p class="text-sm">This code is valid for <strong>${expiryMinutes} minutes</strong>. For your security, please do not share this code with anyone.</p>
            <p class="text-sm mt-4">Regards,<br>The Assignment Service Hub Team</p>
        `;

        const textContent = `
            Hello,

            Welcome to Assignment Service Hub. Please use the verification code below to complete your registration:

            Verification Code: ${otp}

            This code is valid for ${expiryMinutes} minutes. For your security, please do not share this code with anyone.

            If you did not request this code, please ignore this email.

            Regards,
            The Assignment Service Hub Team
        `;
        
        try {
            const info = await transporter.sendMail({
                from: `"Assignment Service Hub" <${env.SMTP_USER}>`,
                to: email,
                replyTo: env.SMTP_USER,
                subject: `Assignment Service Hub - Verify Your Email (${otp})`,
                text: textContent,
                html: this.getBaseTemplate(htmlContent, 'Verify Your Email'),
            });

            if (env.NODE_ENV !== 'production') {
                console.log('SMTP OTP Response:', info);
            }

            if (!info.accepted || !info.accepted.includes(email)) {
                throw new Error('Unable to deliver OTP to this email address.');
            }

            return info;
        } catch (error: any) {
            console.error('SMTP OTP Failure:', error);
            if (error.code === 'EAUTH' || error.command === 'AUTH') {
                throw new Error('Email service temporarily unavailable (Auth Failure).');
            }
            throw new Error(error.message || 'Failed to send OTP email.');
        }
    }

    static async sendForgotPasswordEmail(email: string, otp: string, expiryMinutes: number = 10) {
        const transporter = this.getTransporter();
        
        if (!transporter) {
            if (env.NODE_ENV !== 'production') {
                console.log(`\n\x1b[33m[DEVELOPMENT] SMTP not configured. Forgot Password OTP for ${email}: ${otp}\x1b[0m\n`);
                return { accepted: [email], response: '250 Mock Success' };
            }
            throw new Error('Email service not configured');
        }

        const htmlContent = `
            <p>Hello,</p>
            <p>We received a request to reset your password for <strong>Assignment Service Hub</strong>. Please use the code below to proceed:</p>
            <div class="otp-code">${otp}</div>
            <p class="text-sm">This code is valid for <strong>${expiryMinutes} minutes</strong>. If you did not request a password reset, your password will remain unchanged.</p>
            <p class="text-sm mt-4">Regards,<br>The Assignment Service Hub Team</p>
        `;

        const textContent = `
            Hello,

            We received a request to reset your password for Assignment Service Hub. Please use the code below to proceed:

            Reset Code: ${otp}

            This code is valid for ${expiryMinutes} minutes. If you did not request a password reset, your password will remain unchanged.

            Regards,
            The Assignment Service Hub Team
        `;
        
        try {
            const info = await transporter.sendMail({
                from: `"Assignment Service Hub" <${env.SMTP_USER}>`,
                to: email,
                replyTo: env.SMTP_USER,
                subject: 'Assignment Service Hub - Password Reset Request',
                text: textContent,
                html: this.getBaseTemplate(htmlContent, 'Reset Your Password'),
            });

            if (env.NODE_ENV !== 'production') {
                console.log('SMTP Forgot Pass Response:', info);
            }

            if (!info.accepted || !info.accepted.includes(email)) {
                throw new Error('Unable to deliver OTP to this email address.');
            }

            return info;
        } catch (error: any) {
            console.error('SMTP Forgot Pass Failure:', error);
            if (error.code === 'EAUTH' || error.command === 'AUTH') {
                throw new Error('Email service temporarily unavailable (Auth Failure).');
            }
            throw new Error(error.message || 'Failed to send Forgot Password email.');
        }
    }

    static async sendWriterApprovalEmail(email: string, name: string, tempPassword: string) {
        const transporter = this.getTransporter();
        
        if (!transporter) {
            if (env.NODE_ENV !== 'production') {
                console.log(`\n\x1b[33m[DEVELOPMENT] SMTP not configured. Writer Approval Email for ${email} (Password: ${tempPassword})\x1b[0m\n`);
                return { accepted: [email], response: '250 Mock Success' };
            }
            throw new Error('Email service not configured');
        }

        const htmlContent = `
            <p>Congratulations, <strong>${name}</strong>!</p>
            <p>Your application to join <strong>Assignment Service Hub</strong> as a Writer has been <strong>APPROVED</strong>.</p>
            <p>Here are your temporary login credentials:</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Temporary Password (DOB):</strong> <code style="background:#eff6ff;padding:4px 8px;border-radius:4px;color:#1d4ed8;font-weight:bold;">${tempPassword}</code></p>
            <p class="mt-4"><a href="https://ais-dev-surigtdx6iei5xduej5jqm-943549467613.asia-southeast1.run.app/login" class="btn">Login to Your Account</a></p>
            <p class="text-sm mt-4" style="color: #dc2626; font-weight: 600;">Security Notice: For your security, please log in and immediately change your password from your Profile Settings.</p>
            <p class="text-sm mt-4">Regards,<br>The Assignment Service Hub Team</p>
        `;

        const textContent = `
            Congratulations, ${name}!

            Your application to join Assignment Service Hub as a Writer has been APPROVED.

            Here are your temporary login credentials:
            Email: ${email}
            Temporary Password (DOB): ${tempPassword}

            Login URL: https://ais-dev-surigtdx6iei5xduej5jqm-943549467613.asia-southeast1.run.app/login

            Security Notice: For your security, please log in and immediately change your password from your Profile Settings.

            Regards,
            The Assignment Service Hub Team
        `;
        
        try {
            const info = await transporter.sendMail({
                from: `"Assignment Service Hub" <${env.SMTP_USER}>`,
                to: email,
                replyTo: env.SMTP_USER,
                subject: `Assignment Service Hub - Writer Application Approved!`,
                text: textContent,
                html: this.getBaseTemplate(htmlContent, 'Writer Application Approved'),
            });

            return info;
        } catch (error: any) {
            console.error('SMTP Writer Approval Email Failure:', error);
            throw new Error(error.message || 'Failed to send approval email.');
        }
    }

    static async sendWelcomeEmail(email: string, name: string) {
        const transporter = this.getTransporter();
        
        if (!transporter) {
            if (env.NODE_ENV !== 'production') {
                console.log(`\n\x1b[33m[DEVELOPMENT] SMTP not configured. Welcome email would have been sent to ${email}\x1b[0m\n`);
                return;
            }
            return;
        }

        const htmlContent = `
            <p>Hello ${name},</p>
            <p>Welcome to <strong>Assignment Service Hub</strong>! Your account has been successfully verified.</p>
            <p>You can now explore our services, place orders, and track your assignments with ease.</p>
            <div style="text-align: center; margin-top: 32px;">
                <a href="${process.env.APP_URL || '#'}" class="btn">Go to Dashboard</a>
            </div>
            <p class="text-sm mt-8">Regards,<br>The Assignment Service Hub Team</p>
        `;

        const textContent = `
            Hello ${name},

            Welcome to Assignment Service Hub! Your account has been successfully verified.

            You can now explore our services, place orders, and track your assignments with ease.

            Regards,
            The Assignment Service Hub Team
        `;
        
        try {
            await transporter.sendMail({
                from: `"Assignment Service Hub" <${env.SMTP_USER}>`,
                to: email,
                replyTo: env.SMTP_USER,
                subject: 'Welcome to Assignment Service Hub!',
                text: textContent,
                html: this.getBaseTemplate(htmlContent, 'Welcome Aboard!'),
            });
        } catch (error) {
            console.error('Failed to send Welcome email:', error);
        }
    }
}
