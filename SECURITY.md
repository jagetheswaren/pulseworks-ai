# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **PulseWorks AI**, please do **not** open a public GitHub issue containing exploit details or credentials.

Report issues privately to the repository maintainer (`@jagetheswaren`) with:
- A clear description of the vulnerability and affected endpoint or component
- Steps to reproduce
- Suggested remediation if available

## Security Practices

- Authentication tokens are stored strictly in `HttpOnly` cookies (`SameSite=None; Secure` in production).
- Passwords are hashed using `bcrypt` (12 rounds).
- Role-based access control (`admin` / `member`) and resource ownership checks are enforced in Express middleware and controllers.
- API inputs are validated via Zod schemas and sanitized against MongoDB operator injection.
- File uploads are memory-buffered, restricted to 5 MB, and verified via MIME type, extension, and magic-byte signatures (`PNG`, `JPG`, `PDF`).
- Never commit `.env` files, database URIs, JWT secrets, Cloudinary keys, or Gemini API keys.
