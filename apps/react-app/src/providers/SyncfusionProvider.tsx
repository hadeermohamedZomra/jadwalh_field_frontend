import { type ReactNode, useEffect } from 'react'
import { useIntl } from 'react-intl'
import { L10n, setCulture } from '@syncfusion/ej2-base'
import '../syncfusion-cldr'
// License is registered in main.tsx before any Syncfusion components load
import '@syncfusion/ej2-base/styles/tailwind.css'
import '@syncfusion/ej2-buttons/styles/tailwind.css'
import '@syncfusion/ej2-calendars/styles/tailwind.css'
import '@syncfusion/ej2-dropdowns/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/otp-input/tailwind.css'
import '@syncfusion/ej2-inputs/styles/signature/tailwind.css'
import '@syncfusion/ej2-lists/styles/tailwind.css'
import '@syncfusion/ej2-navigations/styles/tailwind.css'
import '@syncfusion/ej2-popups/styles/tailwind.css'
import '@syncfusion/ej2-schedule/styles/tailwind.css'
import '@syncfusion/ej2-splitbuttons/styles/tailwind.css'
import '@syncfusion/ej2-grids/styles/tailwind.css'
import '@syncfusion/ej2-lists/styles/sortable/tailwind.css'
import '@syncfusion/ej2-react-popups/styles/tailwind.css'

L10n.load({
  ar: {
    pager: {
      currentPageInfo: '{0} من {1} صفحات',
      totalItemsInfo: '({0} عنصر)',
      firstPageTooltip: 'الانتقال إلى الصفحة الأولى',
      lastPageTooltip: 'الانتقال إلى الصفحة الأخيرة',
      nextPageTooltip: 'الانتقال إلى الصفحة التالية',
      previousPageTooltip: 'الانتقال إلى الصفحة السابقة',
      nextPagerTooltip: 'الانتقال إلى عناصر الترحيل التالية',
      previousPagerTooltip: 'الانتقال إلى عناصر الترحيل السابقة',
      pagerDropDown: 'عنصر في الصفحة',
      pagerAllDropDown: 'عناصر',
      All: 'الكل',
    },
    grid: {
      EmptyRecord: 'لا توجد سجلات لعرضها',
      GroupDropArea: 'اسحب رأس العمود هنا لتجميعه',
      Item: 'عنصر',
      Items: 'عناصر',
      Search: 'بحث',
      FilterButton: 'تصفية',
      ClearButton: 'مسح',
      SortAscending: 'ترتيب تصاعدي',
      SortDescending: 'ترتيب تنازلي',
    },
    calendar: { today: 'اليوم' },
    datepicker: { today: 'اليوم' },
    datetimepicker: { today: 'اليوم' },
    schedule: {
      day: 'يوم',
      week: 'أسبوع',
      workWeek: 'أسبوع العمل',
      month: 'شهر',
      today: 'اليوم',
      previous: 'السابق',
      next: 'التالي',
      noEvents: 'لا توجد أحداث',
      emptyContainer: 'لا توجد أحداث مجدولة لهذا اليوم.',
      allDay: 'طوال اليوم',
      start: 'البداية',
      end: 'النهاية',
      more: 'المزيد',
      close: 'إغلاق',
      cancel: 'إلغاء',
      noTitle: '(بدون عنوان)',
      delete: 'حذف',
      deleteEvent: 'حذف الحدث',
      edit: 'تعديل',
      editEvent: 'تعديل الحدث',
      createEvent: 'إنشاء حدث',
      subject: 'العنوان',
      addTitle: 'إضافة عنوان',
      moreDetails: 'تفاصيل أكثر',
      save: 'حفظ',
      newEvent: 'حدث جديد',
      title: 'العنوان',
      location: 'الموقع',
      description: 'الوصف',
      timezone: 'المنطقة الزمنية',
      startTimezone: 'منطقة البداية الزمنية',
      endTimezone: 'منطقة النهاية الزمنية',
      repeat: 'تكرار',
      saveButton: 'حفظ',
      cancelButton: 'إلغاء',
      deleteButton: 'حذف',
      yes: 'نعم',
      no: 'لا',
      ok: 'موافق',
      beginFrom: 'يبدأ في',
      endAt: 'ينتهي في',
    },
  },
})

interface SyncfusionProviderProps {
  children: ReactNode
}

/**
 * Syncfusion UI Components Provider
 * Imports all necessary Syncfusion CSS styles, registers the license key,
 * and handles locale/culture for Syncfusion components.
 */
export function SyncfusionProvider({ children }: SyncfusionProviderProps) {
  const { locale } = useIntl()

  useEffect(() => {
    const isAr = locale.toLowerCase().startsWith('ar')
    setCulture(isAr ? 'ar' : 'en')
  }, [locale])

  return <>{children}</>
}
