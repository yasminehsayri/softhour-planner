// Dual-source accurate real book cover & metadata fetcher:
// 1) Open Library Search & Covers API (free, keyless, high-res publisher covers)
// 2) Google Books Volumes API (free, keyless, official thumbnails + exact page counts)

export interface BookSearchResult {
  key: string;
  title: string;
  author: string;
  pages: number;
  coverUrl: string;
  year?: string;
}

const coverMemoryCache = new Map<string, string[]>();

function normalizeGoogleThumb(url?: string): string | null {
  if (!url) return null;
  return url
    .replace(/^http:\/\//i, 'https://')
    .replace(/&edge=curl/gi, '')
    .replace(/zoom=\d/i, 'zoom=2');
}

export async function searchRealBooks(
  query: string,
  authorHint?: string
): Promise<BookSearchResult[]> {
  const cleanTitle = query.trim();
  if (!cleanTitle) return [];

  const cleanAuthor =
    authorHint && authorHint.trim().toLowerCase() !== 'unknown author'
      ? authorHint.trim()
      : '';

  const results: BookSearchResult[] = [];
  const seenCovers = new Set<string>();

  // 1. Open Library Search API (very reliable CORS + high-res covers)
  try {
    const params = new URLSearchParams({
      title: cleanTitle,
      limit: '8',
      fields: 'key,title,author_name,cover_i,isbn,number_of_pages_median,first_publish_year',
    });
    if (cleanAuthor) params.set('author', cleanAuthor);

    const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      const docs = (data?.docs || []) as {
        key?: string;
        title?: string;
        author_name?: string[];
        cover_i?: number;
        isbn?: string[];
        number_of_pages_median?: number;
        first_publish_year?: number;
      }[];

      for (const doc of docs) {
        let coverUrl = '';
        if (doc.cover_i) {
          coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg?default=false`;
        } else if (doc.isbn?.[0]) {
          coverUrl = `https://covers.openlibrary.org/b/isbn/${doc.isbn[0]}-L.jpg?default=false`;
        }
        if (!coverUrl || seenCovers.has(coverUrl)) continue;
        seenCovers.add(coverUrl);
        results.push({
          key: doc.key || `ol-${doc.cover_i || results.length}`,
          title: doc.title || cleanTitle,
          author: doc.author_name?.[0] || cleanAuthor || 'Unknown Author',
          pages: doc.number_of_pages_median || 300,
          coverUrl,
          year: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
        });
      }
    }
  } catch {
    // fall through to Google Books
  }

  // 2. Google Books Volumes API (rich official publisher covers + exact page counts)
  try {
    const q = cleanAuthor
      ? `intitle:${cleanTitle}+inauthor:${cleanAuthor}`
      : `intitle:${cleanTitle}`;
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=8`
    );
    if (res.ok) {
      const data = await res.json();
      const items = (data?.items || []) as {
        id?: string;
        volumeInfo?: {
          title?: string;
          authors?: string[];
          pageCount?: number;
          publishedDate?: string;
          imageLinks?: { thumbnail?: string; smallThumbnail?: string };
        };
      }[];

      for (const item of items) {
        const info = item.volumeInfo;
        const coverUrl = normalizeGoogleThumb(
          info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail
        );
        if (!coverUrl || seenCovers.has(coverUrl)) continue;
        seenCovers.add(coverUrl);
        results.push({
          key: item.id || `gb-${results.length}`,
          title: info?.title || cleanTitle,
          author: info?.authors?.[0] || cleanAuthor || 'Unknown Author',
          pages: info?.pageCount || 300,
          coverUrl,
          year: info?.publishedDate?.slice(0, 4),
        });
      }
    }
  } catch {
    // ignore network failure
  }

  return results;
}

export async function fetchCoverCandidates(
  title: string,
  author?: string
): Promise<string[]> {
  const cacheKey = `${title.trim().toLowerCase()}|${(author || '').trim().toLowerCase()}`;
  if (coverMemoryCache.has(cacheKey)) {
    return coverMemoryCache.get(cacheKey)!;
  }

  const hits = await searchRealBooks(title, author);
  const urls = hits.map((h) => h.coverUrl);
  coverMemoryCache.set(cacheKey, urls);
  return urls;
}
