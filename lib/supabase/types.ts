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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      account_erasures: {
        Row: {
          erased_at: string
          id: string
          pending_posthog_distinct_id: string | null
          posthog: string
          posthog_attempts: number
          posthog_last_attempt_at: string | null
          stripe: string
          user_hash: string
        }
        Insert: {
          erased_at?: string
          id?: string
          pending_posthog_distinct_id?: string | null
          posthog: string
          posthog_attempts?: number
          posthog_last_attempt_at?: string | null
          stripe: string
          user_hash: string
        }
        Update: {
          erased_at?: string
          id?: string
          pending_posthog_distinct_id?: string | null
          posthog?: string
          posthog_attempts?: number
          posthog_last_attempt_at?: string | null
          stripe?: string
          user_hash?: string
        }
        Relationships: []
      }
      billing_mode: {
        Row: {
          singleton: boolean
          stripe_livemode: boolean
        }
        Insert: {
          singleton?: boolean
          stripe_livemode: boolean
        }
        Update: {
          singleton?: boolean
          stripe_livemode?: boolean
        }
        Relationships: []
      }
      daily_push_deliveries: {
        Row: {
          dia: string
          sent_at: string
          user_id: string
        }
        Insert: {
          dia: string
          sent_at?: string
          user_id: string
        }
        Update: {
          dia?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_email_change_grants: {
        Row: {
          expires_at: string
          user_id: string
        }
        Insert: {
          expires_at: string
          user_id: string
        }
        Update: {
          expires_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ingredient_product_match: {
        Row: {
          confianza: string
          confirmado: boolean
          creado_en: string
          ingrediente: string
          producto_id: number
        }
        Insert: {
          confianza: string
          confirmado?: boolean
          creado_en?: string
          ingrediente: string
          producto_id: number
        }
        Update: {
          confianza?: string
          confirmado?: boolean
          creado_en?: string
          ingrediente?: string
          producto_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "ingredient_product_match_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "supermarket_product"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredient_seasons: {
        Row: {
          nombre: string
          temporadas: string[]
        }
        Insert: {
          nombre: string
          temporadas: string[]
        }
        Update: {
          nombre?: string
          temporadas?: string[]
        }
        Relationships: []
      }
      ingredient_substitutions: {
        Row: {
          alergenos: string[]
          created_at: string
          dieta: Json
          id: string
          ingrediente_original: string
          ingrediente_sustituto: string
        }
        Insert: {
          alergenos?: string[]
          created_at?: string
          dieta?: Json
          id?: string
          ingrediente_original: string
          ingrediente_sustituto: string
        }
        Update: {
          alergenos?: string[]
          created_at?: string
          dieta?: Json
          id?: string
          ingrediente_original?: string
          ingrediente_sustituto?: string
        }
        Relationships: []
      }
      ip_rate_limits: {
        Row: {
          count: number
          endpoint: string
          key_hash: string
          window_start: string
        }
        Insert: {
          count?: number
          endpoint: string
          key_hash: string
          window_start: string
        }
        Update: {
          count?: number
          endpoint?: string
          key_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      job_heartbeat: {
        Row: {
          job: string
          last_success_at: string
          updated_at: string
        }
        Insert: {
          job: string
          last_success_at: string
          updated_at?: string
        }
        Update: {
          job?: string
          last_success_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      meal_plan_recipes: {
        Row: {
          created_at: string
          dia: Database["public"]["Enums"]["dia_semana"]
          estado: Database["public"]["Enums"]["estado_receta_menu"]
          id: string
          meal_plan_id: string
          rating: number | null
          recipe_id: string | null
          sustitucion_ingrediente: Json | null
          tipo_plato: Database["public"]["Enums"]["tipo_plato"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          dia: Database["public"]["Enums"]["dia_semana"]
          estado?: Database["public"]["Enums"]["estado_receta_menu"]
          id?: string
          meal_plan_id: string
          rating?: number | null
          recipe_id?: string | null
          sustitucion_ingrediente?: Json | null
          tipo_plato: Database["public"]["Enums"]["tipo_plato"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          dia?: Database["public"]["Enums"]["dia_semana"]
          estado?: Database["public"]["Enums"]["estado_receta_menu"]
          id?: string
          meal_plan_id?: string
          rating?: number | null
          recipe_id?: string | null
          sustitucion_ingrediente?: Json | null
          tipo_plato?: Database["public"]["Enums"]["tipo_plato"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plan_recipes_meal_plan_id_fkey"
            columns: ["meal_plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plan_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          advertencias: string[]
          coste_estimado: number | null
          created_at: string
          explicacion_aprendizaje: string | null
          fecha_inicio: string
          id: string
          semana_iso: string
          updated_at: string
          user_id: string
        }
        Insert: {
          advertencias?: string[]
          coste_estimado?: number | null
          created_at?: string
          explicacion_aprendizaje?: string | null
          fecha_inicio: string
          id?: string
          semana_iso: string
          updated_at?: string
          user_id: string
        }
        Update: {
          advertencias?: string[]
          coste_estimado?: number | null
          created_at?: string
          explicacion_aprendizaje?: string | null
          fecha_inicio?: string
          id?: string
          semana_iso?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notice_deliveries: {
        Row: {
          channel: string
          id: number
          notice: string
          semana_iso: string
          sent_at: string
          user_id: string
        }
        Insert: {
          channel: string
          id?: never
          notice: string
          semana_iso: string
          sent_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          id?: never
          notice?: string
          semana_iso?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notice_email_tokens: {
        Row: {
          created_at: string
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          token?: string
          user_id: string
        }
        Update: {
          created_at?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_confirmation_emails: {
        Row: {
          attempts: number
          created_at: string
          last_attempt_at: string
          last_error: string | null
          subscription_id: string
          user_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          last_attempt_at?: string
          last_error?: string | null
          subscription_id: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          last_attempt_at?: string
          last_error?: string | null
          subscription_id?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_endpoints: {
        Row: {
          endpoint: string
          max_per_hour: number
        }
        Insert: {
          endpoint: string
          max_per_hour: number
        }
        Update: {
          endpoint?: string
          max_per_hour?: number
        }
        Relationships: []
      }
      rate_limit_exempt_users: {
        Row: {
          note: string | null
          user_id: string
        }
        Insert: {
          note?: string | null
          user_id: string
        }
        Update: {
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          count: number
          endpoint: string
          updated_at: string
          user_id: string
          window_start: string
        }
        Insert: {
          count?: number
          endpoint: string
          updated_at?: string
          user_id: string
          window_start: string
        }
        Update: {
          count?: number
          endpoint?: string
          updated_at?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      recetas_propias: {
        Row: {
          created_at: string
          id: string
          ingredientes: string[]
          nombre: string
          pasos: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          ingredientes?: string[]
          nombre: string
          pasos?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ingredientes?: string[]
          nombre?: string
          pasos?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recetas_propias_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_mark_history: {
        Row: {
          created_at: string
          estado: Database["public"]["Enums"]["estado_receta_menu"]
          fecha_inicio: string
          id: string
          recipe_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          estado: Database["public"]["Enums"]["estado_receta_menu"]
          fecha_inicio: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_receta_menu"]
          fecha_inicio?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_mark_history_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_mark_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_season_exceptions: {
        Row: {
          motivo: string
          slug: string
          temporadas: string[]
        }
        Insert: {
          motivo: string
          slug: string
          temporadas: string[]
        }
        Update: {
          motivo?: string
          slug?: string
          temporadas?: string[]
        }
        Relationships: []
      }
      recipe_user_feedback: {
        Row: {
          cocinada_at: string | null
          descartada_at: string | null
          recipe_id: string
          user_id: string
        }
        Insert: {
          cocinada_at?: string | null
          descartada_at?: string | null
          recipe_id: string
          user_id: string
        }
        Update: {
          cocinada_at?: string | null
          descartada_at?: string | null
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_user_feedback_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          activo: boolean
          alergenos: Json | null
          clasificacion: Json | null
          created_at: string
          descripcion_corta: string | null
          dieta: Json | null
          foto_url: string | null
          id: string
          ingredientes_cantidades: Json | null
          ingredientes_principales: Json | null
          ingredientes_que_puede_desagradar: Json | null
          meta: Json | null
          nombre: string
          pasos_resumen: Json | null
          rating_promedio: number | null
          slug: string
          temporada: Json | null
          ultima_vez_en_menu: string | null
          updated_at: string
          veces_calificada: number
          veces_cocinada: number
          veces_descartada: number
        }
        Insert: {
          activo?: boolean
          alergenos?: Json | null
          clasificacion?: Json | null
          created_at?: string
          descripcion_corta?: string | null
          dieta?: Json | null
          foto_url?: string | null
          id?: string
          ingredientes_cantidades?: Json | null
          ingredientes_principales?: Json | null
          ingredientes_que_puede_desagradar?: Json | null
          meta?: Json | null
          nombre: string
          pasos_resumen?: Json | null
          rating_promedio?: number | null
          slug: string
          temporada?: Json | null
          ultima_vez_en_menu?: string | null
          updated_at?: string
          veces_calificada?: number
          veces_cocinada?: number
          veces_descartada?: number
        }
        Update: {
          activo?: boolean
          alergenos?: Json | null
          clasificacion?: Json | null
          created_at?: string
          descripcion_corta?: string | null
          dieta?: Json | null
          foto_url?: string | null
          id?: string
          ingredientes_cantidades?: Json | null
          ingredientes_principales?: Json | null
          ingredientes_que_puede_desagradar?: Json | null
          meta?: Json | null
          nombre?: string
          pasos_resumen?: Json | null
          rating_promedio?: number | null
          slug?: string
          temporada?: Json | null
          ultima_vez_en_menu?: string | null
          updated_at?: string
          veces_calificada?: number
          veces_cocinada?: number
          veces_descartada?: number
        }
        Relationships: []
      }
      shopping_lists: {
        Row: {
          coste_estimado_max: number
          coste_estimado_min: number
          created_at: string
          desactualizada_desde: string | null
          id: string
          items: Json
          meal_plan_id: string
          primer_tachado_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          coste_estimado_max?: number
          coste_estimado_min?: number
          created_at?: string
          desactualizada_desde?: string | null
          id?: string
          items?: Json
          meal_plan_id: string
          primer_tachado_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          coste_estimado_max?: number
          coste_estimado_min?: number
          created_at?: string
          desactualizada_desde?: string | null
          id?: string
          items?: Json
          meal_plan_id?: string
          primer_tachado_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_lists_meal_plan_id_fkey"
            columns: ["meal_plan_id"]
            isOneToOne: true
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_lists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_webhook_events: {
        Row: {
          claimed_at: string
          completed_at: string | null
          event_id: string
          event_type: string
          processed_at: string
        }
        Insert: {
          claimed_at?: string
          completed_at?: string | null
          event_id: string
          event_type: string
          processed_at?: string
        }
        Update: {
          claimed_at?: string
          completed_at?: string | null
          event_id?: string
          event_type?: string
          processed_at?: string
        }
        Relationships: []
      }
      supermarket_chain: {
        Row: {
          habilitada: boolean
          nombre: string
          permiso: string
          permiso_ref: string | null
          slug: string
        }
        Insert: {
          habilitada?: boolean
          nombre: string
          permiso: string
          permiso_ref?: string | null
          slug: string
        }
        Update: {
          habilitada?: boolean
          nombre?: string
          permiso?: string
          permiso_ref?: string | null
          slug?: string
        }
        Relationships: []
      }
      supermarket_price: {
        Row: {
          disponible: boolean
          observado_en: string
          precio_envase: number
          producto_id: number
          zona: string
        }
        Insert: {
          disponible: boolean
          observado_en: string
          precio_envase: number
          producto_id: number
          zona: string
        }
        Update: {
          disponible?: boolean
          observado_en?: string
          precio_envase?: number
          producto_id?: number
          zona?: string
        }
        Relationships: [
          {
            foreignKeyName: "supermarket_price_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "supermarket_product"
            referencedColumns: ["id"]
          },
        ]
      }
      supermarket_price_history: {
        Row: {
          disponible: boolean
          observado_en: string
          precio_envase: number
          producto_id: number
          zona: string
        }
        Insert: {
          disponible: boolean
          observado_en: string
          precio_envase: number
          producto_id: number
          zona: string
        }
        Update: {
          disponible?: boolean
          observado_en?: string
          precio_envase?: number
          producto_id?: number
          zona?: string
        }
        Relationships: [
          {
            foreignKeyName: "supermarket_price_history_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "supermarket_product"
            referencedColumns: ["id"]
          },
        ]
      }
      supermarket_product: {
        Row: {
          cadena: string
          envase_cantidad: number
          envase_unidad: string
          id: number
          id_externo: string
          marca: string | null
          nombre: string
          url: string | null
          visto_por_primera_vez: string
          visto_por_ultima_vez: string
        }
        Insert: {
          cadena: string
          envase_cantidad: number
          envase_unidad: string
          id?: never
          id_externo: string
          marca?: string | null
          nombre: string
          url?: string | null
          visto_por_primera_vez?: string
          visto_por_ultima_vez?: string
        }
        Update: {
          cadena?: string
          envase_cantidad?: number
          envase_unidad?: string
          id?: never
          id_externo?: string
          marca?: string | null
          nombre?: string
          url?: string | null
          visto_por_primera_vez?: string
          visto_por_ultima_vez?: string
        }
        Relationships: [
          {
            foreignKeyName: "supermarket_product_cadena_fkey"
            columns: ["cadena"]
            isOneToOne: false
            referencedRelation: "supermarket_chain"
            referencedColumns: ["slug"]
          },
        ]
      }
      supermarket_zone: {
        Row: {
          cadena: string
          zona: string
        }
        Insert: {
          cadena: string
          zona: string
        }
        Update: {
          cadena?: string
          zona?: string
        }
        Relationships: [
          {
            foreignKeyName: "supermarket_zone_cadena_fkey"
            columns: ["cadena"]
            isOneToOne: false
            referencedRelation: "supermarket_chain"
            referencedColumns: ["slug"]
          },
        ]
      }
      supermarket_zone_postcode: {
        Row: {
          cadena: string
          codigo_postal: string
          zona: string
        }
        Insert: {
          cadena: string
          codigo_postal: string
          zona: string
        }
        Update: {
          cadena?: string
          codigo_postal?: string
          zona?: string
        }
        Relationships: [
          {
            foreignKeyName: "supermarket_zone_postcode_cadena_zona_fkey"
            columns: ["cadena", "zona"]
            isOneToOne: false
            referencedRelation: "supermarket_zone"
            referencedColumns: ["cadena", "zona"]
          },
        ]
      }
      user_consents: {
        Row: {
          accepted_at: string
          id: string
          kind: string
          user_id: string
          version: string
        }
        Insert: {
          accepted_at?: string
          id?: string
          kind: string
          user_id?: string
          version: string
        }
        Update: {
          accepted_at?: string
          id?: string
          kind?: string
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          adultos: number
          alergenos: string[]
          alergenos_texto_libre: string | null
          analytics_consent: boolean | null
          analytics_consent_at: string | null
          analytics_consent_version: string | null
          aviso_bienvenida_visto: boolean
          aviso_diario_push: boolean
          aviso_compra_descartado_semana: string | null
          aviso_platos_descartado_semana: string | null
          aviso_recetas_visto_at: string
          aviso_rutas_descartado: boolean
          cocinas_favoritas: Database["public"]["Enums"]["tipo_cocina"][]
          cocinas_texto_libre: string | null
          contundencia_preferida: Database["public"]["Enums"]["nivel_contundencia"]
          created_at: string
          dieta_halal: boolean
          dieta_keto: boolean
          dieta_sin_gluten: boolean
          dieta_sin_huevo: boolean
          dieta_sin_lactosa: boolean
          dieta_texto_libre: string | null
          dieta_vegano: boolean
          dieta_vegetariano: boolean
          id: string
          ingredientes_favoritos: string[]
          ingredientes_odiados: string[]
          ingredientes_odiados_texto_libre: string | null
          ninos: number
          nivel_experiencia:
            | Database["public"]["Enums"]["nivel_experiencia_culinaria"]
            | null
          nivel_picante: Database["public"]["Enums"]["nivel_picante"]
          nombre: string | null
          num_personas: number
          objetivo: Database["public"]["Enums"]["objetivo_usuario"] | null
          payment_failed_at: string | null
          plan: Database["public"]["Enums"]["plan_usuario"]
          plan_expires_at: string | null
          planning_selection: Json
          presupuesto_semana_euros: number | null
          recorrido_visto: boolean
          resumen_mensual_abierto_mes: string | null
          stripe_customer_id: string | null
          stripe_livemode: boolean | null
          stripe_subscription_id: string | null
          tiempo_max_finde_min: number
          tiempo_max_semana_min: number
          ultima_visita_at: string | null
          updated_at: string
        }
        Insert: {
          adultos?: number
          alergenos?: string[]
          alergenos_texto_libre?: string | null
          analytics_consent?: boolean | null
          analytics_consent_at?: string | null
          analytics_consent_version?: string | null
          aviso_bienvenida_visto?: boolean
          aviso_diario_push?: boolean
          aviso_compra_descartado_semana?: string | null
          aviso_platos_descartado_semana?: string | null
          aviso_recetas_visto_at?: string
          aviso_rutas_descartado?: boolean
          cocinas_favoritas?: Database["public"]["Enums"]["tipo_cocina"][]
          cocinas_texto_libre?: string | null
          contundencia_preferida?: Database["public"]["Enums"]["nivel_contundencia"]
          created_at?: string
          dieta_halal?: boolean
          dieta_keto?: boolean
          dieta_sin_gluten?: boolean
          dieta_sin_huevo?: boolean
          dieta_sin_lactosa?: boolean
          dieta_texto_libre?: string | null
          dieta_vegano?: boolean
          dieta_vegetariano?: boolean
          id: string
          ingredientes_favoritos?: string[]
          ingredientes_odiados?: string[]
          ingredientes_odiados_texto_libre?: string | null
          ninos?: number
          nivel_experiencia?:
            | Database["public"]["Enums"]["nivel_experiencia_culinaria"]
            | null
          nivel_picante?: Database["public"]["Enums"]["nivel_picante"]
          nombre?: string | null
          num_personas?: number
          objetivo?: Database["public"]["Enums"]["objetivo_usuario"] | null
          payment_failed_at?: string | null
          plan?: Database["public"]["Enums"]["plan_usuario"]
          plan_expires_at?: string | null
          planning_selection?: Json
          presupuesto_semana_euros?: number | null
          recorrido_visto?: boolean
          resumen_mensual_abierto_mes?: string | null
          stripe_customer_id?: string | null
          stripe_livemode?: boolean | null
          stripe_subscription_id?: string | null
          tiempo_max_finde_min?: number
          tiempo_max_semana_min?: number
          ultima_visita_at?: string | null
          updated_at?: string
        }
        Update: {
          adultos?: number
          alergenos?: string[]
          alergenos_texto_libre?: string | null
          analytics_consent?: boolean | null
          analytics_consent_at?: string | null
          analytics_consent_version?: string | null
          aviso_bienvenida_visto?: boolean
          aviso_diario_push?: boolean
          aviso_compra_descartado_semana?: string | null
          aviso_platos_descartado_semana?: string | null
          aviso_recetas_visto_at?: string
          aviso_rutas_descartado?: boolean
          cocinas_favoritas?: Database["public"]["Enums"]["tipo_cocina"][]
          cocinas_texto_libre?: string | null
          contundencia_preferida?: Database["public"]["Enums"]["nivel_contundencia"]
          created_at?: string
          dieta_halal?: boolean
          dieta_keto?: boolean
          dieta_sin_gluten?: boolean
          dieta_sin_huevo?: boolean
          dieta_sin_lactosa?: boolean
          dieta_texto_libre?: string | null
          dieta_vegano?: boolean
          dieta_vegetariano?: boolean
          id?: string
          ingredientes_favoritos?: string[]
          ingredientes_odiados?: string[]
          ingredientes_odiados_texto_libre?: string | null
          ninos?: number
          nivel_experiencia?:
            | Database["public"]["Enums"]["nivel_experiencia_culinaria"]
            | null
          nivel_picante?: Database["public"]["Enums"]["nivel_picante"]
          nombre?: string | null
          num_personas?: number
          objetivo?: Database["public"]["Enums"]["objetivo_usuario"] | null
          payment_failed_at?: string | null
          plan?: Database["public"]["Enums"]["plan_usuario"]
          plan_expires_at?: string | null
          planning_selection?: Json
          presupuesto_semana_euros?: number | null
          recorrido_visto?: boolean
          resumen_mensual_abierto_mes?: string | null
          stripe_customer_id?: string | null
          stripe_livemode?: boolean | null
          stripe_subscription_id?: string | null
          tiempo_max_finde_min?: number
          tiempo_max_semana_min?: number
          ultima_visita_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      voice_access_tokens: {
        Row: {
          created_at: string
          expires_at: string
          last_used_at: string | null
          token_hash: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          last_used_at?: string | null
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          last_used_at?: string | null
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      waitlist_signups: {
        Row: {
          confirm_token_hash: string | null
          confirmation_sent_at: string | null
          confirmed_at: string | null
          consent_version: string
          created_at: string
          email: string
          id: string
        }
        Insert: {
          confirm_token_hash?: string | null
          confirmation_sent_at?: string | null
          confirmed_at?: string | null
          consent_version: string
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          confirm_token_hash?: string | null
          confirmation_sent_at?: string | null
          confirmed_at?: string | null
          consent_version?: string
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_recipe_to_slot: {
        Args: { p_recipe_id: string; p_slot_id: string }
        Returns: undefined
      }
      check_and_increment_rate_limit: {
        Args: {
          p_endpoint: string
          p_limit: number
          p_user_id: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      check_ip_rate_limit: {
        Args: { p_endpoint: string; p_key_hash: string; p_limit: number }
        Returns: boolean
      }
      cleanup_abandoned_guests: {
        Args: { p_max_age?: string }
        Returns: number
      }
      clear_conflicting_substitutions: {
        Args: { p_plan_ids?: string[]; p_user_id: string }
        Returns: number
      }
      compute_recipe_season: {
        Args: { p_clasificacion: Json; p_ingredientes: Json; p_slug: string }
        Returns: string[]
      }
      claim_notice_email: {
        Args: { p_notice: string; p_semana_iso: string; p_user_id: string }
        Returns: number
      }
      compute_recipe_temporada: {
        Args: { p_ingredientes: Json }
        Returns: string[]
      }
      confirm_ingredient_substitution: {
        Args: {
          p_ingrediente_original: string
          p_ingrediente_sustituto: string
          p_slot_id: string
        }
        Returns: undefined
      }
      confirm_waitlist_signup: {
        Args: { p_token_hash: string }
        Returns: boolean
      }
      copy_meal_plan_to_week: {
        Args: {
          p_fecha_inicio: string
          p_semana_iso: string
          p_source_meal_plan_id: string
        }
        Returns: string
      }
      create_meal_plan: {
        Args: {
          p_advertencias: string[]
          p_explicacion_aprendizaje: string
          p_fecha_inicio: string
          p_semana_iso: string
          p_slots: Json
          p_user_id: string
        }
        Returns: string
      }
      f_unaccent: { Args: { p_text: string }; Returns: string }
      filter_allowed_recipe_ids: {
        Args: { p_recipe_ids: string[] }
        Returns: string[]
      }
      get_catalog: {
        Args: {
          p_alergenos?: string[]
          p_cocinas?: string[]
          p_dietas?: string[]
          p_limit?: number
          p_meal_types?: string[]
          p_offset?: number
          p_search?: string
          p_user_id: string
        }
        Returns: Json
      }
      get_filtered_recipes: {
        Args: { p_recipe_id?: string; p_user_id: string }
        Returns: {
          activo: boolean
          alergenos: Json | null
          clasificacion: Json | null
          created_at: string
          descripcion_corta: string | null
          dieta: Json | null
          foto_url: string | null
          id: string
          ingredientes_cantidades: Json | null
          ingredientes_principales: Json | null
          ingredientes_que_puede_desagradar: Json | null
          meta: Json | null
          nombre: string
          pasos_resumen: Json | null
          rating_promedio: number | null
          slug: string
          temporada: Json | null
          ultima_vez_en_menu: string | null
          updated_at: string
          veces_calificada: number
          veces_cocinada: number
          veces_descartada: number
        }[]
        SetofOptions: {
          from: "*"
          to: "recipes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_daily_meal_push_targets: {
        Args: {
          p_dia: Database["public"]["Enums"]["dia_semana"]
          p_fecha: string
          p_semana_iso: string
        }
        Returns: {
          auth: string
          endpoint: string
          p256dh: string
          platos: string[]
          subscription_id: string
          user_id: string
        }[]
      }
      get_inactive_user_email_recipients: {
        Args: never
        Returns: {
          email: string
          semana_iso: string
          token: string
          user_id: string
        }[]
      }
      get_monday_plan_email_recipients: {
        Args: never
        Returns: {
          email: string
          semana_iso: string
          token: string
          user_id: string
        }[]
      }
      get_monthly_summary: { Args: { p_month: string }; Returns: Json }
      get_monthly_summary_notice: {
        Args: { p_desde?: string }
        Returns: {
          mes: string
        }[]
      }
      get_push_subscriptions_without_current_plan: {
        Args: { p_semana_iso: string }
        Returns: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string
          p256dh: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_subscriptions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_recent_recipe_marks: {
        Args: { p_user_id: string; p_weeks?: number }
        Returns: {
          estado: Database["public"]["Enums"]["estado_receta_menu"]
          recipe_id: string
        }[]
      }
      get_safe_ingredient_substitutes: {
        Args: { p_ingrediente: string }
        Returns: {
          alergenos: string[]
          ingrediente_sustituto: string
        }[]
      }
      get_supermarket_demand: {
        Args: { p_desde: string }
        Returns: {
          huecos: number
          ingrediente: string
        }[]
      }
      get_supermarket_prices: {
        Args: { p_ingredientes: string[]; p_zona?: string }
        Returns: {
          cadena: string
          confianza: string
          confirmado: boolean
          disponible: boolean
          envase_cantidad: number
          envase_unidad: string
          id_externo: string
          ingrediente: string
          marca: string
          nombre: string
          observado_en: string
          precio_envase: number
          url: string
        }[]
      }
      get_user_cooked_recipe_ids: {
        Args: { p_user_id: string }
        Returns: string[]
      }
      get_user_recipe_engagement: {
        Args: { p_user_id: string }
        Returns: {
          recipe_id: string
          veces_cocinada_usuario: number
          veces_descartada_usuario: number
        }[]
      }
      grant_guest_email_change: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      get_shopping_notice: {
        Args: never
        Returns: {
          meal_plan_id: string
          semana_iso: string
        }[]
      }
      get_shopping_reminder_email_recipients: {
        Args: never
        Returns: {
          email: string
          semana_iso: string
          token: string
          user_id: string
        }[]
      }
      get_unmarked_dishes_notice: {
        Args: never
        Returns: {
          meal_plan_id: string
          platos_sin_marcar: number
          semana_iso: string
        }[]
      }
      has_unseen_new_recipes: { Args: never; Returns: boolean }
      jsonb_add_item: {
        Args: { p_item: Json; p_list_id: string; p_pasillo_nombre: string }
        Returns: undefined
      }
      jsonb_clear_comprados: { Args: { p_list_id: string }; Returns: undefined }
      jsonb_remove_item: {
        Args: {
          p_item_nombre: string
          p_list_id: string
          p_pasillo_nombre: string
        }
        Returns: undefined
      }
      jsonb_set_comprado: {
        Args: {
          p_comprado: boolean
          p_item_idx: number
          p_list_id: string
          p_pasillo_idx: number
        }
        Returns: undefined
      }
      notice_day_start: { Args: { p_at: string }; Returns: string }
      reassign_guest_data: {
        Args: { p_from_user_id: string; p_to_user_id: string }
        Returns: number
      }
      recipe_ingredient_names_distinct: {
        Args: { p_nombres: Json }
        Returns: boolean
      }
      recipe_ingredient_quantities_valid: {
        Args: { p_cantidades: Json; p_nombres: Json }
        Returns: boolean
      }
      recipe_tag_any_source_has: {
        Args: {
          p_allergens: string[]
          p_ingredientes: string[]
          p_kind: string[]
          p_txt: string[]
        }
        Returns: string
      }
      recipe_tag_cleaned: {
        Args: { p_allergen: string; p_text: string }
        Returns: string
      }
      recipe_tag_cleared: {
        Args: { p_allergen: string; p_ingredientes: string[] }
        Returns: string[]
      }
      recipe_tag_findings: {
        Args: {
          p_alergenos: Json
          p_dieta: Json
          p_ingredientes: Json
          p_pasos: Json
        }
        Returns: {
          detail: string
          rule: string
        }[]
      }
      recipe_tag_first_break: {
        Args: { p_match: string; p_not?: string[]; p_txt: string[] }
        Returns: string
      }
      recipe_tag_keywords: { Args: { p_allergen: string }; Returns: string }
      recipe_tag_matched_words: {
        Args: { p_allergen: string; p_text: string }
        Returns: string[]
      }
      recipe_tag_norm: { Args: { p_text: string }; Returns: string }
      recipe_tag_step_has: {
        Args: { p_allergen: string; p_cleared: string[]; p_step: string }
        Returns: boolean
      }
      recipe_tag_text_has: {
        Args: { p_allergen: string; p_text: string }
        Returns: boolean
      }
      recipe_temporada_problem: {
        Args: {
          p_clasificacion?: Json
          p_ingredientes: Json
          p_slug?: string
          p_temporada: Json
        }
        Returns: string
      }
      recipe_temporada_shape_problem: {
        Args: { p_temporada: Json }
        Returns: string
      }
      record_consents: {
        Args: {
          p_kinds: string[]
          p_user_id: string
          p_version: string
          p_waiver_window?: string
        }
        Returns: undefined
      }
      record_visit: { Args: never; Returns: undefined }
      remove_waitlist_signup: {
        Args: { p_token_hash: string }
        Returns: boolean
      }
      request_waitlist_signup: {
        Args: { p_email: string; p_token_hash: string; p_version: string }
        Returns: string
      }
      retire_conflicting_slots: { Args: { p_user_id: string }; Returns: number }
      set_notice_emails: {
        Args: { p_enabled: boolean; p_user_id: string; p_version: string }
        Returns: boolean
      }
      swap_meal_plan_slots: {
        Args: { p_slot_a_id: string; p_slot_b_id: string }
        Returns: undefined
      }
      unsubscribe_notice_emails: {
        Args: { p_token: string; p_version: string }
        Returns: boolean
      }
    }
    Enums: {
      dia_semana:
        | "lunes"
        | "martes"
        | "miercoles"
        | "jueves"
        | "viernes"
        | "sabado"
        | "domingo"
      estado_receta_menu:
        | "pendiente"
        | "cocinada"
        | "descartada"
        | "sustituida"
        | "excluida"
      nivel_contundencia: "ligero" | "media" | "contundente"
      nivel_experiencia_culinaria:
        | "aprendiz"
        | "novato"
        | "intermedio"
        | "chef"
        | "experto"
      nivel_picante: "ninguno" | "suave" | "medio" | "fuerte"
      objetivo_usuario:
        | "perder_peso"
        | "comer_sano"
        | "ahorrar_dinero"
        | "ganar_masa_muscular"
        | "comer_variado"
        | "reducir_desperdicio"
      plan_usuario: "free" | "pro" | "family"
      tipo_cocina:
        | "española"
        | "italiana"
        | "mexicana"
        | "asiática"
        | "mediterránea"
        | "latina"
        | "internacional"
      tipo_plato: "desayuno" | "comida" | "cena" | "snack"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      dia_semana: [
        "lunes",
        "martes",
        "miercoles",
        "jueves",
        "viernes",
        "sabado",
        "domingo",
      ],
      estado_receta_menu: [
        "pendiente",
        "cocinada",
        "descartada",
        "sustituida",
        "excluida",
      ],
      nivel_contundencia: ["ligero", "media", "contundente"],
      nivel_experiencia_culinaria: [
        "aprendiz",
        "novato",
        "intermedio",
        "chef",
        "experto",
      ],
      nivel_picante: ["ninguno", "suave", "medio", "fuerte"],
      objetivo_usuario: [
        "perder_peso",
        "comer_sano",
        "ahorrar_dinero",
        "ganar_masa_muscular",
        "comer_variado",
        "reducir_desperdicio",
      ],
      plan_usuario: ["free", "pro", "family"],
      tipo_cocina: [
        "española",
        "italiana",
        "mexicana",
        "asiática",
        "mediterránea",
        "latina",
        "internacional",
      ],
      tipo_plato: ["desayuno", "comida", "cena", "snack"],
    },
  },
} as const
