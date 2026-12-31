# Putting the site online

**Where this stands:** online at https://thefederalgap.org. The first address, a free one ending in `workers.dev`, still works too. It is listed in Cloudflare, on the `tax-levers` project. Mark first deployed the site on December 29, 2026, from commit `b4ea915`.

**What we checked on thefederalgap.org, December 30, 2026:** the plain address goes to the home page, all 17 pages open, and `PLAN.md`, `CLAUDE.md`, `docs/away-log.md`, `.git/config`, `data/build_data.py`, and `wrangler.jsonc` do not. Mark added `www.thefederalgap.org` as a second custom domain and says it works. Mark also opened a saved plan from an older link on the live site, and it worked.

**What we checked on the first address, December 29, 2026:** the deploy log listed our 32 files and no others. We asked the site for every file in the repo, plus several private ones such as `.git/config`. Only those 32 came back. The main address opens the home page, both pages load with no errors at phone width, and a shared link opened with the right settings. The tool version was 4.177.0, the one we had read. **Not checked:** a real phone, a screen reader, or "Copy link."

The steps below are kept in case it has to be done again.

**Before you start:** the newest page must be on GitHub, and you should have tried it on your phone. If Claude says commits are "only on this computer," push those first.

**Once it is online, every push to `main` is public within minutes.** So work goes to the `dev` branch first. You review it at dev.thefederalgap.org, and it goes to `main` only after your yes. See "The dev site" below.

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

- The plain address should open the home page. The address should stay as it is, with no `/site/`.
- "How this works" should open, and its tables should fill in.
- Move a slider, copy the link, and open it on your phone. You should see the same settings.

**Then turn off previews.** Open the project, then **Settings**, **Build**, **Branch control**. Uncheck **Enable Preview Builds** if it is checked.

## Attach a custom domain

This is already done for thefederalgap.org. The steps are here in case it has to be done again. They come from Cloudflare's instructions, read December 30, 2026. We did not watch it being done.

**First, the domain must be in the same Cloudflare account as the site.**

- **Bought from Cloudflare:** nothing to do. Go to the next part.
- **Bought somewhere else:**
  1. In Cloudflare, go to **Domains** and select **Onboard a domain**. Type `thefederalgap.org`, select **Continue**, and choose a plan.
  2. Review the DNS records it finds. If the domain is used for email, make sure the email records are there.
  3. Cloudflare shows two nameserver names. Keep that page open.
  4. Sign in where you bought the domain. **If DNSSEC is on, turn it off first.** Changing nameservers while it is on can make the domain stop working.
  5. Remove the old nameservers and add Cloudflare's two. Copy them exactly.
  6. Wait until Cloudflare shows the domain as **Active**. This can take up to 24 hours.

**Then attach it to the site.**

1. Go to **Workers & Pages** and select `tax-levers`.
2. Go to **Settings**, **Domains & Routes**, **Add**, **Custom Domain**.
3. Type `thefederalgap.org` and select **Add Custom Domain**. Cloudflare makes the DNS record and the security certificate for you.
4. Open https://thefederalgap.org. You should see the home page. Then do the private files check above on this address too.

**If Cloudflare refuses the domain,** look in its DNS records for a CNAME record with the same name. A custom domain can't be added while one is there. Ask before deleting it.

**The `www` address is separate.** Add `www.thefederalgap.org` the same way, as a second custom domain. Mark did this. Both addresses show the site, and each page names the one without `www` as its main address.

**After a push, open the addresses.** The domain is not named in `wrangler.jsonc`. Cloudflare's instructions say a deploy can replace address settings made in the dashboard, and they don't say what happens when that file names none. If thefederalgap.org stops working after a push, attach it again with the steps above and tell Claude.

**Keep the project's name `tax-levers`.** The name visitors see is on the pages. The project's name has to match `wrangler.jsonc`.

## The dev site

**Where this stands, December 31, 2026:** Mark set it up in Cloudflare and attached dev.thefederalgap.org. At first it showed the live version, because Cloudflare had picked the `main` branch. Mark changed it to `dev` that day. The steps are kept in case it has to be done again.

**What it is:** a second, separate project named `tax-levers-dev`. It builds from the `dev` branch and publishes the same list of files as the live site. A push to `dev` does not touch the live site.

**It is not private.** Anyone who has the address can open it. If you want a sign-in, ask Claude about Cloudflare Access before you attach the address.

These steps come from Cloudflare's instructions, read December 31, 2026. If a screen looks different, stop and ask.

1. **Open https://dash.cloudflare.com** and go to **Workers & Pages**. Select **Create application**, then GitHub, then `tax-levers`.
2. **Check the settings before saving:**

   | Setting | What it should be |
   |---|---|
   | Name | `tax-levers-dev`. It must match exactly |
   | Branch | `dev`, if the screen asks. If it does not, step 4 sets it |
   | Build command | Empty |
   | Deploy command | `npx wrangler deploy --env dev` |
   | Root directory | Empty, or `/` |

   **Check the deploy command twice.** Without `--env dev`, it is the command for the live site.
3. **Select Save and Deploy.** The log should end by saying the deploy worked. It won't show an address, because the free one is turned off.
4. **Set the branch.** Cloudflare picks `main` unless you change it, and then the dev site shows the live version. Open `tax-levers-dev`, then **Settings**, **Build**, **Branch control**. Change the production branch to `dev` and save. "Production" here only means this project's main branch. The change takes effect at the next push to `dev`. "Retry build" may build the old version again.
5. **Attach the address.** Open `tax-levers-dev`, then **Settings**, **Domains & Routes**, **Add**, **Custom Domain**. Type `dev.thefederalgap.org` and select **Add Custom Domain**.
6. **After a push to `dev`, open https://dev.thefederalgap.org.** You should see the home page with the newest work on it. Then do the private files check above on this address.
7. **Open https://thefederalgap.org.** It should look the same as before.
8. **After the next push to `dev`, open the dev address again.** If it stops working, attach it again and tell Claude.

