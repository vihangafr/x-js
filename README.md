# @vihangayt_npm/x.js

X (Twitter) scraper for Node.js 18+. No API key, no login, zero dependencies.

```bash
npm i @vihangayt_npm/x.js
```

```js
const x = require('@vihangayt_npm/x.js');

const tweet = await x.getTweet('https://x.com/jack/status/20');
const video = await x.getVideo('https://x.com/NASA/status/2134002004384952457'); // best MP4
const user = await x.getUser('NASA');
```

## Scrapers

| Function | Returns |
| --- | --- |
| `getTweet(urlOrId)` | text, stats, author, photos, videos, quoted tweet |
| `getTweetText(urlOrId)` | tweet text only |
| `getMedia(urlOrId)` | all photos and videos |
| `getVideo(urlOrId)` | highest-bitrate MP4 plus every variant and HLS link |
| `getUser(username)` | profile, follower counts, avatar, banner |
| `getUserTweets(username, { count, cursor, withReplies })` | `{ tweets, cursor }`, pass `cursor` back for the next page |
| `getThread(urlOrId)` | the tweet with its surrounding conversation |
| `getProfileImages(username)` | 400x400, original avatar and banner URLs |
| `parseTweetUrl(url)` | `{ id, username }` |

Accepts `x.com`, `twitter.com` links or bare tweet ids. Errors are `XdlError` with a `status`.

Options: `timeout` (ms), `retries` (default 2 for 5xx/429), `provider: 'vxtwitter'` to force the fallback backend.

## Notes

- Public data only. Protected, deleted or age-restricted content is not returned.
- Data comes from the public FxTwitter API, with VxTwitter as automatic fallback for tweets and profiles. If both are down, calls fail. `getUserTweets` and `getThread` have no fallback and depend on FxTwitter alone; user timelines in particular are intermittently unavailable upstream, so handle errors and retry. Profiles served by the fallback have `verified`, `banner` and some counts as `null`.
- Respect X's terms and the rights of content owners.

## Links

- GitHub: [vihangafr/x-js](https://github.com/vihangafr/x-js)
- Website: [vihangayt.com](https://vihangayt.com)
- Deploy a WhatsApp bot: [deploy.vihangayt.com](https://deploy.vihangayt.com)
- API: [api.vihangayt.com](https://api.vihangayt.com)

MIT licensed.
