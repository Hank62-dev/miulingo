// Generated from the Supabase schema (supabase/migrations). Regenerate after schema changes.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Insert, R extends Rel[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: R;
};

type FK<Name extends string, Col extends string, Ref extends string> = {
  foreignKeyName: Name;
  columns: [Col];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ["id"];
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      admin_audit: Table<
        { action: string; actor: string | null; created_at: string; entity: string; entity_id: string | null; id: number; summary: string | null },
        { action: string; actor?: string | null; entity: string; entity_id?: string | null; summary?: string | null },
        [FK<"admin_audit_actor_fkey", "actor", "profiles">]
      >;
      scenarios: Table<
        {
          created_at: string;
          emoji: string;
          id: string;
          is_public: boolean;
          level: string;
          mission: string[];
          opening_en: string;
          opening_vi: string;
          position: number;
          role: string;
          setting: string;
          title: string;
          updated_at: string;
        },
        {
          emoji?: string;
          id: string;
          is_public?: boolean;
          level?: string;
          mission?: string[];
          opening_en: string;
          opening_vi: string;
          position?: number;
          role: string;
          setting: string;
          title: string;
          updated_at?: string;
        }
      >;
      lessons: Table<
        {
          body: string;
          created_at: string;
          id: string;
          is_public: boolean;
          level: string;
          position: number;
          slug: string;
          summary: string | null;
          title: string;
          topic: string;
          updated_at: string;
        },
        {
          body?: string;
          id?: string;
          is_public?: boolean;
          level?: string;
          position?: number;
          slug: string;
          summary?: string | null;
          title: string;
          topic?: string;
          updated_at?: string;
        }
      >;
      activity_log: Table<
        {
          activity: string;
          coins_earned: number;
          created_at: string;
          id: number;
          ref_id: string | null;
          score: number | null;
          user_id: string;
          xp_earned: number;
        },
        {
          activity: string;
          coins_earned?: number;
          created_at?: string;
          ref_id?: string | null;
          score?: number | null;
          user_id: string;
          xp_earned?: number;
        },
        [FK<"activity_log_user_id_fkey", "user_id", "profiles">]
      >;
      ai_sessions: Table<
        {
          created_at: string;
          id: string;
          messages: Json;
          overall_score: number | null;
          scenario_id: string;
          scenario_title: string;
          updated_at: string;
          user_id: string;
        },
        {
          created_at?: string;
          id?: string;
          messages?: Json;
          overall_score?: number | null;
          scenario_id: string;
          scenario_title: string;
          updated_at?: string;
          user_id: string;
        },
        [FK<"ai_sessions_user_id_fkey", "user_id", "profiles">]
      >;
      ai_usage: Table<
        { calls: number; usage_date: string; user_id: string },
        { calls?: number; usage_date?: string; user_id: string },
        [FK<"ai_usage_user_id_fkey", "user_id", "profiles">]
      >;
      decks: Table<
        {
          cover_image: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          emoji: string | null;
          id: string;
          is_public: boolean;
          level: string;
          slug: string | null;
          title: string;
          topic: string;
          position: number;
        },
        {
          cover_image?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          emoji?: string | null;
          id?: string;
          is_public?: boolean;
          level?: string;
          slug?: string | null;
          title: string;
          topic?: string;
          position?: number;
        },
        [FK<"decks_created_by_fkey", "created_by", "profiles">]
      >;
      notebook_words: Table<
        {
          repetition: number;
          interval_days: number;
          ease_factor: number;
          next_review_at: string;
          context_sentence: string | null;
          created_at: string;
          id: string;
          meaning_vi: string | null;
          part_of_speech: string | null;
          phonetic: string | null;
          source: string | null;
          user_id: string;
          word: string;
        },
        {
          repetition?: number;
          interval_days?: number;
          ease_factor?: number;
          next_review_at?: string;
          context_sentence?: string | null;
          created_at?: string;
          id?: string;
          meaning_vi?: string | null;
          part_of_speech?: string | null;
          phonetic?: string | null;
          source?: string | null;
          user_id: string;
          word: string;
        },
        [FK<"notebook_words_user_id_fkey", "user_id", "profiles">]
      >;
      profiles: Table<
        {
          avatar_url: string | null;
          best_streak: number;
          coins: number;
          created_at: string;
          daily_goal_xp: number;
          display_name: string | null;
          id: string;
          last_study_date: string | null;
          mascot_config: Json;
          owned_items: string[];
          role: string;
          streak_days: number;
          streak_freezes: number;
          username: string | null;
          xp: number;
        },
        {
          avatar_url?: string | null;
          daily_goal_xp?: number;
          display_name?: string | null;
          id: string;
          username?: string | null;
        }
      >;
      saved_outfits: Table<
        { created_at: string; face: string; head: string; id: string; name: string; pet: string; skin: string; user_id: string },
        { face?: string; head?: string; name: string; pet?: string; skin?: string }
      >;
      shop_items: Table<
        {
          category: string;
          description: string | null;
          emoji: string | null;
          id: string;
          name: string;
          price: number;
          slot: string | null;
          sort_order: number;
        },
        {
          category: string;
          description?: string | null;
          emoji?: string | null;
          id: string;
          name: string;
          price: number;
          slot?: string | null;
          sort_order?: number;
        }
      >;
      learner_memory: Table<
        { user_id: string; enabled: boolean; notes: Json; updated_at: string },
        { user_id: string; enabled?: boolean; notes?: Json; updated_at?: string },
        [FK<"learner_memory_user_id_fkey", "user_id", "profiles">]
      >;
      speak_threads: Table<
        { user_id: string; scenario_id: string; items: Json; mission_done: number[]; updated_at: string },
        { user_id: string; scenario_id: string; items?: Json; mission_done?: number[]; updated_at?: string },
        [FK<"speak_threads_user_id_fkey", "user_id", "profiles">]
      >;
      speaking_mistakes: Table<
        {
          next_review_at: string;
          created_at: string;
          explain_vi: string | null;
          id: string;
          mastered: boolean;
          practised: number;
          right_text: string;
          said: string | null;
          scenario_title: string | null;
          session_id: string | null;
          user_id: string;
          wrong: string;
        },
        {
          next_review_at?: string;
          created_at?: string;
          explain_vi?: string | null;
          id?: string;
          mastered?: boolean;
          practised?: number;
          right_text: string;
          said?: string | null;
          scenario_title?: string | null;
          session_id?: string | null;
          user_id: string;
          wrong: string;
        },
        [FK<"speaking_mistakes_user_id_fkey", "user_id", "profiles">, FK<"speaking_mistakes_session_id_fkey", "session_id", "ai_sessions">]
      >;
      learning_plans: Table<
        {
          analysis: Json;
          created_at: string;
          end_date: string;
          goal: string;
          id: string;
          prefs: Json;
          start_date: string;
          status: string;
          user_id: string;
        },
        {
          analysis?: Json;
          created_at?: string;
          end_date: string;
          goal: string;
          id?: string;
          prefs?: Json;
          start_date: string;
          status?: string;
          user_id?: string;
        },
        [FK<"learning_plans_user_id_fkey", "user_id", "profiles">]
      >;
      plan_tasks: Table<
        {
          day: string;
          done_at: string | null;
          id: string;
          kind: string;
          minutes: number;
          mode: string | null;
          moved_from: string | null;
          note: string | null;
          plan_id: string;
          position: number;
          ref: string | null;
          title: string;
          user_id: string;
          week: number;
        },
        {
          day: string;
          done_at?: string | null;
          id?: string;
          kind: string;
          minutes: number;
          mode?: string | null;
          moved_from?: string | null;
          note?: string | null;
          plan_id: string;
          position?: number;
          ref?: string | null;
          title: string;
          user_id?: string;
          week: number;
        },
        [FK<"plan_tasks_user_id_fkey", "user_id", "profiles">, FK<"plan_tasks_plan_id_fkey", "plan_id", "learning_plans">]
      >;
      placement_results: Table<
        {
          created_at: string;
          details: Json;
          grammar: string;
          id: string;
          listening: string;
          overall: string;
          speaking: string | null;
          user_id: string;
          vocab: string;
        },
        {
          created_at?: string;
          details?: Json;
          grammar: string;
          id?: string;
          listening: string;
          overall: string;
          speaking?: string | null;
          user_id?: string;
          vocab: string;
        },
        [FK<"placement_results_user_id_fkey", "user_id", "profiles">]
      >;
      content_drafts: Table<
        {
          content_ref: string | null;
          created_at: string;
          gap: string;
          gap_index: number;
          id: string;
          kind: string;
          level: string;
          payload: Json;
          plan_id: string | null;
          reviewed_at: string | null;
          scheduled_at: string | null;
          status: string;
          title: string;
          user_id: string;
        },
        {
          content_ref?: string | null;
          created_at?: string;
          gap: string;
          gap_index: number;
          id?: string;
          kind: string;
          level: string;
          payload: Json;
          plan_id?: string | null;
          reviewed_at?: string | null;
          scheduled_at?: string | null;
          status?: string;
          title: string;
          user_id?: string;
        },
        [FK<"content_drafts_user_id_fkey", "user_id", "profiles">, FK<"content_drafts_plan_id_fkey", "plan_id", "learning_plans">]
      >;
      user_vocab_progress: Table<
        {
          ease_factor: number;
          id: string;
          interval_days: number;
          lapses: number;
          last_reviewed_at: string | null;
          last_wrong_at: string | null;
          next_review_at: string;
          recent_correct: number;
          repetition: number;
          status: string;
          user_id: string;
          vocab_id: string;
        },
        {
          ease_factor?: number;
          id?: string;
          interval_days?: number;
          lapses?: number;
          last_reviewed_at?: string | null;
          last_wrong_at?: string | null;
          next_review_at?: string;
          recent_correct?: number;
          repetition?: number;
          status?: string;
          user_id: string;
          vocab_id: string;
        },
        [FK<"user_vocab_progress_user_id_fkey", "user_id", "profiles">, FK<"user_vocab_progress_vocab_id_fkey", "vocab_id", "vocabularies">]
      >;
      videos: Table<
        {
          category: string | null;
          created_at: string;
          description: string | null;
          duration_seconds: number | null;
          id: string;
          level: string | null;
          slug: string | null;
          subtitles: Json;
          thumbnail_url: string | null;
          title: string;
          youtube_id: string | null;
          source: string;
          created_by: string | null;
          is_public: boolean;
          cover_emoji: string | null;
        },
        {
          category?: string | null;
          description?: string | null;
          duration_seconds?: number | null;
          id?: string;
          level?: string | null;
          slug?: string | null;
          subtitles: Json;
          thumbnail_url?: string | null;
          title: string;
          youtube_id?: string | null;
          source?: string;
          created_by?: string | null;
          is_public?: boolean;
          cover_emoji?: string | null;
        }
      >;
      video_progress: Table<
        {
          user_id: string;
          video_id: string;
          watched_lines: number;
          best_dictation: number | null;
          completed_at: string | null;
          updated_at: string;
        },
        {
          user_id: string;
          video_id: string;
          watched_lines?: number;
          best_dictation?: number | null;
          completed_at?: string | null;
          updated_at?: string;
        },
        [FK<"video_progress_user_id_fkey", "user_id", "profiles">, FK<"video_progress_video_id_fkey", "video_id", "videos">]
      >;
      vocabularies: Table<
        {
          audio_url: string | null;
          deck_id: string;
          example_en: string | null;
          example_vi: string | null;
          id: string;
          image_url: string | null;
          meaning_vi: string;
          part_of_speech: string | null;
          phonetic: string | null;
          position: number;
          word: string;
        },
        {
          audio_url?: string | null;
          deck_id: string;
          example_en?: string | null;
          example_vi?: string | null;
          id?: string;
          image_url?: string | null;
          meaning_vi: string;
          part_of_speech?: string | null;
          phonetic?: string | null;
          position?: number;
          word: string;
        },
        [FK<"vocabularies_deck_id_fkey", "deck_id", "decks">]
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      record_answers: { Args: { p_answers: Json }; Returns: number };
      buy_items: { Args: { p_item_ids: string[] }; Returns: Json };
      buy_streak_freeze: { Args: Record<string, never>; Returns: Json };
      consume_ai_quota: { Args: { p_daily_limit?: number }; Returns: number };
      save_outfit: { Args: { p_skin: string; p_head: string; p_face: string; p_pet: string }; Returns: Json };
      home_summary: { Args: never; Returns: Json };
      admin_lock: { Args: never; Returns: undefined };
      admin_unlock: { Args: { passcode: string }; Returns: string | null };
      has_admin_role: { Args: never; Returns: boolean };
      is_admin: { Args: never; Returns: boolean };
      needs_activation: { Args: never; Returns: boolean };
      is_account_locked: { Args: never; Returns: boolean };
      my_account_lock: { Args: never; Returns: Json };
      note_api_hit: { Args: { p_route: string; p_ip: string }; Returns: Json };
      my_reminder: { Args: { p_endpoint?: string }; Returns: Json };
      save_reminder: { Args: { p_at: string; p_endpoint: string; p_p256dh: string; p_auth: string }; Returns: undefined };
      stop_reminder: { Args: { p_endpoint: string }; Returns: undefined };
      claim_reminders: { Args: { p_secret: string }; Returns: Json };
      set_push_keys: { Args: { p_secret: string; p_public: string; p_private: string }; Returns: undefined };
      drop_push_devices: { Args: { p_secret: string; p_endpoints: string[] }; Returns: undefined };
      note_quota_hit: { Args: never; Returns: undefined };
      admin_security: { Args: never; Returns: Json };
      admin_security_unseen: { Args: never; Returns: number };
      admin_security_seen: { Args: never; Returns: undefined };
      admin_lock_account: { Args: { p_user: string; p_hours?: number }; Returns: undefined };
      admin_unlock_account: { Args: { p_user: string }; Returns: undefined };
      admin_account_lock: { Args: { p_user: string }; Returns: Json };
      admin_set_discord: { Args: { p_url: string }; Returns: undefined };
      activate_account: { Args: { p_code: string }; Returns: string };
      admin_activation_required: { Args: never; Returns: boolean };
      admin_set_activation_required: { Args: { p_required: boolean }; Returns: undefined };
      admin_activation_codes: {
        Args: never;
        Returns: {
          user_id: string;
          display_name: string | null;
          email: string | null;
          email_confirmed: boolean;
          code: string;
          created_at: string;
          activated_at: string | null;
          expires_at: string;
          renewed: boolean;
        }[];
      };
      admin_learners: {
        Args: never;
        Returns: {
          user_id: string;
          display_name: string | null;
          email: string | null;
          avatar_url: string | null;
          created_at: string;
          xp: number;
          streak_days: number;
          last_study_date: string | null;
          last_active: string | null;
          week_xp: number;
          words: number;
          mastered: number;
          has_plan: boolean;
          is_staff: boolean;
        }[];
      };
      admin_learner: { Args: { p_user: string }; Returns: Json };
      review_content_draft: { Args: { p_id: string; p_status: string; p_ref?: string }; Returns: undefined };
      level_for_xp: { Args: { p_xp: number }; Returns: number };
      record_activity: {
        Args: { p_activity: string; p_ref_id?: string; p_score?: number; p_total?: number };
        Returns: Json;
      };
      my_achievements: { Args: Record<string, never>; Returns: Json };
      weekly_leaderboard: {
        Args: { p_limit?: number };
        Returns: {
          avatar_url: string;
          display_name: string;
          level: number;
          mascot_config: Json;
          user_id: string;
          weekly_xp: number;
        }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
