export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      article_metadata_refresh: {
        Row: {
          authored_title: boolean
          meta_description: string | null
          meta_title: string | null
          post_title: string | null
          subtitle: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          authored_title: boolean
          meta_description?: string | null
          meta_title?: string | null
          post_title?: string | null
          subtitle?: string | null
          url: string
        }
        Update: {
          authored_title?: boolean
          meta_description?: string | null
          meta_title?: string | null
          post_title?: string | null
          subtitle?: string | null
          url?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          content: string
          created_at: string
          fts: unknown
          id: string
          images: string[] | null
          meta_description: string | null
          meta_title: string | null
          published_date: string | null
          subtitle: string | null
          title: string
          topics: string[] | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          fts?: unknown
          id?: string
          images?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          published_date?: string | null
          subtitle?: string | null
          title: string
          topics?: string[] | null
          updated_at?: string
          url: string
        }
        Update: {
          content?: string
          created_at?: string
          fts?: unknown
          id?: string
          images?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          published_date?: string | null
          subtitle?: string | null
          title?: string
          topics?: string[] | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      issue_sections: {
        Row: {
          content: string
          embedding: string | null
          fts: unknown
          heading: string
          id: string
          issue_context: string
          issue_id: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          embedding?: string | null
          fts?: never
          heading: string
          id?: string
          issue_context?: string
          issue_id: string
          seq: number
        }
        Update: {
          content?: string
          embedding?: string | null
          fts?: never
          heading?: string
          id?: string
          issue_context?: string
          issue_id?: string
          seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "issue_sections_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "issues"
            referencedColumns: ["id"]
          },
        ]
      }
      issues: {
        Row: {
          created_at: string
          id: string
          images: string[]
          published_date: string | null
          slug: string
          subtitle: string | null
          title: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          images?: string[]
          published_date?: string | null
          slug: string
          subtitle?: string | null
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          images?: string[]
          published_date?: string | null
          slug?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      search_logs: {
        Row: {
          created_at: string
          id: string
          normalized_query: string | null
          query: string
          result_count: number
          top_result_id: string | null
          used_semantic: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          normalized_query?: string | null
          query: string
          result_count?: number
          top_result_id?: string | null
          used_semantic?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          normalized_query?: string | null
          query?: string
          result_count?: number
          top_result_id?: string | null
          used_semantic?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      match_sections: {
        Args: { max_results?: number; query_embedding: string }
        Returns: {
          content: string
          heading: string
          images: string[]
          issue_id: string
          published_date: string
          rank: number
          section_id: string
          seq: number
          subtitle: string
          title: string
          url: string
        }[]
      }
      search_articles: {
        Args: { max_results?: number; search_query: string }
        Returns: {
          content: string
          id: string
          images: string[]
          published_date: string
          rank: number
          subtitle: string
          title: string
          topics: string[]
          url: string
        }[]
      }
      search_sections: {
        Args: { max_results?: number; search_query: string }
        Returns: {
          content: string
          heading: string
          images: string[]
          issue_id: string
          published_date: string
          rank: number
          section_id: string
          seq: number
          subtitle: string
          title: string
          url: string
        }[]
      }
      set_section_embeddings: { Args: { p_embeddings: Json }; Returns: number }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      upsert_issue: {
        Args: { p_issue: Json; p_sections: Json }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
