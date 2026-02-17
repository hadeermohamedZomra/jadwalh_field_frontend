import { useIntl } from 'react-intl'
import { useCurrentUser } from '../../../services/auth-service'
import {
  HiOutlineUserGroup,
  HiOutlineWrench ,
  HiOutlineMapPin,
  HiArrowsPointingIn ,
  HiOutlineDocumentChartBar,
  HiOutlineCalendar,
  HiOutlineBuildingOffice2,
  HiOutlineSquaresPlus,
  HiOutlineCommandLine,
  HiArrowPath ,
  HiOutlineUserCircle,
  HiAtSymbol,
  HiOutlineChatBubbleBottomCenterText,
  HiOutlineTicket,
  HiOutlinePuzzlePiece,
} from 'react-icons/hi2'
import { HiOutlineDesktopComputer } from "react-icons/hi";
import type { NavCategory } from '../types'

const getNavigationCategories = (): NavCategory[] => [
  {
    titleKey: 'settings.sidebar.businessManagement',
    items: [
      {
        id: 'company-settings',
        labelKey: 'settings.sidebar.companySettings',
        icon: <HiOutlineBuildingOffice2 size={20} />,
      },
      {
        id: 'business-profile',
        labelKey: 'settings.sidebar.businessProfile',
        icon: <HiOutlineDesktopComputer size={20} />,
      },
      {
        id: 'products-services',
        labelKey: 'settings.sidebar.productsServices',
        icon: <HiOutlineSquaresPlus size={20} />,
      },
      {
        id: 'custom-fields',
        labelKey: 'settings.sidebar.customFields',
        icon: <HiOutlineCommandLine size={20} />,
      },
      {
        id: 'automations',
        labelKey: 'settings.sidebar.automations',
        icon: <HiArrowPath  size={20} />,
      },
    ],
  },
  {
    titleKey: 'settings.sidebar.teamOrganization',
    items: [
      {
        id: 'manage-team',
        labelKey: 'settings.sidebar.manageTeam',
        icon: <HiOutlineUserGroup size={20} />,
      },
      {
        id: 'work-settings',
        labelKey: 'settings.sidebar.workSettings',
        icon: <HiOutlineWrench  size={20} />,
      },
      {
        id: 'schedule',
        labelKey: 'settings.sidebar.schedule',
        icon: <HiOutlineCalendar  size={20} />,
      },
      {
        id: 'location-services',
        labelKey: 'settings.sidebar.locationServices',
        icon: <HiOutlineMapPin size={20} />,
      },
      {
        id: 'route-optimization',
        labelKey: 'settings.sidebar.routeOptimization',
        icon: <HiArrowsPointingIn size={20} />,
      },
      {
        id: 'job-forms',
        labelKey: 'settings.sidebar.jobForms',
        icon: <HiOutlineDocumentChartBar  size={20} />,
      },
    ],
  },
  {
    titleKey: 'settings.sidebar.clientCommunication',
    items: [
      {
        id: 'client-hub',
        labelKey: 'settings.sidebar.clientHub',
        icon: <HiOutlineUserCircle size={20} />,
      },
      {
        id: 'emails-text-messages',
        labelKey: 'settings.sidebar.emailsTextMessages',
        icon: <HiAtSymbol size={20} />,
      },
      {
        id: 'requests',
        labelKey: 'settings.sidebar.requests',
        icon: <HiOutlineChatBubbleBottomCenterText  size={20} />,
      },
      {
        id: 'bookings',
        labelKey: 'settings.sidebar.bookings',
        icon: <HiOutlineTicket  size={20} />,
      },
    ],
  },
  {
    titleKey: 'settings.sidebar.connectedApps',
    items: [
      {
        id: 'payment-integrations',
        labelKey: 'settings.sidebar.paymentIntegrations',
        icon: <HiOutlinePuzzlePiece size={20} />,
      },
    ],
  },
]

interface SettingsSidebarProps {
  activeTab?: string
  onTabChange?: (tabId: string) => void
}

export function SettingsSidebar({ activeTab = 'company-settings', onTabChange }: SettingsSidebarProps) {
  const intl = useIntl()
  const navigationCategories = getNavigationCategories()


  // Update active state based on activeTab prop
  const categoriesWithActiveState = navigationCategories.map((category) => ({
    ...category,
    items: category.items.map((item) => ({
      ...item,
      isActive: item.id === activeTab,
    })),
  }))

  return (
    <aside className={`w-[314px] bg-white rounded-lg border-r border-[0.5px] py-1 border-[#3C3C434A] h-fit`}>
      <nav>
        {categoriesWithActiveState.map((category, categoryIndex) => (
          <div key={category.titleKey}>
            <h2 className={`text-xs font-semibold text-[#374151] tracking-wide py-[6px] px-[12px]`}>
              {intl.formatMessage({ id: category.titleKey })}
            </h2>
            <ul className={`${categoryIndex < categoriesWithActiveState.length - 1 ? 'border-b border-[#E5E7EB] mb-1' : 'mb-0'}`}>
              {category.items.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onTabChange?.(item.id)}
                    className={`w-full flex items-center h-[38px] gap-3 px-4  text-sm  text-[#111827] transition-colors relative ${item.isActive
                      ? 'bg-[#E5E7EB]'
                      : 'bg-white hover:bg-[#E5E7EB]'
                      }`}
                  >
                    <span className={`flex items-center  text-[#111827] justify-center flex-shrink-0 w-5 h-5`}>
                      {item.icon}
                    </span>
                    <span className={`text-sm font-normal text-[#111827] flex-1`}>
                      {intl.formatMessage({ id: item.labelKey })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}
