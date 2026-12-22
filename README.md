# AN.Y.ZONE

A React, TypeScript, and Vite website for a collection of letters.

## Run locally

```sh
npm ci
npm run dev
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site whenever changes are pushed to `main`.

After pushing the repository to GitHub:

1. Open **Settings → Pages**.
2. Set the build and deployment source to **GitHub Actions**.
3. Wait for the **Deploy to GitHub Pages** workflow to finish. The site URL is shown in the workflow's deployment environment.

The workflow configures Vite to use the `/AN-Y-ZONE/` project path and serves images from that base path.

## Images

- Background: `public/images/background.jpg`
- Letters: `public/images/letters/letter-01.jpg` through `letter-40.jpg`

The current login is a client-side demo gate, not production authentication.
