import type {
  CustomField,
  CustomFieldModuleId,
  CustomFieldsByArchive,
} from "./types";

const ALL_MODULES: CustomFieldModuleId[] = [
  "client",
  "property",
  "quote",
  "job",
  "invoice",
  "team",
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
    if (f.archived === true) {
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
    const mod = byModule[f.owner_entity_type as CustomFieldModuleId];
    if (f.archived === true) {
      mod.archived.push(f);
    } else {
      mod.unarchived.push(f);
    }
  }
  return byModule;
}
