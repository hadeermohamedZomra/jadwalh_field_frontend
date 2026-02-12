import { useState, useEffect, useRef } from "react";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { SettingsSidebar } from "../components/SettingsSidebar";
import CompanyProfile from "../components/companyProfile";
import type { CompanyFormData, FormErrors, BusinessHours } from "../types";
import TeamManagementList from "../components/manageTeam/TeamManagementList";
import { HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";

export default function SettingsPage() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [activeTab, setActiveTab] = useState("company-settings");
  const lastSavedDataRef = useRef<any>(null);
  const companyProfileSaveRef = useRef<(() => Promise<void>) | null>(null);
  const navigate = useNavigate();

  const [formData, setFormData] = useState<CompanyFormData>({
    company_name: "",
    phone_code: "+1",
    phone_number: "",
    email: "",
    address_title: "",
    street_1: "",
    city: "",
    province: "",
    short_address: "",
    country: "eg",
    timezone: "Africa/Cairo",
    date_format: "MMM D, YYYY",
    time_format: "12",
    first_day_of_week: "0",
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>({
    sunday: { is_open: 1, start: "09:00", end: "22:00" },
    monday: { is_open: 1, start: "09:00", end: "22:00" },
    tuesday: { is_open: 1, start: "09:00", end: "22:00" },
    wednesday: { is_open: 1, start: "09:00", end: "22:00" },
    thursday: { is_open: 1, start: "09:00", end: "22:00" },
    friday: { is_open: 0, start: null, end: null },
    saturday: { is_open: 0, start: null, end: null },
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Initialize last saved data
  useEffect(() => {
    lastSavedDataRef.current = JSON.stringify({ formData, businessHours });
  }, []);

  // Detect country code from browser
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone.includes("Riyadh") || timezone.includes("Riyadh")) {
      setFormData((prev) => ({ ...prev, phoneCode: "+966" }));
    }
  }, []);

  const handleSave = async () => {
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      lastSavedDataRef.current = JSON.stringify({ formData });
    } catch (error: any) {
      if (error.message?.includes("email")) {
        setErrors((prev) => ({
          ...prev,
          email: intl.formatMessage({ id: "validation.emailUnique" }),
        }));
      }
    }
  };

  const handleSaveClick = () => {
    if (companyProfileSaveRef.current) {
      companyProfileSaveRef.current();
      return;
    }
    handleSave();
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case "company-settings":
        return (
          <CompanyProfile
            onRegisterSave={(saveFn) => {
              companyProfileSaveRef.current = saveFn;
            }}
          />
        );
      case "business-profile":
      case "products-services":
      case "custom-fields":
      case "automations":
      case "manage-team":
        return <TeamManagementList />;
      case "work-settings":
      case "schedule":
      case "location-services":
      case "route-optimization":
      case "job-forms":
      case "client-hub":
      case "emails-text-messages":
      case "requests":
      case "bookings":
      case "payment-integrations":
        return (
          <div className="w-full">
            <h2
              className={`text-2xl font-bold text-gray-900 mb-4 ${isRTL ? "text-right" : "text-left"}`}
            >
              {intl.formatMessage({
                id: `settings.sidebar.${activeTab.replace(/-/g, "")}` as any,
              }) || activeTab}
            </h2>
            <p className="text-gray-600">
              {intl.formatMessage({ id: "settings.title" })} - {activeTab}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"}`}>
      <div className="w-full flex flex-col align-center justify-center">
        {/* Left Sidebar Navigation */}
        <div className="w-full flex items-center justify-center py-[15px]">
          <div className="flex w-[960px] items-center justify-between">
            <div
              className="flex gap-2 items-center cursor-pointer"
              onClick={() => navigate("/home")}
            >
              <HiMiniArrowRight className="w-4 h-4" />
              <p className="text-lg font-medium text-[#111827]">
                {intl.formatMessage({ id: "settings.title" })}
              </p>
            </div>
            <ButtonComponent
              type="button"
              onClick={() => handleSaveClick()}
              style={{
                backgroundColor: '#060606',
                color: 'white',
                fontSize: '14px',
                width: '78px',
                height: '34px',
                borderRadius: '8px',
                fontWeight: '500',
                textTransform: 'capitalize',
                boxShadow: '0px 0px 0px 2px #FFFFFF',
              }}
            >
              {intl.formatMessage({ id: "edit" })}
            </ButtonComponent>
          </div>
        </div>
        {/* Main Content Area */}
        <main className="flex-1">
          <div className="flex justify-center gap-4">
            <SettingsSidebar activeTab={activeTab} onTabChange={setActiveTab} />
            <div>{renderActiveTab()}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
