import type {
  CustomField,
  CustomFieldModuleId,
  CustomFieldsByArchive,
} from "./types";
import { ownerEntityTypeMatchesModule } from "./parseCustomFieldsResponse";

const ALL_MODULES: CustomFieldModuleId[] = [
  "client",
  "address",
  "quote",
  "job",
  "invoice",
  "users",
];

export function emptyCustomFieldsByArchive(): CustomFieldsByArchive {
  return { unarchived: [], archived: [] };
}

/** Split a single module’s list (or any list) by `field.archived`. */
export function partitionCustomFieldsByArchived(
  items: CustomField[],
): CustomFieldsByArchive {
  const unarchived: CustomField[] = [];
  const archived: CustomField[] = [];
  for (const f of items) {
    const isArchived =
      f.archived === true || f.status_key === 2;
    if (isArchived) {
      archived.push(f);
    } else {
      unarchived.push(f);
    }
  }
  return { unarchived, archived };
}

/**
 * Maps a flat API array (all modules, any archive status) into
 * per-module { unarchived, archived } buckets.
 */
export function groupCustomFieldsByModuleAndArchive(
  flat: CustomField[],
): Record<CustomFieldModuleId, CustomFieldsByArchive> {
  const byModule = {} as Record<CustomFieldModuleId, CustomFieldsByArchive>;
  for (const id of ALL_MODULES) {
    byModule[id] = emptyCustomFieldsByArchive();
  }
  for (const f of flat) {
    const sectionKey =
      f.list_section_module ??
      (f.owner_entity_type as CustomFieldModuleId);
    const mod = byModule[sectionKey];
    if (!mod) {
      continue;
    }
    // The users section shows only fields actually owned by the users module.
    // Fields added on other modules and marked as transferable must not appear here.
    if (
      sectionKey === "users" &&
      !ownerEntityTypeMatchesModule(f.owner_entity_type, "users")
    ) {
      continue;
    }
    const isArchived = f.archived === true || f.status_key === 2;
    if (isArchived) {
      mod.archived.push(f);
    } else {
      mod.unarchived.push(f);
    }
  }
  return byModule;
}
