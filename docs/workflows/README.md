# Workflows

> **Idioma:** Español
> Flujos de trabajo de desarrollo.

---

## Contenido

| Documento                                        | Descripción                                                 |
| ------------------------------------------------ | ----------------------------------------------------------- |
| [boilerplate-sync.md](./boilerplate-sync.md)     | `bun sync` y el `adr:reconcile` que debe seguirle           |
| [chaos-experiments.md](./chaos-experiments.md)   | Fallos controlados en la pila local y lo que enseñaron      |
| [e2e-flaky-triage.md](./e2e-flaky-triage.md)     | Cómo encontrar la causa de un escenario e2e flaky           |
| [environments.md](./environments.md)             | Ambientes de desarrollo (local, staging, producción)        |
| [git-flow.md](./git-flow.md)                     | Flujo de trabajo Git para desarrollo AI-driven              |
| [lupin-allergen-review.md](./lupin-allergen-review.md) | Revisión de altramuces en el catálogo y qué la vigila |
| [sulphite-meat-review.md](./sulphite-meat-review.md) | Qué preparados cárnicos exigen `sulfitos` y por qué |
| [hosted-auth-settings.md](./hosted-auth-settings.md) | El check semanal de los ajustes de Auth del proyecto alojado |
| [stripe-go-live.md](./stripe-go-live.md)         | El guard del modo de Stripe y el orden del paso a live      |
| [supabase-advisor-accepted.md](./supabase-advisor-accepted.md) | Los avisos del asesor de seguridad de Supabase que se aceptan y por qué, con la consulta semanal que comprueba cada uno |
| [sync-openapi-guide.md](./sync-openapi-guide.md) | `bun run api:sync`: sincronizar el spec OpenAPI y sus tipos |

---

## Ruta de Aprendizaje

1. **Entender ambientes:** `environments.md`
2. **Aprender flujo Git:** `git-flow.md`
3. **Consumir una API externa con tipos:** `sync-openapi-guide.md`

El testing manual y la automatización de QA viven en el repo hermano [agentic-qa-boilerplate](https://github.com/upex-galaxy/agentic-qa-boilerplate).

---

**Ver También:**

- Skill `/git-flow-master`: el operador de branches, commits, PRs y conflictos (`.agents/skills/git-flow-master/SKILL.md`)
- Skill `/sprint-development`: el ciclo por historia, de plan a deploy (`.agents/skills/sprint-development/SKILL.md`)