**In the live project, `tax-levers`, change nothing.** Its branch stays `main` and its deploy command stays `npx wrangler deploy`. Once `wrangler.jsonc` with the `dev` part reaches `main`, the live log will show a warning that "multiple environments are defined." That is expected, and it still deploys the live site.

**What we checked, December 31, 2026:** we ran both commands with `wrangler` 4.177.0 in its practice mode, which uploads nothing. The plain command picks `tax-levers`, with its settings as before. With `--env dev` it picks `tax-levers-dev`. We also ran the dev site in Cloudflare's local tool. The home page opened, and the private files did not. **Not checked:** a real deploy.

## Counting visits

**Decided by Mark, December 31, 2026:** Cloudflare Web Analytics stays on. Cloudflare turned it on by itself. We found it that day on both the live site and the dev site.

- **Where to see it:** in Cloudflare, open **Web Analytics**. Both sites report under the same ID, so filter by **Host** to leave out the dev site.
- **How it works:** Cloudflare adds its script as it sends each page. The script is not in our files.
- **What it sends,** from a test on the dev site that day in Chromium: the page address, the page before it, the browser and its version, load times, memory use, and which part of a page was slow. That can name the control someone last used. It set no cookies and stored nothing.
- **It does not send the plan.** We opened a link with a plan and picked an example. Every report left off the part of the address after `#`.
- **Page counts run high.** Changing a plan on the home page can count as another page view. Look at visits, not page views.
- **What visitors are told:** "Your privacy" on the "How this works" page. If this setting changes, change those words too.
- **To turn it off:** in **Web Analytics**, find `thefederalgap.org`, select **Manage site**, then **Disable**.
- **Not checked:** other browsers, or what Cloudflare does with the reports. It [says](https://developers.cloudflare.com/web-analytics/about/) it does not collect or use visitors' personal data. A later version of its script could send something different.

## Undo it

- **Go back to an earlier version:** open the project, then **Deployments**. Select the three dots beside the older version, then **Rollback**. The next push to `main` replaces it again.
- **Take the site down:** open the project, then **Settings**, **Domains & Routes**. Select **Disable** beside the `workers.dev` address, and remove `thefederalgap.org` and `www.thefederalgap.org` from the same list. All three addresses show the site until you do. **Also disconnect GitHub, or the next push turns the address back on:** **Settings**, **Builds**, **Disconnect**.
- **Remove Cloudflare's access to the repo:** on GitHub, open your settings, then **Applications**, and find **Cloudflare Workers & Pages**.

## If the build fails

- **"The name in your Wrangler configuration file must match the name of your Worker":** the project's name in Cloudflare is not `tax-levers`. Delete the project and start again with that name, or tell Claude the name you want.
- **Anything else:** copy the last 20 lines of the log and give them to Claude. A failed build does not change what is already online.

## How it works

- `wrangler.jsonc` holds the settings. There is no server code and no build step.
- `.assetsignore` lists what becomes public. It blocks everything, then names 32 files. A test fails if that list and the pages ever disagree.
- `_redirects` serves the pages without `/site/` in the address. The files are still in the `site` folder. It also sends older addresses to the new ones: those with `/site/`, those ending in `.html`, and those with a slash at the end. A test fails if a page or file in `site/` is missing from it.
- **How the short addresses were tested, December 30, 2026:** we ran a copy of the site in Cloudflare's own tool, `wrangler` 4.177.0, before anything went live. Every published file came back unchanged at its short address. Every older address led to the right page. Every link and file on all 17 pages loaded in Chromium. A saved plan opened from older links with the same result. No private file opened, with or without `/site` in front.

## What we could not check beforehand

- **A real deploy.** We did not sign in to Cloudflare or run its tool.
- **The publish list, on Cloudflare itself.** Its documentation says the list uses the same format as Git's ignore file, but not that "allow" lines work. We read the tool's source code and it uses a standard matcher for that format. Git's own matcher gives exactly our 32 files. That is why the private files check comes right after the deploy.
- **Which version of the tool runs.** We don't add packages, so Cloudflare picks the version. We read version 4.177.0. A later one could behave differently.
- **The step where Cloudflare installs packages.** The site has none. The documentation does not say what happens then. We expect it to do nothing.
- **Addresses without `.html`.** This was checked later. Both ways work.
- **The exact words on each screen.** We took them from the documentation.

## Sources

Read December 29, 2026:

- [Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), and [branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
- [Static files and the publish list](https://developers.cloudflare.com/workers/static-assets/binding/), [redirects](https://developers.cloudflare.com/workers/static-assets/redirects/), and [page addresses](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- [Rollbacks](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) and [the workers.dev address](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- Read December 31, 2026: [environments](https://developers.cloudflare.com/workers/wrangler/environments/) and [connecting one to GitHub](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/)
- Read December 30, 2026: [custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [adding a domain to Cloudflare](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/), [short addresses](https://developers.cloudflare.com/workers/static-assets/redirects/), and [what a deploy replaces](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Source of the deploy tool](https://github.com/cloudflare/workers-sdk/tree/d60b13aa4ecf7a240ec745423cbc956915d152ed), the version we read
