# Connect the MIAMIX assistant to Gemini

The site is hosted as a static GitHub Pages/Jekyll site. The browser must call a server-side proxy; never put a Gemini API key in site JavaScript, HTML, or GitHub Pages settings.

## 1. Create a Gemini API key

Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey). Keep it private. Do not send it in chat or commit it to this repository.

## 2. Deploy the Cloudflare Worker

1. In Cloudflare, open **Workers & Pages** and create a Worker.
2. Copy the contents of `cloudflare/gemini-worker.js` into the Worker editor and deploy it.
3. In the Worker settings, add `GEMINI_API_KEY` as a **secret** and paste the key from AI Studio. Do not use a plain-text variable.
4. Add a Cloudflare rate-limiting rule for the Worker endpoint (`/api/chat`) before sharing the assistant publicly. CORS allows only the MIAMIX website in browsers, but CORS alone does not stop non-browser requests.
5. Note the Worker URL. The chat endpoint must end in `/api/chat`, for example `https://your-worker.your-account.workers.dev/api/chat`.

The Worker accepts requests only from `https://miamix.io` and `https://www.miamix.io`. If the production site uses a different origin, update `ALLOWED_ORIGINS` in the Worker and redeploy it.

## 3. Connect the site to the Worker

Set `gemini_worker_url` in `_config.yml` to the full Worker endpoint URL, including `/api/chat`, then publish the change to the site's deployment branch. For example:

```yaml
gemini_worker_url: "https://your-worker.your-account.workers.dev/api/chat"
```

GitHub Pages rebuilds the site with the endpoint. The widget remains disabled while this setting is empty.

## Data and limits

The widget sends the visitor's question, the recent conversation, the current page title/path, and up to 4,000 characters of visible page text to the Worker. The Worker sends that information to the Google Gemini API. The conversation is kept only in the browser page memory; this integration does not save it. Visitors are told not to share sensitive information.

The Worker limits each request to eight messages and bounds message/context sizes and generated output. Configure Cloudflare rate limiting and Google API usage limits/billing controls to prevent unexpected usage. Replies are generated and can be wrong; visitors should use the site's contact page for important or current details.
