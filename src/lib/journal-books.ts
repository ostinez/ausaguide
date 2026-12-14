export interface JournalChapter {
  title: string
  summary: string
  body: string[]
}

export interface JournalBook {
  id: string
  title: string
  location: string
  views: string
  readTime: string
  cover_image: string
  chapters: JournalChapter[]
}

export const JOURNAL_BOOKS: JournalBook[] = []
