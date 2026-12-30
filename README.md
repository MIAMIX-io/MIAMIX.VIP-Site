# miamix.io-Site

## Swap a homepage cover

1. Save the new JPG, WebP or PNG in the channel folder under `assets/homepage-covers/`, such as `assets/homepage-covers/inter-miami/`. Use a unique filename like `stadium-night.jpg`. A 600 × 800 portrait works well. Keep the subject centered for the shorter Latest Stories cards. The site adds the pink gradient.
2. Find the article in `_posts/`. Copy its filename including the date and leave off `.md`.
3. In `_data/homepage_covers.json`, use the path relative to `assets/homepage-covers/`. Change the matching entry or add a line inside the braces. For example, to add the stadium story, insert this line directly after the opening brace.

   ```text
   "2026-04-06-inter-miami-nu-stadium": "inter-miami/stadium-night.jpg",
   ```

4. Publish both files together. The same cover appears wherever that article is shown on the homepage. Article headers and channel pages keep their original images.

Remove the entry to restore the automatic thumbnail. Keep commas between entries only. Leave `_data/thumbs.json` and `assets/thumbs/` alone.
