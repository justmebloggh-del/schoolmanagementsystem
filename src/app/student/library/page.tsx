import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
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
import { ViewEbookButton } from "@/app/(dashboard)/library/ebook-buttons";
import { getCurrentStudent } from "@/features/portal/queries";

export default async function StudentLibraryPage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const [{ data: loans }, { data: books }, { data: ebooks }] = await Promise.all([
    supabase
      .from("library_loans")
      .select("id, borrowed_on, due_on, returned_on, book:book_id(title, author)")
      .eq("student_id", student.id)
      .order("borrowed_on", { ascending: false })
      .returns<
        {
          id: string;
          borrowed_on: string;
          due_on: string | null;
          returned_on: string | null;
          book: { title: string; author: string | null } | null;
        }[]
      >(),
    supabase
      .from("library_books")
      .select("id, title, author, isbn")
      .is("deleted_at", null)
      .order("title")
      .returns<{ id: string; title: string; author: string | null; isbn: string | null }[]>(),
    supabase
      .from("library_ebooks")
      .select("id, title, author, file_path")
      .is("deleted_at", null)
      .order("title")
      .returns<{ id: string; title: string; author: string | null; file_path: string }[]>(),
  ]);

  const activeLoans = (loans ?? []).filter((l) => !l.returned_on);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library"
        description="Your loans, the catalog, and digital books. Borrowing happens at the library desk."
      />

      <Card>
        <CardHeader>
          <CardTitle>My loans ({activeLoans.length} active)</CardTitle>
        </CardHeader>
        <CardContent>
          {loans && loans.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book</TableHead>
                  <TableHead>Borrowed</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loans.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.book?.title ?? "—"}</TableCell>
                    <TableCell>{l.borrowed_on}</TableCell>
                    <TableCell>{l.due_on ?? "—"}</TableCell>
                    <TableCell>
                      {l.returned_on ? (
                        <Badge variant="outline">Returned</Badge>
                      ) : (
                        <Badge>On loan</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              You have not borrowed any books yet.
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
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {ebooks.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.title}</TableCell>
                    <TableCell>{e.author ?? "—"}</TableCell>
                    <TableCell>
                      <ViewEbookButton filePath={e.file_path} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No digital books shared yet.
            </p>
          )}
        </CardContent>
      </Card>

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
                </TableRow>
              </TableHeader>
              <TableBody>
                {books.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.title}</TableCell>
                    <TableCell>{b.author ?? "—"}</TableCell>
                    <TableCell>{b.isbn ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              The catalog is empty.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
