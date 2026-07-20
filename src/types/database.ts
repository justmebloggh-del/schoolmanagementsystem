// Hand-written to match supabase/migrations/0001-0003.
// Once a real Supabase project is linked, regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/types/database.ts

export type Role =
  | "super_admin"
  | "school_owner"
  | "headmaster"
  | "assistant_headmaster"
  | "administrator"
  | "accountant"
  | "teacher"
  | "class_teacher"
  | "parent"
  | "student"
  | "receptionist"
  | "librarian"
  | "transport_officer"
  | "nurse"
  | "store_keeper"
  | "security";

export type SubscriptionPlan = "starter" | "professional" | "enterprise" | "custom";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";
export type StudentStatus = "active" | "graduated" | "suspended" | "withdrawn" | "transferred";
export type Gender = "male" | "female";
export type AdmissionStatus = "pending" | "approved" | "rejected" | "withdrawn";
export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type ExamType = "quiz" | "test" | "midterm" | "final" | "other";
export type PaymentMethod = "cash" | "bank_transfer" | "mobile_money" | "cheque" | "other";
export type LeaveStatus = "pending" | "approved" | "rejected";
export type StaffReportType =
  | "weekly"
  | "monthly"
  | "term"
  | "department"
  | "academic"
  | "field_trip"
  | "incident";
