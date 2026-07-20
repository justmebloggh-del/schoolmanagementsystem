"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { bookSchema, ebookSchema, EBOOKS_BUCKET, loanSchema } from "./validations";

export interface ActionState {
  error?: string;
}

function parseBookForm(formData: FormData) {
  return bookSchema.safeParse({
    title: formData.get("title"),
    author: formData.get("author") || undefined,
    isbn: formData.get("isbn") || undefined,
    copiesTotal: formData.get("copiesTotal") || 1,
  });
}

export async function createBookAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseBookForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("library_books").insert({
    title: parsed.data.title,
    author: parsed.data.author || null,
    isbn: parsed.data.isbn || null,
    copies_total: parsed.data.copiesTotal,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/library");
  return {};
}

export async function updateBookAction(
  bookId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseBookForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("library_books")
    .update({
      title: parsed.data.title,
      author: parsed.data.author || null,
      isbn: parsed.data.isbn || null,
      copies_total: parsed.data.copiesTotal,
    })
    .eq("id", bookId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/library");
  return {};
}

export async function lendBookAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loanSchema.safeParse({
    bookId: formData.get("bookId"),
    studentId: formData.get("studentId"),
    dueOn: formData.get("dueOn") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  // Guard against lending more copies than exist. Small race window
  // between check and insert is acceptable at school scale.
  const [{ data: book }, { count: activeLoans }] = await Promise.all([
    supabase
      .from("library_books")
      .select("copies_total")
      .eq("id", parsed.data.bookId)
      .single<{ copies_total: number }>(),
    supabase
      .from("library_loans")
      .select("id", { count: "exact", head: true })
      .eq("book_id", parsed.data.bookId)
      .is("returned_on", null),
  ]);

  if (book && (activeLoans ?? 0) >= book.copies_total) {
    return { error: "All copies of this book are already on loan" };
  }

  const { error } = await supabase.from("library_loans").insert({
    book_id: parsed.data.bookId,
    student_id: parsed.data.studentId,
    due_on: parsed.data.dueOn || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/library");
  return {};
}

// The PDF is uploaded straight from the browser to storage (server
// actions cap request bodies at ~1MB); this only records the catalog row.
// If the insert is rejected, remove the freshly uploaded object so no
// orphan is left behind.
export async function recordEbookAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = ebookSchema.safeParse({
    title: formData.get("title"),
    author: formData.get("author") || undefined,
    filePath: formData.get("filePath"),
    fileSize: formData.get("fileSize") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("library_ebooks").insert({
    title: parsed.data.title,
    author: parsed.data.author || null,
    file_path: parsed.data.filePath,
    file_size: parsed.data.fileSize ?? null,
    uploaded_by: user?.id ?? null,
  });

  if (error) {
    await supabase.storage.from(EBOOKS_BUCKET).remove([parsed.data.filePath]);
    return { error: error.message };
  }

  revalidatePath("/library");
  return {};
}

export async function deleteEbookAction(ebookId: string) {
  const supabase = await createClient();

  const { data: ebook } = await supabase
    .from("library_ebooks")
    .select("file_path")
    .eq("id", ebookId)
    .single<{ file_path: string }>();

  const { error } = await supabase
    .from("library_ebooks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", ebookId);

  if (error) {
    throw new Error(error.message);
  }

  if (ebook?.file_path) {
    await supabase.storage.from(EBOOKS_BUCKET).remove([ebook.file_path]);
  }

  revalidatePath("/library");
}

export async function returnBookAction(loanId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("library_loans")
    .update({ returned_on: new Date().toISOString().slice(0, 10) })
    .eq("id", loanId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/library");
}
