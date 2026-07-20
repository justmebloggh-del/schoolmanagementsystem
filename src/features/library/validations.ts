import { z } from "zod";

export const bookSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  author: z.string().max(120).optional(),
  isbn: z.string().max(32).optional(),
  copiesTotal: z.coerce.number().int().min(0).default(1),
});

export const loanSchema = z.object({
  bookId: z.string().uuid("Book is required"),
  studentId: z.string().uuid("Student is required"),
  dueOn: z.string().optional(),
});

export const EBOOKS_BUCKET = "library-ebooks";
export const EBOOK_MAX_BYTES = 50 * 1024 * 1024;

export const ebookSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  author: z.string().max(120).optional(),
  filePath: z.string().min(1).max(300),
  fileSize: z.coerce.number().int().positive().max(EBOOK_MAX_BYTES).optional(),
});
