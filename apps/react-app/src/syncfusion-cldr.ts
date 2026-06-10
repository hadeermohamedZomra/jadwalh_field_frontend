/**
 * Syncfusion DatePicker / Calendar read month and weekday names from CLDR.
 * Without loadCldr(), setCulture/locale do not localize the popup calendar.
 */
import { loadCldr } from "@syncfusion/ej2-base";
import numberingSystems from "cldr-data/supplemental/numberingSystems.json";
import weekData from "cldr-data/supplemental/weekData.json";
import gregorianEn from "cldr-data/main/en/ca-gregorian.json";
import numbersEn from "cldr-data/main/en/numbers.json";
import timeZoneNamesEn from "cldr-data/main/en/timeZoneNames.json";
import gregorianAr from "cldr-data/main/ar/ca-gregorian.json";
import numbersArRaw from "cldr-data/main/ar/numbers.json";
import timeZoneNamesAr from "cldr-data/main/ar/timeZoneNames.json";

/**
 * Force Latin (Western) digits for Arabic Syncfusion components (calendar grid,
 * date/time pickers, schedule). Arabic CLDR defaults to the "arab" numbering
 * system (٠١٢…); we switch the default to "latn" so numbers render as 0-9 while
 * month/day names stay Arabic (those come from ca-gregorian, not numbers.json).
 */
function withLatinNumbering<T>(numbers: T): T {
  const clone = JSON.parse(JSON.stringify(numbers)) as {
    main: { ar: { numbers: Record<string, unknown> } };
  };
  const ar = clone.main?.ar?.numbers;
  if (ar) {
    ar.defaultNumberingSystem = "latn";
    ar.otherNumberingSystems = { native: "latn" };
  }
  return clone as unknown as T;
}

const numbersAr = withLatinNumbering(numbersArRaw);

let loaded = false;

function loadSyncfusionCldrOnce(): void {
  if (loaded) return;
  loaded = true;
  loadCldr(
    numberingSystems,
    weekData,
    gregorianEn,
    numbersEn,
    timeZoneNamesEn,
    gregorianAr,
    numbersAr,
    timeZoneNamesAr,
  );
}

loadSyncfusionCldrOnce();
