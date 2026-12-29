# Putting the site online

**Where this stands:** online since December 29, 2026, at https://tax-levers.mark-db1.workers.dev. Mark deployed it from commit `b4ea915`.

**What we checked on the live site:** the deploy log listed our 32 files and no others. We asked the site for every file in the repo, plus several private ones such as `.git/config`. Only those 32 came back. The main address opens the home page, both pages load with no errors at phone width, and a shared link opened with the right settings. The tool version was 4.177.0, the one we had read. **Not checked:** a real phone, a screen reader, or "Copy link."

The steps below are kept in case it has to be done again.

**Before you start:** the newest page must be on GitHub, and you should have tried it on your phone. If Claude says commits are "only on this computer," push those first.

**Once it is online, every push to `main` is public within minutes.** So Claude goes back to the usual rule: show you the result and wait for your yes before pushing.

Cloudflare may have changed its screens since we read its instructions on December 29, 2026. If a screen looks different, stop and ask.

## Put it online

1. **Open https://dash.cloudflare.com and sign in.** Go to **Workers & Pages**. You should see a list of your projects. It may be empty.
2. **Select Create application, then GitHub.** GitHub may ask you to sign in.
3. **When GitHub asks which repositories to allow, pick "Only select repositories" and choose `tax-levers`.** Don't pick all of them.
4. **Pick `tax-levers` from the list in Cloudflare.** You should see a page of settings.
5. **Check the settings before saving:**

   | Setting | What it should be |
   |---|---|
   | Name | `tax-levers`. It must match exactly, or the build fails |
   | Branch | `main` |
   | Build command | Empty |
   | Deploy command | `npx wrangler deploy` |
   | Root directory | Empty, or `/` |

   If you see a choice to build other branches or make previews, turn it off.
6. **Select Save and Deploy.** You should see a log. It should end by saying the deploy worked and show an address like `https://tax-levers.SOMETHING.workers.dev`.
7. **Look for the number of files in the log.** We expect 32.

## Check it right away

**Private files first.** Add each of these to the end of your address. Each one should say it can't be found:

- `/PLAN.md`
- `/CLAUDE.md`
- `/docs/away-log.md`
- `/.git/config`
- `/data/build_data.py`
- `/wrangler.jsonc`

**If any of them opens, take the site down** with the steps below, then tell Claude.

**Then the site:**

- The plain address should open the home page. The address will change to end in `/site/`.
- "How this works" should open, and its tables should fill in.
- Move a slider, copy the link, and open it on your phone. You should see the same settings.

**Then turn off previews.** Open the project, then **Settings**, **Build**, **Branch control**. Uncheck **Enable Preview Builds** if it is checked.

## Undo it

- **Go back to an earlier version:** open the project, then **Deployments**. Select the three dots beside the older version, then **Rollback**. The next push to `main` replaces it again.
- **Take the site down:** open the project, then **Settings**, **Domains & Routes**. Select **Disable** beside the `workers.dev` address. **Also disconnect GitHub, or the next push turns the address back on:** **Settings**, **Builds**, **Disconnect**.
- **Remove Cloudflare's access to the repo:** on GitHub, open your settings, then **Applications**, and find **Cloudflare Workers & Pages**.

## If the build fails

- **"The name in your Wrangler configuration file must match the name of your Worker":** the project's name in Cloudflare is not `tax-levers`. Delete the project and start again with that name, or tell Claude the name you want.
- **Anything else:** copy the last 20 lines of the log and give them to Claude. A failed build does not change what is already online.

## How it works

- `wrangler.jsonc` holds the settings. There is no server code and no build step.
- `.assetsignore` lists what becomes public. It blocks everything, then names 32 files. A test fails if that list and the pages ever disagree.
- `_redirects` sends the main address to the home page.

## What we could not check beforehand

- **A real deploy.** We did not sign in to Cloudflare or run its tool.
- **The publish list, on Cloudflare itself.** Its documentation says the list uses the same format as Git's ignore file, but not that "allow" lines work. We read the tool's source code and it uses a standard matcher for that format. Git's own matcher gives exactly our 32 files. That is why the private files check comes right after the deploy.
- **Which version of the tool runs.** We don't add packages, so Cloudflare picks the version. We read version 4.177.0. A later one could behave differently.
- **The step where Cloudflare installs packages.** The site has none. The documentation does not say what happens then. We expect it to do nothing.
- **Addresses without `.html`.** Cloudflare changes `/site/how-it-works.html` to `/site/how-it-works`. Our links should work both ways.
- **The exact words on each screen.** We took them from the documentation.

## Sources

Read December 29, 2026:

- [Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), and [branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
- [Static files and the publish list](https://developers.cloudflare.com/workers/static-assets/binding/), [redirects](https://developers.cloudflare.com/workers/static-assets/redirects/), and [page addresses](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- [Rollbacks](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) and [the workers.dev address](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [Source of the deploy tool](https://github.com/cloudflare/workers-sdk/tree/d60b13aa4ecf7a240ec745423cbc956915d152ed), the version we read
