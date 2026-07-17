"use client";

import { Users, Wallet, MessageSquare, BarChart3 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SAMPLE_STUDENTS = [
  { name: "Yaw Boateng", cls: "JHS 2B", status: "Active" },
  { name: "Abena Owusu", cls: "Primary 4A", status: "Active" },
  { name: "Kofi Mensah", cls: "JHS 1A", status: "Active" },
];

const SAMPLE_PAYMENTS = [
  { student: "Yaw Boateng", category: "Tuition", amount: "GHS 450" },
  { student: "Abena Owusu", category: "Sports", amount: "GHS 60" },
  { student: "Kofi Mensah", category: "Tuition", amount: "GHS 450" },
];

export function ModulePreviews() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            A modern app for every part of school life
          </h2>
          <p className="mt-4 text-muted-foreground">
            Sample views — illustrative data, not a live account.
          </p>
        </div>

        <Tabs defaultValue="students" className="mt-12">
          <TabsList className="mx-auto flex w-fit flex-wrap">
            <TabsTrigger value="students">
              <Users className="h-4 w-4" /> Students
            </TabsTrigger>
            <TabsTrigger value="finance">
              <Wallet className="h-4 w-4" /> Finance
            </TabsTrigger>
            <TabsTrigger value="communication">
              <MessageSquare className="h-4 w-4" /> Communication
            </TabsTrigger>
            <TabsTrigger value="reports">
              <BarChart3 className="h-4 w-4" /> Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="students" className="mt-6">
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SAMPLE_STUDENTS.map((s) => (
                      <TableRow key={s.name}>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>{s.cls}</TableCell>
                        <TableCell>
                          <Badge>{s.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finance" className="mt-6">
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SAMPLE_PAYMENTS.map((p) => (
                      <TableRow key={p.student + p.category}>
                        <TableCell className="font-medium">{p.student}</TableCell>
                        <TableCell>{p.category}</TableCell>
                        <TableCell>{p.amount}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="communication" className="mt-6">
            <Card>
              <CardContent className="space-y-3 pt-6">
                <div className="rounded-lg border p-4">
                  <div className="text-sm font-medium">Mid-term exams begin Monday</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Sent to all parents and teachers
                  </div>
                </div>
                <div className="rounded-lg border p-4">
                  <div className="text-sm font-medium">School closed for Founders&apos; Day</div>
                  <div className="mt-1 text-xs text-muted-foreground">Sent to all parents</div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="mt-6">
            <Card>
              <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
                <div className="rounded-lg bg-primary/5 p-4 text-center">
                  <div className="text-2xl font-semibold text-primary">96%</div>
                  <div className="text-xs text-muted-foreground">Attendance rate</div>
                </div>
                <div className="rounded-lg bg-secondary/5 p-4 text-center">
                  <div className="text-2xl font-semibold text-secondary">GHS 82,400</div>
                  <div className="text-xs text-muted-foreground">Fees collected</div>
                </div>
                <div className="rounded-lg bg-accent/5 p-4 text-center">
                  <div className="text-2xl font-semibold text-accent">72%</div>
                  <div className="text-xs text-muted-foreground">Pass rate</div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
