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
