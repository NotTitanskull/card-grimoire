# Card Grimoire

A Magic: The Gathering collection manager built with Vue, Quasar, and Firebase.

## Live app

[Open Card Grimoire](https://card-grimoire.web.app/). Create an account or sign in to manage your own collection, organize copies into binders, and record trades. Card printings and market estimates come from Scryfall.

## Requirements

- Node.js 22.18 or later within version 22, or Node.js 24.12 or later.
- npm.

## Development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the `VITE_FIREBASE_*` values from your Firebase web app configuration.
3. Enable Email/Password sign-in and Cloud Firestore in your Firebase project. Publish `firestore.rules` to that project before using the app.
4. Start the development server with `npm run dev`.

Run the automated tests with `node --test`.

## Production build

Build the application:

```sh
npm run build
```

Preview the production build locally:

```sh
npm run preview
```

Firebase Hosting serves the `dist` directory. With the Firebase CLI signed in to an account that has Hosting access, run `firebase deploy --only hosting --project card-grimoire` after building with the production Firebase configuration.

When shipping changes that depend on new Firestore rules, deploy the rules and Hosting with `firebase deploy --only firestore:rules,hosting --project card-grimoire`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for notable changes.
