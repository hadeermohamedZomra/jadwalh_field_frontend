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
import numbersAr from "cldr-data/main/ar/numbers.json";
import timeZoneNamesAr from "cldr-data/main/ar/timeZoneNames.json";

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
