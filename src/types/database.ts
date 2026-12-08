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
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "paused";
export type StudentStatus = "active" | "graduated" | "suspended" | "withdrawn" | "transferred";
export type Gender = "male" | "female";
export type AdmissionStatus = "pending" | "approved" | "rejected" | "withdrawn";
export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type PaymentMethod = "cash" | "bank_transfer" | "mobile_money" | "cheque" | "other";
export type GradingScaleType = "kg_primary" | "jhs";
export interface GradingBand {
  min: number;
  max: number;
  grade: string;
  remark: string;
}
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

// --- Billing platform ---
export type PlanCode = "starter" | "professional" | "enterprise";
export type BillingCycle = "monthly" | "quarterly" | "biannual" | "annual";
export type BillingCurrency = "GHS" | "USD" | "GBP" | "EUR";
export type InvoiceStatus = "draft" | "open" | "paid" | "void" | "uncollectible";
export type PaymentProviderCode = "manual" | "paystack" | "flutterwave" | "hubtel";
export type BillingPaymentStatus = "pending" | "succeeded" | "failed" | "refunded";
export type BillingPaymentMethod = "card" | "mobile_money" | "bank_transfer" | "ussd" | "qr" | "manual";
export type DunningResult = "retrying" | "succeeded" | "failed" | "exhausted";
export type CouponType = "percent" | "fixed" | "free_months";
export type ReferralRewardType = "credit" | "free_month";
export type ReferralRewardStatus = "pending" | "granted";
export type NotificationCategory = "billing" | "trial" | "system";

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
          online_payments_enabled: boolean;
          paystack_subaccount_code: string | null;
          hubtel_pos_id: string | null;
          region: string | null;
          district: string | null;
          motto: string | null;
          head_kg_primary_name: string | null;
          head_kg_primary_title: string;
          head_jhs_name: string | null;
          head_jhs_title: string;
          head_kg_primary_signature_url: string | null;
          head_jhs_signature_url: string | null;
          admission_number_prefix: string;
          subscription_plan: SubscriptionPlan;
          subscription_status: SubscriptionStatus;
          trial_ends_at: string | null;
          grace_period_ends_at: string | null;
          referral_code: string;
          referred_by_school_id: string | null;
          account_credit_balance: number;
          join_code: string;
          platform_suspended_at: string | null;
          platform_suspension_reason: string | null;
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
          signature_url: string | null;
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
          sort_order: number;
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
          profile_id: string | null;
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
          stages: string[];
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
          term_id: string | null;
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
      timetable_slots: {
        Row: {
          id: string;
          school_id: string;
          class_id: string;
          day_of_week: number;
          period_number: number;
          subject_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["timetable_slots"]["Row"]> & {
          class_id: string;
          day_of_week: number;
          period_number: number;
        };
        Update: Partial<Database["public"]["Tables"]["timetable_slots"]["Row"]>;
        Relationships: [];
      };
      academic_years: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          starts_on: string | null;
          ends_on: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["academic_years"]["Row"]> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["academic_years"]["Row"]>;
        Relationships: [];
      };
      terms: {
        Row: {
          id: string;
          school_id: string;
          academic_year_id: string;
          name: string;
          term_number: number;
          starts_on: string | null;
          ends_on: string | null;
          is_current: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["terms"]["Row"]> & {
          academic_year_id: string;
          name: string;
          term_number: number;
        };
        Update: Partial<Database["public"]["Tables"]["terms"]["Row"]>;
        Relationships: [];
      };
      grading_scales: {
        Row: {
          id: string;
          school_id: string;
          scale_type: GradingScaleType;
          bands: GradingBand[];
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["grading_scales"]["Row"]> & {
          scale_type: GradingScaleType;
        };
        Update: Partial<Database["public"]["Tables"]["grading_scales"]["Row"]>;
        Relationships: [];
      };
      subject_scores: {
        Row: {
          id: string;
          school_id: string;
          term_id: string;
          class_id: string;
          student_id: string;
          subject_id: string;
          class_score_1: number | null;
          class_score_2: number | null;
          class_score_3: number | null;
          class_score_4: number | null;
          exam_score: number | null;
          class_total: number;
          class_total_flagged: boolean;
          class_score_scaled: number;
          exam_score_scaled: number;
          final_score: number;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["subject_scores"]["Row"]> & {
          term_id: string;
          class_id: string;
          student_id: string;
          subject_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["subject_scores"]["Row"]>;
        Relationships: [];
      };
      report_card_remarks: {
        Row: {
          id: string;
          school_id: string;
          term_id: string;
          student_id: string;
          conduct: string | null;
          class_teacher_remark: string | null;
          head_remark: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["report_card_remarks"]["Row"]> & {
          term_id: string;
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["report_card_remarks"]["Row"]>;
        Relationships: [];
      };
      term_attendance_totals: {
        Row: {
          id: string;
          school_id: string;
          term_id: string;
          class_id: string | null;
          total_days: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["term_attendance_totals"]["Row"]> & {
          term_id: string;
          total_days: number;
        };
        Update: Partial<Database["public"]["Tables"]["term_attendance_totals"]["Row"]>;
        Relationships: [];
      };
      student_term_attendance: {
        Row: {
          id: string;
          school_id: string;
          term_id: string;
          class_id: string;
          student_id: string;
          days_present: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["student_term_attendance"]["Row"]> & {
          term_id: string;
          class_id: string;
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["student_term_attendance"]["Row"]>;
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
          parent_notified: boolean;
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
      payment_proofs: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          fee_structure_id: string | null;
          amount: number;
          method: string;
          reference: string | null;
          proof_path: string | null;
          status: string;
          rejection_reason: string | null;
          fee_payment_id: string | null;
          submitted_by: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["payment_proofs"]["Row"]> & {
          student_id: string;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["payment_proofs"]["Row"]>;
        Relationships: [];
      };
      receipts: {
        Row: {
          id: string;
          school_id: string;
          receipt_no: number;
          fee_payment_id: string;
          issued_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["receipts"]["Row"]> & {
          receipt_no: number;
          fee_payment_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["receipts"]["Row"]>;
        Relationships: [];
      };
      incident_records: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          incident_date: string;
          kind: string;
          location: string | null;
          description: string;
          action_taken: string | null;
          status: string;
          parent_notified: boolean;
          recorded_by: string | null;
          signed_off_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["incident_records"]["Row"]> & {
          student_id: string;
          description: string;
        };
        Update: Partial<Database["public"]["Tables"]["incident_records"]["Row"]>;
        Relationships: [];
      };
      exeats: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          reason: string | null;
          departed_at: string;
          expected_return_at: string | null;
          returned_at: string | null;
          collected_by: string | null;
          recorded_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["exeats"]["Row"]> & {
          student_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["exeats"]["Row"]>;
        Relationships: [];
      };
      enrolment_checklist_items: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          label: string;
          done: boolean;
          done_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["enrolment_checklist_items"]["Row"]> & {
          student_id: string;
          label: string;
        };
        Update: Partial<Database["public"]["Tables"]["enrolment_checklist_items"]["Row"]>;
        Relationships: [];
      };
      admission_waitlist: {
        Row: {
          id: string;
          school_id: string;
          admission_id: string;
          level: string;
          position: number;
          offered_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["admission_waitlist"]["Row"]> & {
          admission_id: string;
          level: string;
          position: number;
        };
        Update: Partial<Database["public"]["Tables"]["admission_waitlist"]["Row"]>;
        Relationships: [];
      };
      staff_documents: {
        Row: {
          id: string;
          school_id: string;
          profile_id: string;
          doc_type: string;
          title: string;
          expires_on: string | null;
          file_path: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff_documents"]["Row"]> & {
          profile_id: string;
          doc_type: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_documents"]["Row"]>;
        Relationships: [];
      };
      staff_clockings: {
        Row: {
          id: string;
          school_id: string;
          profile_id: string;
          clock_in: string;
          clock_out: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff_clockings"]["Row"]> & {
          profile_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_clockings"]["Row"]>;
        Relationships: [];
      };
      online_fee_payments: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          amount: number;
          currency: string;
          provider: string;
          reference: string;
          provider_reference: string | null;
          status: string;
          payer_phone: string | null;
          payer_email: string | null;
          failure_reason: string | null;
          fee_payment_id: string | null;
          raw_payload: unknown;
          initiated_by: string | null;
          created_at: string;
          settled_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["online_fee_payments"]["Row"]> & {
          student_id: string;
          amount: number;
          provider: string;
          reference: string;
        };
        Update: Partial<Database["public"]["Tables"]["online_fee_payments"]["Row"]>;
        Relationships: [];
      };
      report_releases: {
        Row: {
          id: string;
          school_id: string;
          term_id: string;
          class_id: string;
          released_by: string | null;
          released_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["report_releases"]["Row"]> & {
          term_id: string;
          class_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["report_releases"]["Row"]>;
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
      billing_plans: {
        Row: {
          id: string;
          code: PlanCode;
          name: string;
          description: string | null;
          student_limit: number | null;
          features: string[];
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["billing_plans"]["Row"]> & {
          code: PlanCode;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["billing_plans"]["Row"]>;
        Relationships: [];
      };
      billing_plan_prices: {
        Row: {
          id: string;
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: BillingCurrency;
          amount: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["billing_plan_prices"]["Row"]> & {
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: BillingCurrency;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["billing_plan_prices"]["Row"]>;
        Relationships: [];
      };
      tax_rates: {
        Row: {
          id: string;
          country_code: string;
          name: string;
          rate_percent: number;
          is_inclusive: boolean;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["tax_rates"]["Row"]> & {
          country_code: string;
          name: string;
          rate_percent: number;
        };
        Update: Partial<Database["public"]["Tables"]["tax_rates"]["Row"]>;
        Relationships: [];
      };
      payment_providers: {
        Row: {
          code: PaymentProviderCode;
          name: string;
          is_enabled: boolean;
          supported_currencies: BillingCurrency[];
          supported_methods: BillingPaymentMethod[];
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["payment_providers"]["Row"]> & {
          code: PaymentProviderCode;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["payment_providers"]["Row"]>;
        Relationships: [];
      };
      school_billing_profiles: {
        Row: {
          school_id: string;
          billing_name: string | null;
          billing_email: string | null;
          billing_address: string | null;
          country_code: string;
          tax_id: string | null;
          is_tax_exempt: boolean;
          currency: BillingCurrency;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["school_billing_profiles"]["Row"]> & {
          school_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["school_billing_profiles"]["Row"]>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          school_id: string;
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: BillingCurrency;
          status: SubscriptionStatus;
          current_period_start: string;
          current_period_end: string | null;
          trial_ends_at: string | null;
          grace_period_ends_at: string | null;
          cancel_at_period_end: boolean;
          canceled_at: string | null;
          paused_at: string | null;
          scheduled_plan_id: string | null;
          scheduled_billing_cycle: BillingCycle | null;
          next_amount_due: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["subscriptions"]["Row"]> & {
          school_id: string;
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: BillingCurrency;
        };
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Row"]>;
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          school_id: string;
          subscription_id: string | null;
          invoice_number: string;
          status: InvoiceStatus;
          currency: BillingCurrency;
          subtotal: number;
          discount_total: number;
          tax_total: number;
          total: number;
          amount_paid: number;
          amount_due: number;
          billing_period_start: string | null;
          billing_period_end: string | null;
          due_date: string | null;
          issued_at: string;
          paid_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["invoices"]["Row"]> & {
          school_id: string;
          currency: BillingCurrency;
        };
        Update: Partial<Database["public"]["Tables"]["invoices"]["Row"]>;
        Relationships: [];
      };
      invoice_line_items: {
        Row: {
          id: string;
          invoice_id: string;
          description: string;
          quantity: number;
          unit_amount: number;
          amount: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["invoice_line_items"]["Row"]> & {
          invoice_id: string;
          description: string;
          unit_amount: number;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["invoice_line_items"]["Row"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          school_id: string;
          invoice_id: string | null;
          provider: PaymentProviderCode;
          provider_reference: string | null;
          status: BillingPaymentStatus;
          method: BillingPaymentMethod | null;
          amount: number;
          currency: BillingCurrency;
          payer_name: string | null;
          payer_email: string | null;
          payer_phone: string | null;
          failure_reason: string | null;
          raw_payload: Record<string, unknown> | null;
          created_at: string;
          verified_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["payments"]["Row"]> & {
          school_id: string;
          provider: PaymentProviderCode;
          amount: number;
          currency: BillingCurrency;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Row"]>;
        Relationships: [];
      };
      dunning_attempts: {
        Row: {
          id: string;
          invoice_id: string;
          attempt_number: number;
          attempted_at: string;
          result: DunningResult;
          next_retry_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["dunning_attempts"]["Row"]> & {
          invoice_id: string;
          attempt_number: number;
          result: DunningResult;
        };
        Update: Partial<Database["public"]["Tables"]["dunning_attempts"]["Row"]>;
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          type: CouponType;
          value: number;
          currency: BillingCurrency | null;
          applies_to_plan_id: string | null;
          max_redemptions: number | null;
          redemptions_count: number;
          valid_from: string;
          valid_until: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["coupons"]["Row"]> & {
          code: string;
          type: CouponType;
          value: number;
        };
        Update: Partial<Database["public"]["Tables"]["coupons"]["Row"]>;
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          school_id: string;
          invoice_id: string | null;
          amount_discounted: number;
          redeemed_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["coupon_redemptions"]["Row"]> & {
          coupon_id: string;
          school_id: string;
          amount_discounted: number;
        };
        Update: Partial<Database["public"]["Tables"]["coupon_redemptions"]["Row"]>;
        Relationships: [];
      };
      referral_rewards: {
        Row: {
          id: string;
          referrer_school_id: string;
          referred_school_id: string;
          reward_type: ReferralRewardType;
          reward_value: number;
          currency: BillingCurrency;
          status: ReferralRewardStatus;
          granted_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["referral_rewards"]["Row"]> & {
          referrer_school_id: string;
          referred_school_id: string;
          reward_type: ReferralRewardType;
          reward_value: number;
          currency: BillingCurrency;
        };
        Update: Partial<Database["public"]["Tables"]["referral_rewards"]["Row"]>;
        Relationships: [];
      };
      billing_events: {
        Row: {
          id: string;
          school_id: string;
          event_type: string;
          payload: Record<string, unknown>;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["billing_events"]["Row"]> & {
          school_id: string;
          event_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["billing_events"]["Row"]>;
        Relationships: [];
      };
      auth_events: {
        Row: {
          id: string;
          profile_id: string | null;
          school_id: string | null;
          email: string | null;
          event_type: string;
          ip: string | null;
          user_agent: string | null;
          metadata: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["auth_events"]["Row"]> & {
          event_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["auth_events"]["Row"]>;
        Relationships: [];
      };
      mfa_backup_codes: {
        Row: {
          id: string;
          profile_id: string;
          code_hash: string;
          used_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["mfa_backup_codes"]["Row"]> & {
          profile_id: string;
          code_hash: string;
        };
        Update: Partial<Database["public"]["Tables"]["mfa_backup_codes"]["Row"]>;
        Relationships: [];
      };
      platform_audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          table_name: string;
          record_id: string | null;
          changes: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["platform_audit_logs"]["Row"]> & {
          action: string;
          table_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["platform_audit_logs"]["Row"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          school_id: string;
          profile_id: string | null;
          category: NotificationCategory;
          title: string;
          body: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["notifications"]["Row"]> & {
          school_id: string;
          title: string;
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      confirm_payment_proof: { Args: { p_proof_id: string }; Returns: number };
      reject_payment_proof: { Args: { p_proof_id: string; p_reason: string }; Returns: undefined };
      finalize_online_fee_payment: { Args: { p_reference: string; p_amount: number; p_raw: unknown }; Returns: number };
      fail_online_fee_payment: { Args: { p_reference: string; p_reason: string; p_raw: unknown }; Returns: undefined };
      student_fee_summary: { Args: { p_student: string }; Returns: { charged: number; paid: number; balance: number }[] };
      is_guardian_of: { Args: { p_student: string }; Returns: boolean };
      add_to_waitlist: { Args: { p_admission_id: string }; Returns: number };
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
      validate_coupon: {
        Args: { p_code: string; p_plan_id: string | null };
        Returns: {
          id: string;
          code: string;
          type: CouponType;
          value: number;
          currency: BillingCurrency | null;
        }[];
      };
      list_my_sessions: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          created_at: string;
          updated_at: string | null;
          user_agent: string | null;
          ip: string | null;
          not_after: string | null;
          aal: string | null;
        }[];
      };
      revoke_my_session: {
        Args: { p_session_id: string };
        Returns: undefined;
      };
      my_backup_codes_remaining: {
        Args: Record<string, never>;
        Returns: number;
      };
      super_admin_school_metrics: {
        Args: {
          p_search?: string | null;
          p_plan?: string | null;
          p_status?: string | null;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: {
          school_id: string;
          student_count: number;
          teacher_count: number;
          storage_bytes: number;
          last_activity_at: string | null;
          total_count: number;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
