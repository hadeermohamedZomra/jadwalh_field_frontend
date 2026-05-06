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
import CalendarTab from "./components/calendar/CalendarTab";

import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton, SyncfusionSelect } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import { useGetProfileData } from "@/services/client-service";
import { useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { getPermissions } from "@/store/profile.slice";
import { useGetCustomFields } from "@/services/custom-fields-services";

/** Form `id` per tab — header Update triggers the same submit as the in-tab save (e.g. company profile). */
const SETTINGS_TAB_FORM_IDS: Partial<Record<string, string>> = {
  "company-settings": "company-profile-form",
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
        return (
          <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="h-6 w-48 animate-pulse rounded bg-gray-200" />
            <div className="h-24 w-full animate-pulse rounded bg-gray-200" />
            <div className="h-24 w-full animate-pulse rounded bg-gray-200" />
          </div>
        );
      case "custom-fields":
        return <CustomFieldsTabSkeleton />;
      default:
        return <CompanyDetailsSkeleton />;
    }
  };

  return (
    <div
      className={`flex min-h-full w-full flex-col bg-[#F3F4F6] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="sticky top-0 z-10 flex w-full shrink-0 items-center justify-center border-b border-[#E5E7EB] bg-[#F3F4F6] py-[15px]">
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
        return isFeatureEnabled("work-settings") ? (
          <div>work settings</div>
        ) : null;
      case "calendar":
        return true ? <CalendarTab /> : null;
      case "schedule":
        return isFeatureEnabled("schedule") ? <CalendarTab /> : null;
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
        return isFeatureEnabled("client-hub") ? <div>client hub</div> : null;
      case "emails-text-messages":
        return isFeatureEnabled("emails-text-messages") ? (
          <div>emails text messages</div>
        ) : null;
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
        visible: isFeatureEnabled("work-settings"),
      },
      {
        id: "calendar",
        label: intl.formatMessage({ id: "settings.sidebar.calendar" }),
        visible: isFeatureEnabled("schedule"),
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
        visible: isFeatureEnabled("client-hub"),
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
        visible: isFeatureEnabled("emails-text-messages"),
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
      className={`flex min-h-full w-full flex-col bg-[#F3F4F6] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="sticky top-0 z-10 flex w-full shrink-0 items-center justify-center border-b border-[#E5E7EB] bg-[#F3F4F6] py-[15px]">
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
              onClick={handleHeaderUpdate}
              className="client-form-header-primary-accent"
            >
              {intl.formatMessage({ id: "settings.update" })}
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
          <div className="mb-3 w-full min-w-0 shrink-0">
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
