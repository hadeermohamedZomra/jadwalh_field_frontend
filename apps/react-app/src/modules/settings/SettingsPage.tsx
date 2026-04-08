import { useIntl } from "react-intl";
import { SettingsSidebar } from "./components/SettingsSidebar";
import CompanyProfile from "./components/companyProfile";
import TeamManagementList from "./components/manageTeam/TeamManagementList";
import ProductsServicesTab from "./components/productsServices";

import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton, SyncfusionSelect } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import { useGetProfileData } from "@/services/client-service";
import { FiLoader } from "react-icons/fi";
import { useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { getPermissions } from "@/store/profile.slice";

/** Form `id` per tab — header Update triggers the same submit as the in-tab save (e.g. company profile). */
const SETTINGS_TAB_FORM_IDS: Partial<Record<string, string>> = {
  "company-settings": "company-profile-form",
};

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
        return isFeatureEnabled("business-profile") ? (
          <div>business profile</div>
        ) : null;
      case "products-services":
        return hasProductsServicesIndex ? <ProductsServicesTab /> : null;
      case "custom-fields":
        return isFeatureEnabled("custom-fields") ? (
          <div>custom fields</div>
        ) : null;
      case "automations":
        return isFeatureEnabled("automations") ? <div>automations</div> : null;
      case "manage-team":
        return <TeamManagementList />;
      case "work-settings":
        return isFeatureEnabled("work-settings") ? (
          <div>work settings</div>
        ) : null;
      case "schedule":
        return isFeatureEnabled("schedule") ? <div>work settings</div> : null;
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
        visible: isFeatureEnabled("business-profile"),
      },
      {
        id: "products-services",
        label: intl.formatMessage({ id: "settings.sidebar.productsServices" }),
        visible: hasProductsServicesIndex,
      },
      {
        id: "custom-fields",
        label: intl.formatMessage({ id: "settings.sidebar.customFields" }),
        visible: isFeatureEnabled("custom-fields"),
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
        id: "schedule",
        label: intl.formatMessage({ id: "settings.sidebar.schedule" }),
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
      <div className="flex items-center justify-center min-h-[200px] text-gray-500">
        <FiLoader className="animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div
      className={`flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="flex min-h-0 w-full min-w-0 flex-1 basis-0 flex-col overflow-hidden">
        <div className="mb-3 flex w-full shrink-0 items-center justify-center border-b border-[#E5E7EB] py-[15px]">
          <div
            className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[950px]"}`}
          >
            <div className="flex gap-2 items-center">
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

        {/* One scroll region (reliable height); sidebar stays visible via sticky on desktop */}
        <main className="min-h-0 w-full min-w-0 flex-1 basis-0 overflow-y-auto overscroll-y-contain">
          <div
            className={`mx-auto flex w-full max-w-[950px] gap-4 pb-8 ${isMobile ? "flex-col items-center" : "flex-row items-start"}`}
          >
            {!isMobile ? (
              <div className="sticky top-0 z-[1] max-h-[calc(100dvh-5.5rem)] shrink-0 overflow-y-auto">
                <SettingsSidebar />
              </div>
            ) : (
              <div className="mb-3 flex w-full shrink-0 justify-center">
                <SyncfusionSelect
                  change={(e: any) => navigate(`/settings/${e.value}`)}
                  dataSource={(getNavigationCategories() ?? [])
                    .filter((category: any) => category.visible)
                    .map((category: any) => ({
                      value: category.id,
                      text: category.label,
                    }))}
                  className="w-full max-w-[360px] bg-white"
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
        </main>
      </div>
    </div>
  );
}
