import { APPLICATION_NAME } from "../../../config/config.service";

const displayName = APPLICATION_NAME || "Pharmacy Management System";

const titleMap: Record<string, string> = {
  Verify_Email: "Email Verification",
  Forgot_Password: "Password Reset",
};

const subtitleMap: Record<string, string> = {
  Verify_Email: "Use the secure code below to verify your email and continue with your pharmacy account.",
  Forgot_Password: "Use the secure code below to reset your password and regain access to your account.",
};

/**
 * Premium pharmacy-brand OTP email with a clean, luxury-style layout.
 * The logic and message flow remain unchanged; only the design is upgraded.
 */
export const emailTemplate = ({ code, title }: { code: number; title: string; }) => {
  const safeTitle = titleMap[title] || title.replace(/_/g, " ");
  const safeSubtitle = subtitleMap[title] || "Use the secure code below to continue.";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${displayName}</title>
</head>
<body style="margin:0; padding:0; background:linear-gradient(180deg,#f4f7f4 0%,#eef3f1 100%); font-family:Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(180deg,#f4f7f4 0%,#eef3f1 100%); padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px; width:100%; background-color:#ffffff; border:1px solid #e6ece8; border-radius:20px; overflow:hidden; box-shadow:0 18px 45px rgba(15, 23, 42, 0.08);">

          <tr>
            <td style="padding:28px 32px 20px; background:linear-gradient(135deg,#0f766e 0%,#115e59 100%);">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-block; background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.18); border-radius:18px;">
                      <tr>
                        <td style="padding:14px;">
                          <svg width="44" height="44" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                            <defs>
                              <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#f5f3c7"/>
                                <stop offset="100%" stop-color="#d9b872"/>
                              </linearGradient>
                            </defs>
                            <rect x="3" y="3" width="58" height="58" rx="18" fill="rgba(255,255,255,0.12)"/>
                            <rect x="16" y="8" width="32" height="48" rx="10" fill="white" opacity="0.96"/>
                            <rect x="29" y="17" width="6" height="30" rx="3" fill="#0f766e"/>
                            <rect x="18" y="28" width="28" height="6" rx="3" fill="#0f766e"/>
                            <path d="M28 13.5c0-1.4 1.1-2.5 2.5-2.5h2.9c1.4 0 2.5 1.1 2.5 2.5v4.2h4.2c1.4 0 2.5 1.1 2.5 2.5v2.9c0 1.4-1.1 2.5-2.5 2.5h-4.2v4.2c0 1.4-1.1 2.5-2.5 2.5h-2.9c-1.4 0-2.5-1.1-2.5-2.5v-4.2h-4.2c-1.4 0-2.5-1.1-2.5-2.5v-2.9c0-1.4 1.1-2.5 2.5-2.5h4.2v-4.2z" fill="url(#g1)" opacity="0.9"/>
                          </svg>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-size:12px; letter-spacing:1.8px; color:#dff7f5; text-transform:uppercase; font-weight:bold;">
                    SECURE ACCESS
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:10px;">
                    <div style="font-size:28px; line-height:1.3; color:#ffffff; font-weight:700;">${displayName}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:34px 36px 24px; background:#fff;">
              <div style="font-size:13px; letter-spacing:1.4px; color:#6b7b75; text-transform:uppercase; font-weight:700; text-align:center; margin-bottom:12px;">
                Verification Required
              </div>
              <div style="font-size:28px; line-height:1.3; color:#102a27; font-weight:700; text-align:center; margin-bottom:12px;">
                ${safeTitle}
              </div>
              <p style="margin:0; font-size:15px; line-height:1.7; color:#53635f; text-align:center;">
                ${safeSubtitle}
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;">
                <tr>
                  <td align="center">
                    <div style="display:inline-block; background:linear-gradient(180deg,#f7faf8 0%,#edf6f4 100%); border:1px solid #dbe8e3; border-radius:16px; padding:18px 26px; min-width:220px;">
                      <span dir="ltr" style="display:block; font-size:32px; letter-spacing:10px; font-weight:800; color:#0f766e; font-family:Arial, Helvetica, sans-serif;">${code}</span>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin:22px 0 0; font-size:12px; line-height:1.7; color:#7b8b86; text-align:center;">
                This code expires in a few minutes. If you did not request this action, you can ignore this email.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 32px 28px; background:#f7faf9; border-top:1px solid #edf1ee; text-align:center;">
              <p style="margin:0; font-size:12px; line-height:1.7; color:#73827d;">
                Automated message from <strong style="color:#0f172a;">${displayName}</strong>.<br />
                Please do not reply directly to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};
