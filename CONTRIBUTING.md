# Contributing to PulseWorks AI

Thank you for contributing to **PulseWorks AI**!

## Development Workflow

1. Fork or branch from `main`:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Install dependencies in both `backend/` and `frontend/`:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. Configure local environment files (`backend/.env` and `frontend/.env`) from the provided `.env.example` templates. **Never commit `.env` files or secrets.**
4. Run verification checks before opening a pull request:
   ```bash
   cd backend && npm test
   cd ../frontend && npm run build
   ```
5. Use clear, concise commit messages describing what changed and why.