export type PayrollStatus = "pending" | "paid";
export type AnnouncementAudience = "all" | "staff" | "students" | "parents";
export type EventCategory = "academic" | "exam" | "holiday" | "meeting" | "sports" | "other";

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          primary_color: string | null;
          region: string | null;
          district: string | null;
          subscription_plan: SubscriptionPlan;
          subscription_status: SubscriptionStatus;
          trial_ends_at: string | null;
          join_code: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["schools"]["Row"]> & {
          name: string;
          slug: string;
        };
        Update: Partial<Database["public"]["Tables"]["schools"]["Row"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          school_id: string | null;
          role: Role;
          full_name: string;
          avatar_url: string | null;
          phone: string | null;
          email: string | null;
          job_title: string | null;
          department: string | null;
          employment_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          id: string;
          role: Role;
          full_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          school_id: string | null;
          actor_id: string | null;
          action: string;
          table_name: string;
          record_id: string | null;
          changes: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]> & {
          action: string;
          table_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]>;
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          level: string | null;
          stream: string | null;
          class_teacher_id: string | null;
          capacity: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["classes"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["classes"]["Row"]>;
        Relationships: [];
      };
      guardians: {
        Row: {
          id: string;
          school_id: string;
          full_name: string;
          relationship: string | null;
          phone: string | null;
          email: string | null;
          occupation: string | null;
          address: string | null;
          ghana_card_number: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["guardians"]["Row"]> & {
          full_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["guardians"]["Row"]>;
        Relationships: [];
      };
      students: {
        Row: {
          id: string;
          school_id: string;
          student_code: string;
          first_name: string;
          last_name: string;
          gender: Gender | null;
          date_of_birth: string | null;
          class_id: string | null;
          status: StudentStatus;
          admission_date: string;
          address: string | null;
          photo_url: string | null;
          user_id: string | null;
          profile_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["students"]["Row"]> & {
          student_code: string;
          first_name: string;
          last_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["students"]["Row"]>;
        Relationships: [];
      };
      student_guardians: {
        Row: {
          student_id: string;
          guardian_id: string;
          is_primary: boolean;
        };
        Insert: Database["public"]["Tables"]["student_guardians"]["Row"];
        Update: Partial<Database["public"]["Tables"]["student_guardians"]["Row"]>;
        Relationships: [];
      };
      demo_requests: {
        Row: {
          id: string;
          school_name: string;
          contact_name: string;
          email: string;
          phone: string | null;
          message: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["demo_requests"]["Row"]> & {
          school_name: string;
          contact_name: string;
          email: string;
        };
        Update: Partial<Database["public"]["Tables"]["demo_requests"]["Row"]>;
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          code: string | null;
          teacher_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["subjects"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["subjects"]["Row"]>;
        Relationships: [];
      };
      admissions: {
        Row: {
          id: string;
          school_id: string;
          first_name: string;
          last_name: string;
          gender: Gender | null;
          date_of_birth: string | null;
          applying_for_level: string | null;
          address: string | null;
          guardian_name: string | null;
          guardian_relationship: string | null;
          guardian_phone: string | null;
          guardian_email: string | null;
          notes: string | null;
          status: AdmissionStatus;
          submitted_at: string;
          reviewed_by: string | null;
          reviewed_at: string | null;
          rejection_reason: string | null;
          resulting_student_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["admissions"]["Row"]> & {
          first_name: string;
          last_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["admissions"]["Row"]>;
        Relationships: [];
      };
      attendance_records: {
        Row: {
          id: string;
          school_id: string;
          class_id: string;
          student_id: string;
          date: string;
          status: AttendanceStatus;
          notes: string | null;
          marked_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["attendance_records"]["Row"]> & {
          class_id: string;
          student_id: string;
          date: string;
        };
        Update: Partial<Database["public"]["Tables"]["attendance_records"]["Row"]>;
        Relationships: [];
      };
      exams: {
        Row: {
          id: string;
          school_id: string;
          class_id: string;
          name: string;
          exam_type: ExamType;
          term: string | null;
          exam_date: string | null;
          attachment_path: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["exams"]["Row"]> & {
          class_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["exams"]["Row"]>;
        Relationships: [];
      };
      exam_results: {
        Row: {
          id: string;
          school_id: string;
          exam_id: string;
          student_id: string;
          subject_id: string;
          score: number;
          max_score: number;
          remarks: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["exam_results"]["Row"]> & {
          exam_id: string;
          student_id: string;
          subject_id: string;
          score: number;
        };
        Update: Partial<Database["public"]["Tables"]["exam_results"]["Row"]>;
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          school_id: string;
          class_id: string;
          subject_id: string | null;
          title: string;
          description: string | null;
          due_date: string | null;
          attachment_path: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["assignments"]["Row"]> & {
          class_id: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["assignments"]["Row"]>;
        Relationships: [];
      };
      fee_structures: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          amount: number;
          term: string | null;
          class_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["fee_structures"]["Row"]> & {
          name: string;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["fee_structures"]["Row"]>;
        Relationships: [];
      };
      fee_payments: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          fee_structure_id: string | null;
          amount: number;
          method: PaymentMethod;
          reference: string | null;
          notes: string | null;
          paid_on: string;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["fee_payments"]["Row"]> & {
          student_id: string;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["fee_payments"]["Row"]>;
        Relationships: [];
      };
      payroll_records: {
        Row: {
          id: string;
          school_id: string;
          profile_id: string;
          period: string;
          base_salary: number;
          allowances: number;
          deductions: number;
          status: PayrollStatus;
          paid_on: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["payroll_records"]["Row"]> & {
          profile_id: string;
          period: string;
          base_salary: number;
        };
        Update: Partial<Database["public"]["Tables"]["payroll_records"]["Row"]>;
        Relationships: [];
      };
      library_books: {
        Row: {
          id: string;
          school_id: string;
          title: string;
          author: string | null;
          isbn: string | null;
          copies_total: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["library_books"]["Row"]> & {
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["library_books"]["Row"]>;
        Relationships: [];
      };
      library_ebooks: {
        Row: {
          id: string;
          school_id: string;
          title: string;
          author: string | null;
          file_path: string;
          file_size: number | null;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["library_ebooks"]["Row"]> & {
          title: string;
          file_path: string;
        };
        Update: Partial<Database["public"]["Tables"]["library_ebooks"]["Row"]>;
        Relationships: [];
      };
      library_loans: {
        Row: {
          id: string;
          school_id: string;
          book_id: string;
          student_id: string;
          borrowed_on: string;
          due_on: string | null;
          returned_on: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["library_loans"]["Row"]> & {
          book_id: string;
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["library_loans"]["Row"]>;
        Relationships: [];
      };
      transport_routes: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          description: string | null;
          fare: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["transport_routes"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["transport_routes"]["Row"]>;
        Relationships: [];
      };
      transport_vehicles: {
        Row: {
          id: string;
          school_id: string;
          route_id: string | null;
          plate_number: string;
          capacity: number | null;
          driver_name: string | null;
          driver_phone: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["transport_vehicles"]["Row"]> & {
          plate_number: string;
        };
        Update: Partial<Database["public"]["Tables"]["transport_vehicles"]["Row"]>;
        Relationships: [];
      };
      inventory_items: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          category: string | null;
          quantity: number;
          unit: string | null;
          location: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["inventory_items"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["inventory_items"]["Row"]>;
        Relationships: [];
      };
      hostels: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          capacity: number | null;
          warden_name: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["hostels"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["hostels"]["Row"]>;
        Relationships: [];
      };
      hostel_allocations: {
        Row: {
          id: string;
          school_id: string;
          hostel_id: string;
          student_id: string;
          room: string | null;
          allocated_on: string;
          released_on: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["hostel_allocations"]["Row"]> & {
          hostel_id: string;
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["hostel_allocations"]["Row"]>;
        Relationships: [];
      };
      health_visits: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          visit_date: string;
          complaint: string;
          treatment: string | null;
          notes: string | null;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["health_visits"]["Row"]> & {
          student_id: string;
          complaint: string;
        };
        Update: Partial<Database["public"]["Tables"]["health_visits"]["Row"]>;
        Relationships: [];
      };
      announcements: {
        Row: {
          id: string;
          school_id: string;
          title: string;
          body: string;
          audience: AnnouncementAudience;
          published_at: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["announcements"]["Row"]> & {
          title: string;
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["announcements"]["Row"]>;
        Relationships: [];
      };
      assignment_submissions: {
        Row: {
          id: string;
          school_id: string;
          assignment_id: string;
          student_id: string;
          content: string | null;
          file_path: string | null;
          submitted_at: string;
          grade: number | null;
          max_grade: number | null;
          feedback: string | null;
          graded_by: string | null;
          graded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["assignment_submissions"]["Row"]> & {
          assignment_id: string;
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["assignment_submissions"]["Row"]>;
        Relationships: [];
      };
      class_materials: {
        Row: {
          id: string;
          school_id: string;
          class_id: string | null;
          subject_id: string | null;
          title: string;
          file_path: string;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["class_materials"]["Row"]> & {
          title: string;
          file_path: string;
        };
        Update: Partial<Database["public"]["Tables"]["class_materials"]["Row"]>;
        Relationships: [];
      };
      leave_requests: {
        Row: {
          id: string;
          school_id: string;
          requester_id: string;
          start_date: string;
          end_date: string;
          reason: string;
          status: LeaveStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]> & {
          requester_id: string;
          start_date: string;
          end_date: string;
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]>;
        Relationships: [];
      };
      staff_reports: {
        Row: {
          id: string;
          school_id: string;
          author_id: string;
          report_type: StaffReportType;
          title: string;
          body: string;
          attachment_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff_reports"]["Row"]> & {
          author_id: string;
          title: string;
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_reports"]["Row"]>;
        Relationships: [];
      };
      school_events: {
        Row: {
          id: string;
          school_id: string;
          title: string;
          description: string | null;
          category: EventCategory;
          starts_on: string;
          ends_on: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["school_events"]["Row"]> & {
          title: string;
          starts_on: string;
        };
        Update: Partial<Database["public"]["Tables"]["school_events"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_public_school: {
        Args: { p_slug: string };
        Returns: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          primary_color: string | null;
        }[];
      };
      approve_admission: {
        Args: {
          p_admission_id: string;
          p_class_id?: string | null;
          p_auto_match?: boolean;
        };
        Returns: string;
      };
      reject_admission: {
        Args: { p_admission_id: string; p_reason?: string | null };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
