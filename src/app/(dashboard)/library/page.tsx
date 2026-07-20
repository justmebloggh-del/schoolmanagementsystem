import { BookPlus, FileUp, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { BookDialog } from "./book-dialog";
import { DeleteEbookButton, ViewEbookButton } from "./ebook-buttons";
import { LendDialog } from "./lend-dialog";
import { ReturnButton } from "./return-button";
import { UploadEbookDialog } from "./upload-ebook-dialog";

function formatBytes(bytes: number | null) {
  if (bytes == null) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function LibraryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: books }, { data: loans }, { data: students }, { data: ebooks }, { data: profile }] = await Promise.all([
    supabase
      .from("library_books")
      .select("id, title, author, isbn, copies_total")
      .is("deleted_at", null)
      .order("title")
      .returns<
        {
          id: string;
          title: string;
          author: string | null;
          isbn: string | null;
          copies_total: number;
        }[]
      >(),
    supabase
      .from("library_loans")
      .select(
        "id, book_id, borrowed_on, due_on, returned_on, book:book_id(title), student:student_id(first_name, last_name)",
      )
      .is("returned_on", null)
      .order("borrowed_on", { ascending: false })
      .returns<
        {
          id: string;
          book_id: string;
          borrowed_on: string;
          due_on: string | null;
          returned_on: string | null;
          book: { title: string } | null;
          student: { first_name: string; last_name: string } | null;
        }[]
      >(),
    supabase
      .from("students")
      .select("id, first_name, last_name, student_code")
      .eq("status", "active")
      .order("last_name")
      .returns<
        { id: string; first_name: string; last_name: string; student_code: string }[]
      >(),
    supabase
      .from("library_ebooks")
      .select("id, title, author, file_path, file_size, created_at")
      .is("deleted_at", null)
      .order("title")
      .returns<
        {
          id: string;
          title: string;
          author: string | null;
          file_path: string;
          file_size: number | null;
          created_at: string;
        }[]
      >(),
    supabase
      .from("profiles")
      .select("school_id")
      .eq("id", user?.id ?? "")
      .single<{ school_id: string | null }>(),
  ]);

  const loansByBook = new Map<string, number>();
  for (const loan of loans ?? []) {
    loansByBook.set(loan.book_id, (loansByBook.get(loan.book_id) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Library"
        description="Book catalog and active loans."
        actions={
          <div className="flex gap-2">
            {profile?.school_id ? (
              <UploadEbookDialog
                schoolId={profile.school_id}
                trigger={
                  <Button variant="outline">
                    <FileUp className="h-4 w-4" /> Upload Soft Book
                  </Button>
                }
              />
            ) : null}
            <BookDialog
              trigger={
                <Button variant="outline">
                  <Plus className="h-4 w-4" /> Add Book
                </Button>
              }
            />
            <LendDialog
              books={books ?? []}
              students={students ?? []}
              trigger={
                <Button>
                  <BookPlus className="h-4 w-4" /> Lend Book
                </Button>
              }
            />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Catalog</CardTitle>
        </CardHeader>
        <CardContent>
          {books && books.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>ISBN</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {books.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.title}</TableCell>
                    <TableCell>{b.author ?? "—"}</TableCell>
                    <TableCell>{b.isbn ?? "—"}</TableCell>
                    <TableCell>
                      {b.copies_total - (loansByBook.get(b.id) ?? 0)} of {b.copies_total}
                    </TableCell>
                    <TableCell>
                      <BookDialog
                        bookId={b.id}
                        defaultValues={{
                          title: b.title,
                          author: b.author,
                          isbn: b.isbn,
                          copiesTotal: b.copies_total,
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No books in the catalog yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Soft library (PDF)</CardTitle>
        </CardHeader>
        <CardContent>
          {ebooks && ebooks.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="w-32" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {ebooks.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.title}</TableCell>
                    <TableCell>{e.author ?? "—"}</TableCell>
                    <TableCell>{formatBytes(e.file_size)}</TableCell>
                    <TableCell>{e.created_at.slice(0, 10)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        <ViewEbookButton filePath={e.file_path} />
                        <DeleteEbookButton ebookId={e.id} title={e.title} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No soft books yet. Upload a PDF to share it with your school.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active loans ({loans?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {loans && loans.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Borrowed</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loans.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.book?.title ?? "—"}</TableCell>
                    <TableCell>
                      {l.student ? `${l.student.first_name} ${l.student.last_name}` : "—"}
                    </TableCell>
                    <TableCell>{l.borrowed_on}</TableCell>
                    <TableCell>{l.due_on ?? "—"}</TableCell>
                    <TableCell>
                      <ReturnButton loanId={l.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No books currently on loan.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
