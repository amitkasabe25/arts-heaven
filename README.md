# Pixel Perfect Snapshot

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e847d083-44f5-4ba5-914b-e966fdb57700).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

**Full local setup (storefront + API + database):** see
[docs/getting-started.md](docs/getting-started.md).

Quick start, if everything is already set up:

```sh
docker compose -f infrastructure/docker-compose.yml up -d db redis mailpit
cd apps/api && npm run start:dev     # terminal 1, API on :4000
npm run dev                          # terminal 2 (repo root), storefront on :8080
```
