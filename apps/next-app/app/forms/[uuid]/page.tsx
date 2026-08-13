import { PublicFormPageClient } from '@/app/modules/public-forms/PublicFormPageClient'

/** @deprecated Use `/{tenant}/clienthub/form/{id}` — this path has no tenant. */
export default function LegacyPublicFormRoutePage() {
  return <PublicFormPageClient />
}
