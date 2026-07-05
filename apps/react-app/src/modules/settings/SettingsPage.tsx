import { useIntl } from "react-intl";
import { SettingsSidebar } from "./components/SettingsSidebar";
import CompanyProfile from "./components/companyProfile";
import BusinessProfile from "./components/businessProfile";
import { CompanyDetailsSkeleton } from "./components/companyProfile/CompanyDetailsSkeleton";
import TeamManagementList from "./components/manageTeam/TeamManagementList";
import { TeamManagementListSkeleton } from "./components/manageTeam/TeamManagementListSkeleton";
import ProductsServicesTab from "./components/productsServices";
import { ProductsServicesListSkeleton } from "./components/productsServices/ProductsServicesListSkeleton";
import CustomFieldsTab from "./components/customFields/CustomFieldsTab";
import { CustomFieldsTabSkeleton } from "./components/customFields/CustomFieldsTabSkeleton";
import WorkSettings from "./components/workSettings";
import ClientHubTab from "./components/clientHub";
import EmailsTextMessagesTab from "./components/emailsTextMessages";
import CalendarTab from "./components/calendar/CalendarTab";
import { CalendarTabSkeleton } from "./components/calendar/CalendarTabSkeleton";

import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton, SyncfusionSelect } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import { useGetProfileData } from "@/services/client-service";
import { useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { useIsMutating } from "@tanstack/react-query";
import { getPermissions } from "@/store/profile.slice";
import { useGetCustomFields } from "@/services/custom-fields-services";
import { WORK_SETTINGS_UPDATE_MUTATION_KEY } from "@/services/work-settings-service";
import { WorkSettingsSkeleton } from "./components/workSettings/WorkSettingsSkeleton";
import { ClientHubSkeleton } from "./components/clientHub/ClientHubSkeleton";

/** Form `id` per tab — header Update triggers the same submit as the in-tab save (e.g. company profile). */
const SETTINGS_TAB_FORM_IDS: Partial<Record<string, string>> = {
  "company-settings": "company-profile-form",
  "work-settings": "work-settings-form",
  "client-hub": "client-hub-form",
};

function SettingsShellSkeleton({
  activeTab,
  isRTL,
  isMobile,
}: {
  activeTab: string;
  isRTL: boolean;
  isMobile: boolean;
}) {
  const renderActiveTabSkeleton = () => {
    switch (activeTab) {
      case "manage-team":
        return <TeamManagementListSkeleton />;
      case "products-services":
        return <ProductsServicesListSkeleton />;
      case "calendar":
        return <CalendarTabSkeleton />;
      case "custom-fields":
        return <CustomFieldsTabSkeleton />;
      case "work-settings":
        return <WorkSettingsSkeleton />;
      case "client-hub":
        return <ClientHubSkeleton />;
      default:
        return <CompanyDetailsSkeleton />;
    }
  };

  return (
    <div
      className={`flex w-full min-w-0 flex-1 flex-col bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="sticky top-0 z-10 flex w-full shrink-0 items-center justify-center border-b border-[#E5E7EB] bg-[#f5f5f5] py-[15px]">
        <div
          className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[950px]"}`}
        >
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 animate-pulse rounded bg-gray-200" />
            <div className="h-6 w-32 animate-pulse rounded bg-gray-200" />
          </div>
          <div className="h-[34px] w-20 animate-pulse rounded bg-gray-200" />
        </div>
      </div>

      <div
        className={`mx-auto flex w-full max-w-[950px] gap-4 pb-8 pt-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-start"}`}
      >
        {!isMobile ? (
          <div className="w-[300px] shrink-0 rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-4">
            <div className="space-y-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-5 w-full animate-pulse rounded bg-gray-200"
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-3 w-full min-w-0 shrink-0">
            <div className="h-[38px] w-full animate-pulse rounded-lg bg-gray-200" />
          </div>
        )}
        <div
          className={`min-w-0 flex-1 p-0.5 pt-0 ${isMobile ? "w-full" : ""}`}
        >
          {renderActiveTabSkeleton()}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  const { tabId: activeTab = "company-settings" } = useParams<{
    tabId: string;
  }>();
  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const { data: profileData, isPending: isProfilePending } =
    useGetProfileData();
  const { isPending: isCustomFieldsListPending } = useGetCustomFields({
    enabled:
      !isProfilePending &&
      Boolean(profileData) &&
      activeTab === "custom-fields",
  });
  const permissions = useSelector(getPermissions);

  const workSettingsUpdateMutating = useIsMutating({
    mutationKey: [...WORK_SETTINGS_UPDATE_MUTATION_KEY],
  });

  const featureFlags = profileData?.features_flags ?? {};
  const hasProductsServicesIndex =
    Array.isArray(profileData?.permissions) &&
    profileData.permissions.includes("products-and-services.index");
  const isFeatureEnabled = (key: string) => Boolean(featureFlags?.[key]);

  const isAdmin = profileData?.role_key === 1 || profileData?.role_key === 5;

  useEffect(() => {
    if (isProfilePending || !profileData) return;
    if (!isAdmin) {
      navigate("/", { replace: true });
    }
  }, [isProfilePending, profileData, isAdmin, navigate]);

  useEffect(() => {
    if (isProfilePending || !profileData) return;
    if (activeTab === "schedule") {
      navigate("/settings/calendar", { replace: true });
    }
  }, [activeTab, isProfilePending, profileData, navigate]);

  useEffect(() => {
    if (isProfilePending || !profileData) return;
    if (activeTab === "products-services" && !hasProductsServicesIndex) {
      navigate("/settings/company-settings", { replace: true });
    }
  }, [
    activeTab,
    hasProductsServicesIndex,
    navigate,
    isProfilePending,
    profileData,
  ]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case "company-settings":
        return <CompanyProfile />;
      case "business-profile":
        return isFeatureEnabled("business_profile") ? (
          <BusinessProfile />
        ) : null;
      case "products-services":
        return hasProductsServicesIndex ? <ProductsServicesTab /> : null;
      case "custom-fields":
        if (isCustomFieldsListPending) {
          return <CustomFieldsTabSkeleton />;
        }
        return isFeatureEnabled("custom_fields") ? <CustomFieldsTab /> : null;
      case "automations":
        return isFeatureEnabled("automations") ? <div>automations</div> : null;
      case "manage-team":
        return <TeamManagementList />;
      case "work-settings":
        return isFeatureEnabled("work_settings") ? <WorkSettings /> : null;
      case "calendar":
        return isFeatureEnabled("schedule_setting") ? <CalendarTab /> : null;
      case "location-services":
        return isFeatureEnabled("location-services") ? (
          <div> location </div>
        ) : null;
      case "route-optimization":
        return isFeatureEnabled("route-optimization") ? (
          <div>route optimization</div>
        ) : null;
      case "job-forms":
        return isFeatureEnabled("job-forms") ? <div>job forms</div> : null;
      case "client-hub":
        // return isFeatureEnabled("client-hub") ? <ClientHubTab /> : null;
        return <ClientHubTab />;
      case "emails-text-messages":
        return <EmailsTextMessagesTab />;
      case "requests":
        return isFeatureEnabled("requests") ? <div>requests</div> : null;
      case "bookings":
        return isFeatureEnabled("bookings") ? <div>bookings</div> : null;
      case "payment-integrations":
        return isFeatureEnabled("payment-integrations") ? (
          <div>payment integrations</div>
        ) : null;
      default:
        return null;
    }
  };

  const getNavigationCategories = () => {
    return [
      {
        id: "company-settings",
        label: intl.formatMessage({ id: "settings.sidebar.companySettings" }),
        visible: true,
      },
      {
        id: "business-profile",
        label: intl.formatMessage({ id: "settings.sidebar.businessProfile" }),
        // visible: isFeatureEnabled("business_profile"),
        visible: true,
      },
      {
        id: "products-services",
        label: intl.formatMessage({ id: "settings.sidebar.productsServices" }),
        visible: hasProductsServicesIndex,
      },
      {
        id: "custom-fields",
        label: intl.formatMessage({ id: "settings.sidebar.customFields" }),
        visible: isFeatureEnabled("custom_fields"),
      },
      {
        id: "automations",
        label: intl.formatMessage({ id: "settings.sidebar.automations" }),
        visible: isFeatureEnabled("automations"),
      },
      {
        id: "manage-team",
        label: intl.formatMessage({ id: "settings.sidebar.manageTeam" }),
        visible: isFeatureEnabled("users"),
      },
      {
        id: "work-settings",
        label: intl.formatMessage({ id: "settings.sidebar.workSettings" }),
        visible: isFeatureEnabled("work_settings"),
      },
      {
        id: "calendar",
        label: intl.formatMessage({ id: "settings.sidebar.calendar" }),
        visible: isFeatureEnabled("schedule_setting"),
      },
      {
        id: "location-services",
        label: intl.formatMessage({ id: "settings.sidebar.locationServices" }),
        visible: isFeatureEnabled("location-services"),
      },
      {
        id: "route-optimization",
        label: intl.formatMessage({ id: "settings.sidebar.routeOptimization" }),
        visible: isFeatureEnabled("route-optimization"),
      },
      {
        id: "job-forms",
        label: intl.formatMessage({ id: "settings.sidebar.jobForms" }),
        visible: isFeatureEnabled("job-forms"),
      },
      {
        id: "client-hub",
        label: intl.formatMessage({ id: "settings.sidebar.clientHub" }),
        // visible: isFeatureEnabled("client-hub"),
        visible: true,
      },
      {
        id: "payment-integrations",
        label: intl.formatMessage({
          id: "settings.sidebar.paymentIntegrations",
        }),
        visible: isFeatureEnabled("payment-integrations"),
      },
      {
        id: "emails-text-messages",
        label: intl.formatMessage({
          id: "settings.sidebar.emailsTextMessages",
        }),
        visible: true,
      },
      {
        id: "requests",
        label: intl.formatMessage({ id: "settings.sidebar.requests" }),
        visible: isFeatureEnabled("requests"),
      },
      {
        id: "bookings",
        label: intl.formatMessage({ id: "settings.sidebar.bookings" }),
        visible: isFeatureEnabled("bookings"),
      },
    ];
  };

  const headerSubmitFormId = SETTINGS_TAB_FORM_IDS[activeTab];
  const showHeaderUpdateButton =
    headerSubmitFormId != null &&
    Array.isArray(permissions) &&
    permissions.includes("settings.show") &&
    permissions.includes("settings.update");

  const isWorkSettingsHeaderSaving =
    activeTab === "work-settings" && workSettingsUpdateMutating > 0;

  const handleHeaderUpdate = useCallback(() => {
    const id = SETTINGS_TAB_FORM_IDS[activeTab];
    if (!id) return;
    const el = document.getElementById(id);
    if (el instanceof HTMLFormElement) {
      el.requestSubmit();
    }
  }, [activeTab]);

  if (isProfilePending || !profileData) {
    return (
      <SettingsShellSkeleton
        activeTab={activeTab}
        isRTL={isRTL}
        isMobile={isMobile}
      />
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div
      className={`flex w-full min-w-0 flex-1 flex-col bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="sticky top-0 z-10 flex w-full shrink-0 items-center justify-center border-b border-[#E5E7EB] bg-[#f5f5f5] py-[15px]">
        <div
          className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[950px]"}`}
        >
          <div className="flex gap-2 items-center h-[38px]">
            {isRTL ? (
              <HiMiniArrowRight
                className="h-5 w-5 shrink-0 cursor-pointer text-[#25314C]"
                onClick={() => navigate("/")}
              />
            ) : (
              <HiMiniArrowLeft
                className="h-5 w-5 shrink-0 cursor-pointer text-[#25314C]"
                onClick={() => navigate("/")}
              />
            )}
            <p className="text-lg font-medium text-[#111827]">
              {intl.formatMessage({ id: "settings.title" })}
            </p>
          </div>
          {showHeaderUpdateButton ? (
            <SyncfusionButton
              type="button"
              variant="primary"
              disabled={isWorkSettingsHeaderSaving}
              aria-busy={isWorkSettingsHeaderSaving}
              onClick={handleHeaderUpdate}
              className="client-form-header-primary-accent"
            >
              <span className="inline-flex items-center justify-center gap-2">
                {isWorkSettingsHeaderSaving ? (
                  <span
                    className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-white/90 border-t-transparent"
                    aria-hidden
                  />
                ) : null}
                {intl.formatMessage({ id: "settings.update" })}
              </span>
            </SyncfusionButton>
          ) : null}
        </div>
      </div>

      <div
        className={`mx-auto flex w-full max-w-[950px] gap-4 pb-8 pt-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-start"}`}
      >
        {!isMobile ? (
          <div className="shrink-0">
            <SettingsSidebar />
          </div>
        ) : (
          <div className="mb-3 w-full min-w-0 shrink-0 setting-menu">
            <SyncfusionSelect
              change={(e: any) => navigate(`/settings/${e.value}`)}
              dataSource={(getNavigationCategories() ?? [])
                .filter((category: any) => category.visible)
                .map((category: any) => ({
                  value: category.id,
                  text: category.label,
                }))}
              className="w-full min-w-0 bg-white"
              fields={{ text: "text", value: "value" }}
              value={activeTab}
              zIndex={10002}
              fullScreenMode={true}
            />
          </div>
        )}
        <div
          className={`min-w-0 flex-1 p-0.5 pt-0 ${isMobile ? "w-full" : ""}`}
        >
          {renderActiveTab()}
        </div>
      </div>
    </div>
  );
}
