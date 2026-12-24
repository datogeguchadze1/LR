export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      app_config: {
        Row: {
          key: string;
          student_visible: boolean;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          student_visible?: boolean;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          key?: string;
          student_visible?: boolean;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: {
          created_at: string;
          id: string;
          lesson_id: string | null;
          target_type: string;
          title: string;
          url: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lesson_id?: string | null;
          target_type: string;
          title: string;
          url?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          lesson_id?: string | null;
          target_type?: string;
          title?: string;
          url?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookmarks_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmarks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_drafts: {
        Row: {
          data: NonNullable<Json>;
          entity_id: string;
          entity_type: string;
          locale: Database["public"]["Enums"]["locale"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          data: NonNullable<Json>;
          entity_id: string;
          entity_type: string;
          locale: Database["public"]["Enums"]["locale"];
          updated_at?: string;
        };
        Update: {
          data?: NonNullable<Json>;
          entity_id?: string;
          entity_type?: string;
          locale?: Database["public"]["Enums"]["locale"];
          updated_at?: string;
        };
        Relationships: [];
      };
      content_versions: {
        Row: {
          created_at: string;
          entity_id: string;
          entity_type: string;
          id: string;
          locale: Database["public"]["Enums"]["locale"];
          note: string;
          snapshot: NonNullable<Json>;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          entity_id: string;
          entity_type: string;
          id?: string;
          locale: Database["public"]["Enums"]["locale"];
          note?: string;
          snapshot: NonNullable<Json>;
          version: number;
        };
        Update: {
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          id?: string;
          locale?: Database["public"]["Enums"]["locale"];
          note?: string;
          snapshot?: NonNullable<Json>;
          version?: number;
        };
        Relationships: [];
      };
      direction_prerequisites: {
        Row: {
          direction_id: string;
          prerequisite_id: string;
        };
        ComputedFields: never;
        Insert: {
          direction_id: string;
          prerequisite_id: string;
        };
        Update: {
          direction_id?: string;
          prerequisite_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "direction_prerequisites_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "direction_prerequisites_prerequisite_id_fkey";
            columns: ["prerequisite_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
        ];
      };
      direction_translations: {
        Row: {
          direction_id: string;
          locale: Database["public"]["Enums"]["locale"];
          summary: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          direction_id: string;
          locale: Database["public"]["Enums"]["locale"];
          summary?: string;
          title: string;
        };
        Update: {
          direction_id?: string;
          locale?: Database["public"]["Enums"]["locale"];
          summary?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "direction_translations_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
        ];
      };
      directions: {
        Row: {
          created_at: string;
          icon: string;
          id: string;
          kind: Database["public"]["Enums"]["track_kind"];
          position: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          icon?: string;
          id?: string;
          kind: Database["public"]["Enums"]["track_kind"];
          position?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          icon?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["track_kind"];
          position?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      exam_attempts: {
        Row: {
          answers: Json | null;
          exam_id: string;
          id: string;
          option_orders: NonNullable<Json>;
          passed: boolean | null;
          question_ids: string[];
          results: Json | null;
          score: number | null;
          started_at: string;
          submitted_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: Json | null;
          exam_id: string;
          id?: string;
          option_orders?: NonNullable<Json>;
          passed?: boolean | null;
          question_ids?: string[];
          results?: Json | null;
          score?: number | null;
          started_at?: string;
          submitted_at?: string | null;
          user_id: string;
        };
        Update: {
          answers?: Json | null;
          exam_id?: string;
          id?: string;
          option_orders?: NonNullable<Json>;
          passed?: boolean | null;
          question_ids?: string[];
          results?: Json | null;
          score?: number | null;
          started_at?: string;
          submitted_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exam_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_banks: {
        Row: {
          bank_id: string;
          exam_id: string;
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          exam_id: string;
        };
        Update: {
          bank_id?: string;
          exam_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_banks_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "question_banks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exam_banks_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_tasks: {
        Row: {
          exam_id: string;
          exercise_id: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          exam_id: string;
          exercise_id: string;
          position?: number;
        };
        Update: {
          exam_id?: string;
          exercise_id?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "exam_tasks_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exam_tasks_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_translations: {
        Row: {
          description: string;
          exam_id: string;
          locale: Database["public"]["Enums"]["locale"];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string;
          exam_id: string;
          locale: Database["public"]["Enums"]["locale"];
          title: string;
        };
        Update: {
          description?: string;
          exam_id?: string;
          locale?: Database["public"]["Enums"]["locale"];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_translations_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      exams: {
        Row: {
          created_at: string;
          direction_id: string | null;
          id: string;
          kind: Database["public"]["Enums"]["exam_kind"];
          module_id: string | null;
          pass_threshold: number;
          question_count: number;
          shuffle_answers: boolean;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          topic_id: string | null;
          updated_at: string;
          xp_reward: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction_id?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["exam_kind"];
          module_id?: string | null;
          pass_threshold?: number;
          question_count?: number;
          shuffle_answers?: boolean;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          topic_id?: string | null;
          updated_at?: string;
          xp_reward?: number | null;
        };
        Update: {
          created_at?: string;
          direction_id?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["exam_kind"];
          module_id?: string | null;
          pass_threshold?: number;
          question_count?: number;
          shuffle_answers?: boolean;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          topic_id?: string | null;
          updated_at?: string;
          xp_reward?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "exams_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_answer_keys: {
        Row: {
          answer: NonNullable<Json>;
          exercise_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer: NonNullable<Json>;
          exercise_id: string;
        };
        Update: {
          answer?: NonNullable<Json>;
          exercise_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_answer_keys_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: true;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_progress: {
        Row: {
          attempts: number;
          exercise_id: string;
          last_result: Json | null;
          passed_at: string | null;
          solution_revealed: boolean;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          exercise_id: string;
          last_result?: Json | null;
          passed_at?: string | null;
          solution_revealed?: boolean;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          attempts?: number;
          exercise_id?: string;
          last_result?: Json | null;
          passed_at?: string | null;
          solution_revealed?: boolean;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_progress_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exercise_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_solutions: {
        Row: {
          exercise_id: string;
          explanation: NonNullable<Json>;
          locale: Database["public"]["Enums"]["locale"];
          solution_code: string;
        };
        ComputedFields: never;
        Insert: {
          exercise_id: string;
          explanation?: NonNullable<Json>;
          locale: Database["public"]["Enums"]["locale"];
          solution_code?: string;
        };
        Update: {
          exercise_id?: string;
          explanation?: NonNullable<Json>;
          locale?: Database["public"]["Enums"]["locale"];
          solution_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_solutions_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_tests: {
        Row: {
          code: string;
          exercise_id: string;
          id: string;
          key: string | null;
          kind: string;
          mandatory: boolean;
          name: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          exercise_id: string;
          id?: string;
          key?: string | null;
          kind?: string;
          mandatory?: boolean;
          name: string;
          position?: number;
        };
        Update: {
          code?: string;
          exercise_id?: string;
          id?: string;
          key?: string | null;
          kind?: string;
          mandatory?: boolean;
          name?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_tests_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_translations: {
        Row: {
          exercise_id: string;
          hints: string[];
          locale: Database["public"]["Enums"]["locale"];
          objective: string;
          options: NonNullable<Json>;
          prompt: NonNullable<Json>;
          requirements: string[];
          starter_code: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          exercise_id: string;
          hints?: string[];
          locale: Database["public"]["Enums"]["locale"];
          objective?: string;
          options?: NonNullable<Json>;
          prompt?: NonNullable<Json>;
          requirements?: string[];
          starter_code?: string;
          title: string;
        };
        Update: {
          exercise_id?: string;
          hints?: string[];
          locale?: Database["public"]["Enums"]["locale"];
          objective?: string;
          options?: NonNullable<Json>;
          prompt?: NonNullable<Json>;
          requirements?: string[];
          starter_code?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_translations_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      exercises: {
        Row: {
          created_at: string;
          difficulty: Database["public"]["Enums"]["difficulty"];
          id: string;
          lesson_id: string | null;
          position: number;
          runtime: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          type: Database["public"]["Enums"]["exercise_type"];
          updated_at: string;
          xp_reward: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          id?: string;
          lesson_id?: string | null;
          position?: number;
          runtime?: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          type: Database["public"]["Enums"]["exercise_type"];
          updated_at?: string;
          xp_reward?: number | null;
        };
        Update: {
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          id?: string;
          lesson_id?: string | null;
          position?: number;
          runtime?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          type?: Database["public"]["Enums"]["exercise_type"];
          updated_at?: string;
          xp_reward?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "exercises_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_project_progress: {
        Row: {
          code: string | null;
          last_result: Json | null;
          passed_at: string | null;
          project_id: string;
          solution_revealed: boolean;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code?: string | null;
          last_result?: Json | null;
          passed_at?: string | null;
          project_id: string;
          solution_revealed?: boolean;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          code?: string | null;
          last_result?: Json | null;
          passed_at?: string | null;
          project_id?: string;
          solution_revealed?: boolean;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_project_progress_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "learning_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "learning_project_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_project_solutions: {
        Row: {
          code: string;
          project_id: string;
          step: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          project_id: string;
          step: number;
        };
        Update: {
          code?: string;
          project_id?: string;
          step?: number;
        };
        Relationships: [
          {
            foreignKeyName: "learning_project_solutions_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "learning_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_project_tests: {
        Row: {
          code: string;
          id: string;
          key: string | null;
          kind: string;
          mandatory: boolean;
          name: string;
          position: number;
          project_id: string;
          step: number;
          target: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          key?: string | null;
          kind?: string;
          mandatory?: boolean;
          name: string;
          position?: number;
          project_id: string;
          step?: number;
          target?: string;
        };
        Update: {
          code?: string;
          id?: string;
          key?: string | null;
          kind?: string;
          mandatory?: boolean;
          name?: string;
          position?: number;
          project_id?: string;
          step?: number;
          target?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_project_tests_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "learning_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_project_translations: {
        Row: {
          brief: NonNullable<Json>;
          constraints: string[];
          evaluation_criteria: string[];
          locale: Database["public"]["Enums"]["locale"];
          project_id: string;
          requirements: string[];
          steps: NonNullable<Json>;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          brief?: NonNullable<Json>;
          constraints?: string[];
          evaluation_criteria?: string[];
          locale: Database["public"]["Enums"]["locale"];
          project_id: string;
          requirements?: string[];
          steps?: NonNullable<Json>;
          title: string;
        };
        Update: {
          brief?: NonNullable<Json>;
          constraints?: string[];
          evaluation_criteria?: string[];
          locale?: Database["public"]["Enums"]["locale"];
          project_id?: string;
          requirements?: string[];
          steps?: NonNullable<Json>;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_project_translations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "learning_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_projects: {
        Row: {
          created_at: string;
          difficulty: Database["public"]["Enums"]["difficulty"];
          direction_id: string | null;
          estimated_minutes: number;
          id: string;
          kind: Database["public"]["Enums"]["project_kind"];
          module_id: string | null;
          position: number;
          runtime: string;
          slug: string;
          starter_files: NonNullable<Json>;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          xp_reward: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          direction_id?: string | null;
          estimated_minutes?: number;
          id?: string;
          kind: Database["public"]["Enums"]["project_kind"];
          module_id?: string | null;
          position?: number;
          runtime?: string;
          slug: string;
          starter_files?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          xp_reward?: number | null;
        };
        Update: {
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          direction_id?: string | null;
          estimated_minutes?: number;
          id?: string;
          kind?: Database["public"]["Enums"]["project_kind"];
          module_id?: string | null;
          position?: number;
          runtime?: string;
          slug?: string;
          starter_files?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          xp_reward?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "learning_projects_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "learning_projects_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_prerequisites: {
        Row: {
          lesson_id: string;
          prerequisite_id: string;
        };
        ComputedFields: never;
        Insert: {
          lesson_id: string;
          prerequisite_id: string;
        };
        Update: {
          lesson_id?: string;
          prerequisite_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_prerequisites_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_prerequisites_prerequisite_id_fkey";
            columns: ["prerequisite_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_progress: {
        Row: {
          completed_at: string | null;
          knowledge_check_passed_at: string | null;
          last_visited_at: string;
          lesson_id: string;
          read_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          knowledge_check_passed_at?: string | null;
          last_visited_at?: string;
          lesson_id: string;
          read_at?: string | null;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          knowledge_check_passed_at?: string | null;
          last_visited_at?: string;
          lesson_id?: string;
          read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_references: {
        Row: {
          id: string;
          lesson_id: string;
          position: number;
          source: string;
          title: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          lesson_id: string;
          position?: number;
          source: string;
          title: string;
          url: string;
        };
        Update: {
          id?: string;
          lesson_id?: string;
          position?: number;
          source?: string;
          title?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_references_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_related: {
        Row: {
          lesson_id: string;
          related_id: string;
        };
        ComputedFields: never;
        Insert: {
          lesson_id: string;
          related_id: string;
        };
        Update: {
          lesson_id?: string;
          related_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_related_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_related_related_id_fkey";
            columns: ["related_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_translations: {
        Row: {
          body: NonNullable<Json>;
          body_text: string;
          lesson_id: string;
          locale: Database["public"]["Enums"]["locale"];
          objectives: string[];
          search: unknown;
          status: Database["public"]["Enums"]["content_status"];
          summary: string;
          title: string;
          updated_at: string;
          version_info: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          body?: NonNullable<Json>;
          body_text?: string;
          lesson_id: string;
          locale: Database["public"]["Enums"]["locale"];
          objectives?: string[];
          search?: never;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          title: string;
          updated_at?: string;
          version_info?: NonNullable<Json>;
        };
        Update: {
          body?: NonNullable<Json>;
          body_text?: string;
          lesson_id?: string;
          locale?: Database["public"]["Enums"]["locale"];
          objectives?: string[];
          search?: never;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          title?: string;
          updated_at?: string;
          version_info?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_translations_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          completion_rule: NonNullable<Json>;
          content_version: number;
          created_at: string;
          difficulty: Database["public"]["Enums"]["difficulty"];
          estimated_minutes: number;
          id: string;
          position: number;
          published_at: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          topic_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          completion_rule?: NonNullable<Json>;
          content_version?: number;
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          estimated_minutes?: number;
          id?: string;
          position?: number;
          published_at?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          topic_id: string;
          updated_at?: string;
        };
        Update: {
          completion_rule?: NonNullable<Json>;
          content_version?: number;
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          estimated_minutes?: number;
          id?: string;
          position?: number;
          published_at?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          topic_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      module_translations: {
        Row: {
          locale: Database["public"]["Enums"]["locale"];
          module_id: string;
          summary: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          locale: Database["public"]["Enums"]["locale"];
          module_id: string;
          summary?: string;
          title: string;
        };
        Update: {
          locale?: Database["public"]["Enums"]["locale"];
          module_id?: string;
          summary?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "module_translations_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
        ];
      };
      modules: {
        Row: {
          created_at: string;
          direction_id: string;
          id: string;
          position: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction_id: string;
          id?: string;
          position?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          direction_id?: string;
          id?: string;
          position?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "modules_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
        ];
      };
      note_folders: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "note_folders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      note_tag_links: {
        Row: {
          note_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          note_id: string;
          tag_id: string;
        };
        Update: {
          note_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "note_tag_links_note_id_fkey";
            columns: ["note_id"];
            isOneToOne: false;
            referencedRelation: "notes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "note_tag_links_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "note_tags";
            referencedColumns: ["id"];
          },
        ];
      };
      note_tags: {
        Row: {
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "note_tags_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notes: {
        Row: {
          body: NonNullable<Json>;
          body_text: string;
          created_at: string;
          folder_id: string | null;
          id: string;
          lesson_id: string | null;
          search: unknown;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: NonNullable<Json>;
          body_text?: string;
          created_at?: string;
          folder_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          search?: never;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          body?: NonNullable<Json>;
          body_text?: string;
          created_at?: string;
          folder_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          search?: never;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notes_folder_id_fkey";
            columns: ["folder_id"];
            isOneToOne: false;
            referencedRelation: "note_folders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notes_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          status: Database["public"]["Enums"]["account_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          display_name: string;
          email: string;
          id: string;
          role?: Database["public"]["Enums"]["app_role"];
          status?: Database["public"]["Enums"]["account_status"];
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          display_name?: string;
          email?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          status?: Database["public"]["Enums"]["account_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      project_files: {
        Row: {
          path: string;
          project_id: string;
          sha256: string;
          size_bytes: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          path: string;
          project_id: string;
          sha256: string;
          size_bytes: number;
          updated_at?: string;
        };
        Update: {
          path?: string;
          project_id?: string;
          sha256?: string;
          size_bytes?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          created_at: string;
          file_count: number;
          folders: string[];
          id: string;
          kind: string;
          learning_project_id: string | null;
          name: string;
          total_bytes: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_count?: number;
          folders?: string[];
          id?: string;
          kind: string;
          learning_project_id?: string | null;
          name: string;
          total_bytes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          file_count?: number;
          folders?: string[];
          id?: string;
          kind?: string;
          learning_project_id?: string | null;
          name?: string;
          total_bytes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_learning_project_id_fkey";
            columns: ["learning_project_id"];
            isOneToOne: false;
            referencedRelation: "learning_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      question_answer_keys: {
        Row: {
          correct: NonNullable<Json>;
          explanation: NonNullable<Json>;
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          correct: NonNullable<Json>;
          explanation?: NonNullable<Json>;
          question_id: string;
        };
        Update: {
          correct?: NonNullable<Json>;
          explanation?: NonNullable<Json>;
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_answer_keys_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      question_banks: {
        Row: {
          created_at: string;
          direction_id: string | null;
          id: string;
          lesson_id: string | null;
          module_id: string | null;
          slug: string;
          title: string;
          topic_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          module_id?: string | null;
          slug: string;
          title: string;
          topic_id?: string | null;
        };
        Update: {
          created_at?: string;
          direction_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          module_id?: string | null;
          slug?: string;
          title?: string;
          topic_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "question_banks_direction_id_fkey";
            columns: ["direction_id"];
            isOneToOne: false;
            referencedRelation: "directions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_banks_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_banks_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_banks_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      question_translations: {
        Row: {
          code: string | null;
          locale: Database["public"]["Enums"]["locale"];
          options: NonNullable<Json>;
          prompt: string;
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          code?: string | null;
          locale: Database["public"]["Enums"]["locale"];
          options?: NonNullable<Json>;
          prompt: string;
          question_id: string;
        };
        Update: {
          code?: string | null;
          locale?: Database["public"]["Enums"]["locale"];
          options?: NonNullable<Json>;
          prompt?: string;
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_translations_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          bank_id: string;
          created_at: string;
          difficulty: Database["public"]["Enums"]["difficulty"];
          id: string;
          key: string | null;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
          type: Database["public"]["Enums"]["question_type"];
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          id?: string;
          key?: string | null;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
          type: Database["public"]["Enums"]["question_type"];
        };
        Update: {
          bank_id?: string;
          created_at?: string;
          difficulty?: Database["public"]["Enums"]["difficulty"];
          id?: string;
          key?: string | null;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
          type?: Database["public"]["Enums"]["question_type"];
        };
        Relationships: [
          {
            foreignKeyName: "questions_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "question_banks";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_translations: {
        Row: {
          locale: Database["public"]["Enums"]["locale"];
          summary: string;
          title: string;
          topic_id: string;
        };
        ComputedFields: never;
        Insert: {
          locale: Database["public"]["Enums"]["locale"];
          summary?: string;
          title: string;
          topic_id: string;
        };
        Update: {
          locale?: Database["public"]["Enums"]["locale"];
          summary?: string;
          title?: string;
          topic_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topic_translations_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      topics: {
        Row: {
          created_at: string;
          id: string;
          module_id: string;
          position: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          module_id: string;
          position?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          module_id?: string;
          position?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topics_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
        ];
      };
      user_settings: {
        Row: {
          learning_prefs: NonNullable<Json>;
          locale: Database["public"]["Enums"]["locale"];
          theme: Database["public"]["Enums"]["theme_preference"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          learning_prefs?: NonNullable<Json>;
          locale?: Database["public"]["Enums"]["locale"];
          theme?: Database["public"]["Enums"]["theme_preference"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          learning_prefs?: NonNullable<Json>;
          locale?: Database["public"]["Enums"]["locale"];
          theme?: Database["public"]["Enums"]["theme_preference"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      xp_transactions: {
        Row: {
          amount: number;
          created_at: string;
          id: number;
          reason: string;
          source: Database["public"]["Enums"]["xp_source"];
          source_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: never;
          reason?: string;
          source: Database["public"]["Enums"]["xp_source"];
          source_id: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: never;
          reason?: string;
          source?: Database["public"]["Enums"]["xp_source"];
          source_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "xp_transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_student_stats: {
        Args: { p_search?: string };
        Returns: {
          created_at: string;
          display_name: string;
          email: string;
          exam_attempts: number;
          exams_passed: number;
          exercises_passed: number;
          id: string;
          last_activity_at: string;
          last_sign_in_at: string;
          lessons_completed: number;
          status: Database["public"]["Enums"]["account_status"];
          xp_total: number;
        }[];
      };
      bootstrap_admin: { Args: { target: string }; Returns: string };
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_lesson_read: { Args: { p_lesson: string }; Returns: boolean };
      public_roadmap: {
        Args: { p_locale?: Database["public"]["Enums"]["locale"] };
        Returns: {
          icon: string;
          id: string;
          kind: Database["public"]["Enums"]["track_kind"];
          lesson_count: number;
          module_count: number;
          slug: string;
          sort_order: number;
          summary: string;
          title: string;
        }[];
      };
      record_exercise_run: { Args: { p_exercise: string; p_results: Json }; Returns: Json };
      record_lesson_visit: { Args: { p_lesson: string }; Returns: undefined };
      record_project_run: { Args: { p_project: string; p_results: Json }; Returns: Json };
      reveal_project_solution: { Args: { p_project: string; p_step: number }; Returns: string };
      reveal_solution: {
        Args: { p_exercise: string; p_locale?: Database["public"]["Enums"]["locale"] };
        Returns: Json;
      };
      save_project_code: { Args: { p_code: string; p_project: string }; Returns: string };
      search_all: {
        Args: {
          p_difficulty?: Database["public"]["Enums"]["difficulty"];
          p_direction?: string;
          p_kinds?: string[];
          p_limit?: number;
          p_locale?: Database["public"]["Enums"]["locale"];
          p_query: string;
        };
        Returns: {
          difficulty: Database["public"]["Enums"]["difficulty"];
          direction_id: string;
          id: string;
          kind: string;
          rank: number;
          snippet: string;
          title: string;
          url: string;
        }[];
      };
      start_exam: { Args: { p_exam: string }; Returns: string };
      submit_exam: {
        Args: { p_answers: Json; p_attempt: string; p_locale?: Database["public"]["Enums"]["locale"] };
        Returns: Json;
      };
      submit_exercise_answer: { Args: { p_answer: Json; p_exercise: string }; Returns: Json };
      submit_knowledge_check: {
        Args: { p_answers: Json; p_lesson: string; p_locale?: Database["public"]["Enums"]["locale"] };
        Returns: Json;
      };
      submit_practical_exam: { Args: { p_exam: string; p_results: Json }; Returns: Json };
      xp_summary: { Args: { p_user?: string }; Returns: Json };
    };
    Enums: {
      account_status: "active" | "suspended";
      app_role: "admin" | "student";
      content_status: "draft" | "published" | "archived";
      difficulty: "beginner" | "intermediate" | "advanced" | "expert";
      exam_kind: "quick_quiz" | "topic" | "practical" | "final";
      exercise_type:
        | "coding"
        | "multiple_choice"
        | "fill_blanks"
        | "debugging"
        | "predict_output"
        | "refactoring"
        | "challenge"
        | "real_world";
      locale: "en" | "ka";
      project_kind: "guided" | "independent" | "capstone";
      question_type: "single_choice" | "multiple_choice" | "true_false" | "predict_output" | "fill_blanks";
      theme_preference: "system" | "light" | "dark";
      track_kind: "core" | "specialization";
      xp_source: "lesson" | "exercise" | "exercise_bonus" | "exam" | "exam_bonus" | "project";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_status: ["active", "suspended"],
      app_role: ["admin", "student"],
      content_status: ["draft", "published", "archived"],
      difficulty: ["beginner", "intermediate", "advanced", "expert"],
      exam_kind: ["quick_quiz", "topic", "practical", "final"],
      exercise_type: [
        "coding",
        "multiple_choice",
        "fill_blanks",
        "debugging",
        "predict_output",
        "refactoring",
        "challenge",
        "real_world",
      ],
      locale: ["en", "ka"],
      project_kind: ["guided", "independent", "capstone"],
      question_type: ["single_choice", "multiple_choice", "true_false", "predict_output", "fill_blanks"],
      theme_preference: ["system", "light", "dark"],
      track_kind: ["core", "specialization"],
      xp_source: ["lesson", "exercise", "exercise_bonus", "exam", "exam_bonus", "project"],
    },
  },
} as const;
