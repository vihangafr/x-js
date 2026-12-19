export interface XPhoto { url: string; width?: number; height?: number; altText: string | null }
export interface XVideo {
  type: string; url: string; thumbnail?: string; duration?: number | null; width?: number; height?: number;
  mp4Variants: { url: string; bitrate: number }[]; hls: string | null;
}
export interface XUser {
  id: string | null; username: string; name: string; url: string; description: string | null; location: string | null;
  website: string | null; followers: number | null; following: number | null; tweets: number | null; likes: number | null;
  mediaCount: number | null; joined: string | null; protected: boolean; verified: boolean | null; avatar: string | null; banner: string | null;
}
export interface XTweet {
  id: string; url: string; text: string; lang: string | null; createdAt: string; createdTimestamp: number;
  likes: number; reposts: number; replies: number; quotes: number | null; views: number | null; bookmarks: number | null;
  replyingTo: string | null; possiblySensitive: boolean; author: XUser | null;
  media: { photos: XPhoto[]; videos: XVideo[] }; quote: XTweet | null; poll: unknown; communityNote: unknown;
}
export interface Options { timeout?: number; retries?: number; headers?: Record<string, string>; provider?: 'fxtwitter' | 'vxtwitter' }

export class XdlError extends Error { status?: number }
export function parseTweetUrl(input: string): { id: string; username: string | null };
export function getTweet(urlOrId: string, options?: Options): Promise<XTweet>;
export function getTweetText(urlOrId: string, options?: Options): Promise<string>;
export function getMedia(urlOrId: string, options?: Options): Promise<{ tweetId: string; photos: XPhoto[]; videos: XVideo[] }>;
export function getVideo(urlOrId: string, options?: Options): Promise<XVideo & { tweetId: string }>;
export function getUser(username: string, options?: Options): Promise<XUser>;
export function getUserTweets(username: string, options?: Options & { count?: number; cursor?: string; withReplies?: boolean }): Promise<{ tweets: XTweet[]; cursor: string | null }>;
export function getThread(urlOrId: string, options?: Options): Promise<{ tweet: XTweet; thread: XTweet[]; author: XUser | null }>;
export function getProfileImages(username: string, options?: Options): Promise<{ username: string; avatar: string | null; avatarOriginal: string | null; banner: string | null }>;
